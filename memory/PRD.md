# Palline in Arena — PRD

## Problem statement (originale)
Video virali stile Shorts/TikTok con palline colorate che seguono la fisica (cadono, rimbalzano, combattono) in un'arena. Gioco: metti le palline nell'arena, le liberi, vince solo una. In futuro API Google/TikTok per controllo degli utenti durante la live.

## Scelte utente
- Entrambe le modalità: Combattimento HP + Fuga dal varco
- Forma arena selezionabile
- Controllo live SIMULATO ora (pannello manuale + bot), TikTok + YouTube reali dopo
- Default: canvas 9:16, suoni rilassanti, classifica

## Architettura
- Frontend React: motore fisico custom su canvas (`lib/engine.js`), synth Web Audio (`lib/audio.js`), parser comandi chat (`lib/commands.js`), pagina `pages/ArenaPage.jsx`
- Backend FastAPI + MongoDB: `POST/GET /api/winners`, `GET /api/winners/leaderboard`

## Implementato (2026-06)
- Arena 9:16 con cerchio/esagono/quadrato/triangolo rotanti, gravità, rotazione, varco, dimensione, danno regolabili
- Modalità HP (barre vita, danni da impatto) e Fuga (eliminazione all'uscita dal varco)
- Comandi chat: !spawn, !boost, !shrink, !grow, !heal, !gift bomba|calamita|scudo, !nuke; bot spettatori simulati
- Velocità 1x–8x, suono on/off, popup vincitore + rivincita, classifica persistente
- Tab Connessioni con placeholder TikTok/YouTube (MOCKED/in arrivo)

## Iterazione 2 (2026-06)
- YouTube Live Chat reale (backend/live.py): chiave API inserita da UI (salvata in Mongo), polling liveChatMessages, WebSocket /api/ws/live, eventi di prova /api/live/test
- Regole live (lib/liveRules.js): commenti "!" = comandi; Super Chat <5 = boost casuale, >=5 / membri = bomba
- Modalità Armi: spada, lancia, martello, falce, pistola, arco (lib/weapons.js); mappe Fortezza/Vulcano con piattaforme, lava, spuntoni (lib/maps.js); comando !arma
- Registri estendibili (WEAPONS, HAZARDS, MAPS, EXTRA_COMMANDS) + README.md con istruzioni di build/avvio

## Iterazione 3 (2026-06)
- !spawn <nome> <colore> <arma> (spettatori scelgono l'arma)
- Potenziamenti raccoglibili (lib/powerups.js): cuore, velocità, arma doppia, scudo; toggle in Arena
- Registrazione video canvas 1080x1920 + audio (lib/recorder.js), download mp4/webm, stop automatico dopo vittoria

## Backlog
- P0: Test di YouTube Live con chiave reale dell'utente; integrazione TikTok Live (rinviata dall'utente)
- P1: Registrazione video del match dal browser (MediaRecorder) per pubblicare Shorts
- P2: Temi/skin arena, musica di sottofondo, arene con ostacoli
