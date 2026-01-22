const $ = (s)=>document.querySelector(s);

let state = { players:12, seconds:60, round:0, pages:[] };
let timer = null;
let left = 0;

function renderRounds(){
  const box = $("#rounds");
  box.innerHTML = "";
  state.pages.forEach((p,i)=>{
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `<b>Runde ${i+1}</b><div class="tiny">${escapeHtml(p).slice(0,180)}</div>`;
    box.appendChild(div);
  });
}
function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, m=>({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[m]));
}

$("#start").addEventListener("click", ()=>{
  state.players = Math.max(2, Math.min(200, Number($("#players").value||12)));
  state.seconds = Math.max(10, Math.min(600, Number($("#seconds").value||60)));
  state.round = 1;
  left = state.seconds;
  $("#status").textContent = `Runde 1 läuft… Zeit: ${left}s`;
  clearInterval(timer);
  timer = setInterval(()=>{
    left--;
    $("#status").textContent = `Runde ${state.round} läuft… Zeit: ${left}s`;
    if(left<=0){
      clearInterval(timer);
      $("#status").textContent = `Runde ${state.round} vorbei. Speichere deinen Abschnitt!`;
    }
  }, 1000);
});

$("#save").addEventListener("click", ()=>{
  const t = String($("#page").value||"").trim();
  if(!t){ $("#status").textContent = "Schreibe erst etwas."; return; }
  state.pages.push(t);
  $("#page").value = "";
  renderRounds();
  state.round++;
  left = state.seconds;
  $("#status").textContent = `Runde ${state.round} bereit. Drücke Start (oder starte Timer neu).`;
});

$("#export").addEventListener("click", ()=>{
  const text = state.pages.map((p,i)=>`Runde ${i+1}\n${p}\n`).join("\n");
  const blob = new Blob([text], {type:"text/plain;charset=utf-8"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "story-roulette.txt";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href), 5000);
});

renderRounds();
