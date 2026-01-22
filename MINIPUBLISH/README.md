# MiniPublish AI Host (für deinen Fall)

Das ist **deine eigene kleine “Replit‑ähnliche Publish‑Website”**:
- ✅ Login (Admin + Nutzer)
- ✅ ZIP hochladen (deine Website/Assets)
- ✅ Automatisch entpacken → wird als Website veröffentlicht
- ✅ Du bekommst sofort **Share‑Links**
- ✅ Optional: Mini “AI Helper” (nur wenn du einen externen AI‑Key hast)

> Wichtig: Eine “Ultra starke KI” kann man nicht einfach so lokal einbauen, ohne Modell/Server.
> Dieses Projekt kann **als Proxy** zu einem AI‑Dienst dienen (optional), oder ohne AI laufen.

## Ordner
- `uploads/` = hochgeladene ZIPs (temporär)
- `sites/` = veröffentlichte Websites
- `db.sqlite` = Accounts + Sites

## Start (lokal / Replit / Railway)
1) `npm install`
2) `.env` erstellen (von `.env.example`)
3) `npm start`
4) Öffnen: `http://localhost:3000`

### Replit
- Neues Replit → Template **Node.js**
- Alle Dateien reinziehen
- `npm install`
- Run

### Railway
- GitHub Repo
- Railway → Deploy
- ENV Variablen setzen (mindestens ADMIN + SESSION_SECRET)

## Publish benutzen
1) Anmelden (Admin Login aus `.env`)
2) Dashboard → ZIP hochladen
3) Du bekommst Links:
- **Site Home:** `/s/<slug>/`
- **Direkte Datei:** `/s/<slug>/index.html`

Dein ZIP muss eine `index.html` enthalten (im Root oder im 1. Ordner).
Wenn es in einem Unterordner liegt, erkennt MiniPublish das automatisch.

## Limits
- `MAX_ZIP_BYTES` begrenzt Upload (Default 50MB).
- Rate-Limit aktiv (gegen Spam).

## Optional: AI Helper (Generic)
Wenn du einen externen AI‑Anbieter hast, setze:
- `AI_API_URL` (Endpoint)
- `AI_API_KEY`
- `AI_MODEL` (optional)

**Erwartetes Request-Format** (sehr verbreitet):
POST `AI_API_URL` JSON:
```json
{
  "model": "MODEL_NAME",
  "messages": [{"role":"user","content":"..."}]
}
```
Response JSON sollte `choices[0].message.content` enthalten.

Dann kannst du im UI den AI‑Helper nutzen (Prompt → Antwort).

Wenn dein Anbieter ein anderes Format hat, sag mir welches – dann passe ich nur `server/aiProxy.js` an.

## Sicherheit
- Passwörter: bcrypt
- Cookies: httpOnly
- ZIP-Schutz: Nur .zip, Größenlimit, Entpacken in eigenes Site‑Verzeichnis
- WebSocket: Live Logs (Admin)

