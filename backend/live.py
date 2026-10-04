import asyncio
import logging
import os
import re
from datetime import datetime, timezone
from typing import Optional

import httpx
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

YT = "https://www.googleapis.com/youtube/v3"
log = logging.getLogger("live")


class LiveHub:
    """Fan-out of normalized live events to every connected browser."""

    def __init__(self):
        self.clients: set[WebSocket] = set()

    async def broadcast(self, event: dict):
        for ws in list(self.clients):
            try:
                await ws.send_json(event)
            except Exception:
                self.clients.discard(ws)


def parse_video_id(value: str) -> Optional[str]:
    value = value.strip()
    if re.fullmatch(r"[\w-]{11}", value):
        return value
    m = re.search(r"(?:v=|youtu\.be/|/live/|/shorts/|/embed/)([\w-]{11})", value)
    return m.group(1) if m else None


def normalize(item: dict) -> Optional[dict]:
    sn, author = item.get("snippet", {}), item.get("authorDetails", {})
    base = {"platform": "youtube", "user": author.get("displayName", "anonimo"), "at": datetime.now(timezone.utc).isoformat()}
    kind = sn.get("type")
    if kind == "textMessageEvent":
        return {**base, "kind": "comment", "text": sn.get("displayMessage", "")}
    if kind in ("superChatEvent", "superStickerEvent"):
        d = sn.get("superChatDetails") or sn.get("superStickerDetails") or {}
        return {**base, "kind": "gift", "text": "Super Chat", "amount": int(d.get("amountMicros", 0)) / 1_000_000, "currency": d.get("currency", "")}
    if kind in ("newSponsorEvent", "membershipGiftingEvent"):
        return {**base, "kind": "gift", "text": "Membro", "amount": 999, "currency": ""}
    return None


def google_error(r: httpx.Response) -> str:
    try:
        err = r.json()["error"]
        reason = (err.get("errors") or [{}])[0].get("reason", "")
    except Exception:
        return f"Errore YouTube ({r.status_code})"
    if reason in ("keyInvalid", "badRequest") or "API key not valid" in err.get("message", ""):
        return "Chiave API non valida"
    if reason in ("quotaExceeded", "rateLimitExceeded"):
        return "Quota giornaliera YouTube esaurita"
    if reason in ("liveChatEnded", "liveChatNotFound"):
        return "La chat della live è terminata"
    return err.get("message", f"Errore YouTube ({r.status_code})")


class YouTubeBridge:
    def __init__(self, db, hub: LiveHub):
        self.db, self.hub = db, hub
        self.task: Optional[asyncio.Task] = None
        self.video_id = self.chat_id = self.title = self.error = None
        self.messages = 0

    async def api_key(self) -> Optional[str]:
        doc = await self.db.settings.find_one({"key": "youtube_api_key"})
        return doc["value"] if doc else os.environ.get("YOUTUBE_API_KEY")

    @property
    def connected(self) -> bool:
        return bool(self.task and not self.task.done())

    async def connect(self, video: str):
        vid = parse_video_id(video)
        if not vid:
            raise HTTPException(400, "Link o ID della live non valido")
        key = await self.api_key()
        if not key:
            raise HTTPException(400, "Configura prima la chiave API")
        async with httpx.AsyncClient(timeout=15) as c:
            r = await c.get(f"{YT}/videos", params={"part": "liveStreamingDetails,snippet", "id": vid, "key": key})
        if r.status_code != 200:
            raise HTTPException(400, google_error(r))
        items = r.json().get("items", [])
        if not items:
            raise HTTPException(404, "Video non trovato")
        chat_id = items[0].get("liveStreamingDetails", {}).get("activeLiveChatId")
        if not chat_id:
            raise HTTPException(400, "La live non è attiva o la chat è disabilitata")
        await self.disconnect()
        self.video_id, self.chat_id, self.title = vid, chat_id, items[0]["snippet"].get("title")
        self.error, self.messages = None, 0
        self.task = asyncio.create_task(self._poll(key))

    async def disconnect(self):
        if self.task and not self.task.done():
            self.task.cancel()
            try:
                await self.task
            except asyncio.CancelledError:
                pass
        self.task = None

    async def _poll(self, key: str):
        token, first = None, True
        async with httpx.AsyncClient(timeout=15) as c:
            while True:
                params = {"liveChatId": self.chat_id, "part": "snippet,authorDetails", "key": key, "maxResults": 200}
                if token:
                    params["pageToken"] = token
                try:
                    r = await c.get(f"{YT}/liveChat/messages", params=params)
                except httpx.HTTPError as e:
                    self.error = f"Rete: {e}"
                    await asyncio.sleep(10)
                    continue
                if r.status_code != 200:
                    self.error = google_error(r)
                    if r.status_code in (403, 404):
                        return
                    await asyncio.sleep(10)
                    continue
                data = r.json()
                token = data.get("nextPageToken")
                if not first:
                    for item in data.get("items", []):
                        ev = normalize(item)
                        if ev:
                            self.messages += 1
                            await self.hub.broadcast(ev)
                first = False
                # YouTube suggests a polling interval; floor of 5s keeps the daily quota usable
                await asyncio.sleep(max(data.get("pollingIntervalMillis", 5000) / 1000, 5))


class KeyIn(BaseModel):
    api_key: str = Field(min_length=10, max_length=200)


class ConnectIn(BaseModel):
    video: str = Field(min_length=3, max_length=300)


class TestEventIn(BaseModel):
    platform: str = "youtube"
    kind: str = Field(pattern="^(comment|gift)$")
    user: str = Field(default="tester", max_length=40)
    text: str = Field(default="", max_length=200)
    amount: float = 0
    currency: str = "EUR"


def build_live_router(db) -> APIRouter:
    router = APIRouter()
    hub = LiveHub()
    yt = YouTubeBridge(db, hub)

    @router.put("/live/youtube/key")
    async def set_key(body: KeyIn):
        await db.settings.update_one({"key": "youtube_api_key"}, {"$set": {"value": body.api_key.strip()}}, upsert=True)
        return {"key_configured": True}

    @router.get("/live/youtube/status")
    async def status():
        key = await yt.api_key()
        return {
            "key_configured": bool(key),
            "key_masked": f"{key[:4]}…{key[-4:]}" if key else None,
            "connected": yt.connected,
            "video_id": yt.video_id,
            "title": yt.title,
            "messages": yt.messages,
            "error": yt.error,
        }

    @router.post("/live/youtube/connect")
    async def connect(body: ConnectIn):
        await yt.connect(body.video)
        return {"connected": True, "title": yt.title}

    @router.post("/live/youtube/disconnect")
    async def disconnect():
        await yt.disconnect()
        return {"connected": False}

    @router.post("/live/test")
    async def test_event(body: TestEventIn):
        ev = {**body.model_dump(), "at": datetime.now(timezone.utc).isoformat()}
        await hub.broadcast(ev)
        return {"sent": True, "clients": len(hub.clients)}

    @router.websocket("/ws/live")
    async def ws_live(ws: WebSocket):
        await ws.accept()
        hub.clients.add(ws)
        try:
            while True:
                await ws.receive_text()
        except WebSocketDisconnect:
            pass
        finally:
            hub.clients.discard(ws)

    return router
