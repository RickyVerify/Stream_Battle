# OBIETTIVO

```
L'obiettivo è arrivare ad avere il gioco funzionante sul computer, accessibile dal browser all'indirizzo:
http://localhost:3000.
Non si tratta di un .EXE ma di un applicazione web:
BROWSER : mostra il gioco e riceve i click
FRONTEND: (JavaScript) Interfaccia, arena e simulazione "localhost:3000"
BACKEND : (Phyton) API, dati "localhost:8001"
DATABASE: (MongoDB) Memorizza i dati persistenti "localhost:27017"
```
# Palline in Arena

Simulatore fisico di palline in formato verticale 9:16 (YouTube Shorts / TikTok) con tre modalità di gioco, comandi dalla chat e collegamento alla chat di YouTube Live.

## Struttura del progetto

```
backend/                 FastAPI + MongoDB
  server.py              API classifica vincitori (/api/winners)
  live.py                YouTube Live Chat (polling) + WebSocket /api/ws/live + eventi di prova
  requirements.txt
frontend/                React (CRA + craco) + Tailwind + shadcn/ui
  src/lib/engine.js      Motore fisico (arene, collisioni, HP, vincitore, disegno)
  src/lib/weapons.js     Registro ARMI (spada, lancia, martello, falce, pistola, arco)
  src/lib/maps.js        Registro MAPPE e PERICOLI (piattaforme, lava, spuntoni)
  src/lib/commands.js    Comandi chat (!spawn, !boost, !arma, ...)
  src/lib/liveRules.js   Regole che trasformano eventi live (Super Chat, membri) in comandi
  src/lib/audio.js       Suoni sintetizzati (Web Audio)
  src/lib/useLiveSocket.js  Collegamento WebSocket al backend
  src/pages/ArenaPage.jsx   Pagina principale
  src/components/        Pannelli UI
```

## Requisiti

