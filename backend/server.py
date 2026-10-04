from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from typing import Annotated, List, Optional
from pydantic import BaseModel, Field, BeforeValidator, ConfigDict
from bson import ObjectId
from datetime import datetime, timezone
from pathlib import Path
from live import build_live_router
import os
import logging

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

PyObjectId = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, ObjectId) else v)]


class BaseDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    id: Optional[PyObjectId] = Field(default=None, validation_alias="_id")

    def to_mongo(self):
        data = self.model_dump(exclude={"id"})
        return data

    @classmethod
    def from_mongo(cls, doc):
        return cls.model_validate(doc)


class WinnerCreate(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    color: str = Field(max_length=20)
    mode: str
    arena: str
    duration: float = Field(ge=0)
    participants: int = Field(ge=1)


class Winner(BaseDocument):
    name: str
    color: str
    mode: str
    arena: str
    duration: float
    participants: int
    created_at: str


class LeaderboardEntry(BaseModel):
    name: str
    color: str
    wins: int
    best_time: float


@api_router.get("/")
async def root():
    return {"message": "Palline in Arena API"}


@api_router.post("/winners", response_model=Winner)
async def create_winner(payload: WinnerCreate):
    winner = Winner(**payload.model_dump(), created_at=datetime.now(timezone.utc).isoformat())
    res = await db.winners.insert_one(winner.to_mongo())
    winner.id = str(res.inserted_id)
    return winner


@api_router.get("/winners", response_model=List[Winner])
async def list_winners(limit: int = 20):
    docs = await db.winners.find().sort("created_at", -1).to_list(min(limit, 100))
    return [Winner.from_mongo(d) for d in docs]


@api_router.get("/winners/leaderboard", response_model=List[LeaderboardEntry])
async def leaderboard():
    pipeline = [
        {"$sort": {"created_at": -1}},
        {"$group": {
            "_id": {"$toLower": "$name"},
            "name": {"$first": "$name"},
            "color": {"$first": "$color"},
            "wins": {"$sum": 1},
            "best_time": {"$min": "$duration"},
        }},
        {"$sort": {"wins": -1, "best_time": 1}},
        {"$limit": 20},
        {"$project": {"_id": 0}},
    ]
    docs = await db.winners.aggregate(pipeline).to_list(20)
    return [LeaderboardEntry(**d) for d in docs]


app.include_router(api_router)
app.include_router(build_live_router(db), prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
