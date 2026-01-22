# MiniPublish – AutoBuild “KI” Add-on (Replit-einfach)

Das hier ist eine **eingebaute Auto-Bau-Funktion** wie “Replit AI”, aber **ohne echtes LLM**:
- Du gibst eine Idee ein (z.B. “Story Roulette für 30 Spieler”)
- MiniPublish erzeugt automatisch eine **fertige statische Website** aus Vorlagen
- Du bekommst sofort einen Link `/s/<slug>/`

⚠️ Ehrlich: Eine „ultra starke KI“ (LLM) geht **nur** mit externem AI-Service/Key.
Dieses Add-on ist **offline/ohne Key** und nutzt smarte Templates + Regeln.

## Installation
1) ZIP entpacken
2) Ordner **in dein MiniPublish-Projekt kopieren**
3) In `server.js` die markierten Snippets einfügen (siehe unten)
4) In `public/dashboard.html` den UI-Block einfügen (siehe unten)

## server.js – Snippet (einfügen)
Füge **oben** bei den Imports hinzu:
```js
import { handleAutoBuild } from "./server/autobuild.js";
```

Füge **bei den APIs** hinzu:
```js
app.post("/api/autobuild", authRequired, async (req, res) => {
  try {
    const user = getSessionUser(req);
    const result = await handleAutoBuild({ req, user, SITES_DIR });
    logEvent("autobuild", `AutoBuild by ${user.email}: ${result.slug}`, "info");
    res.json({ ok: true, ...result });
  } catch (e) {
    logEvent("autobuild", `AutoBuild error: ${e?.message || e}`, "error");
    res.status(500).json({ ok: false, error: "autobuild_failed", message: String(e?.message || e) });
  }
});
```

## dashboard.html – UI Block
Füge im Dashboard unter “ZIP veröffentlichen” einen Block hinzu:
```html
<section class="card">
  <h2>AutoBuild (KI ohne Key)</h2>
  <p class="tiny">Beschreibe deine Website. MiniPublish baut dir sofort eine fertige Seite aus Templates.</p>
  <label>Idee</label>
  <textarea id="ab_idea" rows="4" placeholder="z.B. Story Roulette für 30 Spieler, dunkel, neon, Timer..."></textarea>
  <label>Template</label>
  <select id="ab_tpl">
    <option value="landing">Landing Page</option>
    <option value="storyroulette">Story Roulette (offline)</option>
    <option value="quiz">Quiz (offline)</option>
    <option value="musicmini">Music Mini Studio (offline)</option>
  </select>
  <button id="ab_go" class="btn">Bauen & Link erzeugen</button>
  <p id="ab_msg" class="msg"></p>
  <div id="ab_links" class="links"></div>
</section>
```

Und dieses Script am Ende:
```html
<script type="module">
const abGo = document.querySelector("#ab_go");
abGo?.addEventListener("click", async ()=>{
  const idea = document.querySelector("#ab_idea").value;
  const template = document.querySelector("#ab_tpl").value;
  const msg = document.querySelector("#ab_msg");
  const out = document.querySelector("#ab_links");
  msg.textContent = "Baue…";
  out.innerHTML = "";
  const r = await fetch("/api/autobuild", {
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body: JSON.stringify({ idea, template })
  });
  const j = await r.json().catch(()=>({}));
  if(r.ok){
    msg.textContent = "Fertig!";
    out.innerHTML = `
      <p><b>Share Link</b></p>
      <p><a target="_blank" href="${j.url}">${location.origin}${j.url}</a></p>
      <p><a target="_blank" href="${j.index}">${location.origin}${j.index}</a></p>`;
  } else {
    msg.textContent = "Fehler: " + (j.message || j.error || "unknown");
  }
});
</script>
```

Fertig.