- Python 3.11+
- Node.js 18+ e Yarn (npm i -g yarn)
- MongoDB in locale (mongodb://localhost:27017) oppure MongoDB Atlas

## Avvio in locale

### 1. Backend

```bash
cd backend
python -m venv .venv                       # Creao un ambiente virtuale per le librerie Phyton
.venv\Scripts\activate.ps1                 # Attivo l'ambiente virtuale
python -m pip install --upgrade pip        # Aggiorno i gestori dei pacchetti
python -m pip install -r requirements.txt  # Installazione pacchetti necessari al progetto
```

Crea il file .env nella cartella backend e scrivi:

```
MONGO_URL=mongodb://localhost:27017
DB_NAME=palline_arena
CORS_ORIGINS=http://localhost:3000
YOUTUBE_API_KEY=            # opzionale: puoi inserirla anche dall'interfaccia
```

Queste sono variabili che verrano lette dal programma (i.e. mongo_url = os.environ["MONGO_URL"])

Avvia ora il server Python:

```bash
python -m uvicorn server:app --reload --host 0.0.0.0 --port 8001

python -m uvicorn: Avvia Uvicorn attraverso Python
server:app       : Cerca l'oggetto app nel file server.py
--reload         : Riavvia il server dopo modifiche al codice
--host 127.0.0.1 : Accetta connessioni locali
--port 8001	     : Ascolta sulla porta 8001

FastAPI descrive come rispondere alle richieste HTTP, ma abbiamo bisogno di un programma che rimanga in ascolto sulla rete.
Uvicorn svolge questo ruolo.
Quando riceve una richiesta, la passa all'applicazione FastAPI.
```
### 2. Frontend

Apri il secondo terminale nella cartella frontend e crea .env e scrivi:

```
REACT_APP_BACKEND_URL=http://localhost:8001
```

Avvia:
```bash
npm install --global yarn@1.22.22
yarn.cmd install    # Carica e installa nella cartella frontend\node_modules i pacchetti
yarn.cmd start      # apre http://localhost:3000 sul browser: Server di sviluppo
```

Build di produzione: `yarn build` (output in `frontend/build`).

### 3. Avvio del gioco dopo le installazioni

1. WIn + R e aprire services.msc per verificare che MongoDB sia in esecuzione.
2. Avvia il backend:
cd C:\Progetti\PallineArena\backend
.\.venv\Scripts\python.exe -m uvicorn server:app --reload --host 0.0.0.1 --port 8001
3. Avvia il frontend:
cd C:\Progetti\PallineArena\frontend
yarn.cmd start
4. Aprire il browser: http://localhost:3000/


## Collegare YouTube Live

1. Vai su https://console.cloud.google.com → crea un progetto.
2. "API e servizi" → "Libreria" → abilita **YouTube Data API v3**.
3. "Credenziali" → "Crea credenziali" → **Chiave API**.
4. Nell'app: scheda **Connessioni** → incolla la chiave → **Salva**.
5. Avvia la tua live su YouTube, incolla il link (es. `https://youtube.com/live/XXXXXXXXXXX`) → **Collega**.

Regole (modificabili in `src/lib/liveRules.js`):
- commenti che iniziano con `!` → comandi di gioco
- Super Chat sotto 5 → `!boost` su una pallina a caso
- Super Chat da 5 in su / nuovi membri → bomba nell'arena

Nota quota: la quota gratuita è 10.000 unità/giorno; ogni lettura della chat costa ~5 unità. Con il polling ogni 5 s si coprono circa 2-3 ore di live al giorno.

## Comandi chat

| Comando | Effetto |
|---|---|
| `!spawn <nome> <colore> <arma>` | aggiunge una pallina (colore e arma opzionali) |
| `!boost <nome>` | spinta ad alta velocità |
| `!shrink <nome>` / `!grow <nome>` | rimpicciolisce / ingrandisce |
| `!heal <nome>` | ripristina HP |
| `!gift bomba\|calamita\|scudo [nome]` | regalo speciale |
| `!nuke` | esplosione centrale |
| `!arma <nome> <arma>` | cambia arma (modalità Armi) |

## Registrazione video

Il pulsante **Registra** sotto l'arena salva canvas (1080×1920) + audio del gioco. Chrome/Edge recenti salvano in `.mp4`, altrimenti `.webm`. La registrazione si ferma da sola 2,5 s dopo la vittoria. Codice in `src/lib/recorder.js`.

## Aggiungere nuove funzionalità

- **Nuova arma**: in `src/lib/weapons.js` aggiungi una voce a `WEAPONS`, ad esempio
  `ascia: melee({ label: "Ascia", length: 1.4, spin: 3.5, damage: 16, knock: 800, width: 6, color: "#94A3B8" })`
  oppure `ranged({ label: "Cannone", cooldown: 2.5, speed: 500, damage: 25, gravity: 300, color: "#F87171" })`.
  Compare automaticamente nei menu e nel comando `!arma`.
- **Nuovo potenziamento**: in `src/lib/powerups.js` aggiungi a `POWERUPS` `{ label, symbol, color, modes, apply(game, ball) }`; frequenza e massimo in `POWERUP_RULES`.
- **Nuovo pericolo**: in `src/lib/maps.js` aggiungi a `HAZARDS` un oggetto con `solid`, `draw()` e `contact()` (se solido) o `inside()` (se attraversabile).
- **Nuova mappa**: aggiungi a `MAPS` un oggetto `{ label, bounds, zones: [{ type, x, y, w, h }] }` (canvas 540×960).
- **Nuovo comando chat**: aggiungi a `EXTRA_COMMANDS` in `src/lib/commands.js` una funzione `(game, user, args) => ({ ok, msg })`.
- **Nuova piattaforma live** (es. TikTok): nel backend invia eventi `{ platform, kind: "comment"|"gift", user, text, amount }` con `hub.broadcast(...)` (vedi `live.py`); il frontend li gestisce già.
- **Nuova forma di arena**: aggiungi a `ARENAS` in `src/lib/engine.js` (`sides` = lati del poligono).

## API backend

- `GET /api/winners/leaderboard` – classifica
- `POST /api/winners` / `GET /api/winners`
- `PUT /api/live/youtube/key` – salva chiave API
- `GET /api/live/youtube/status`
- `POST /api/live/youtube/connect` `{ "video": "<link o id>" }` / `POST /api/live/youtube/disconnect`
- `POST /api/live/test` – invia un evento di prova
- `WS /api/ws/live` – flusso eventi live
