let ctx=null;
let gain=null;
let waveSel=null;
let mediaRecorder=null;
let chunks=[];
let recordedBlob=null;

const notes = [
  ["C",261.63],["D",293.66],["E",329.63],["F",349.23],
  ["G",392.00],["A",440.00],["B",493.88],["C5",523.25]
];

function beep(freq){
  if(!ctx) return;
  const osc = ctx.createOscillator();
  osc.type = waveSel.value;
  osc.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = 0.2;
  osc.connect(g);
  g.connect(gain);
  osc.start();
  osc.stop(ctx.currentTime + 0.25);
}

function buildKeys(){
  const keys = document.querySelector("#keys");
  keys.innerHTML="";
  notes.forEach(([name,f])=>{
    const d=document.createElement("div");
    d.className="k";
    d.textContent=name;
    d.onclick=()=>beep(f);
    keys.appendChild(d);
  });
}

document.querySelector("#unlock").onclick = async ()=>{
  if(ctx) return;
  ctx = new (window.AudioContext||window.webkitAudioContext)();
  gain = ctx.createGain();
  gain.gain.value = 1;
  gain.connect(ctx.destination);
  waveSel = document.querySelector("#wave");
  buildKeys();
  document.querySelector("#st").textContent="Audio bereit ✅";
};

// Looper demo: record output
document.querySelector("#rec").onclick = ()=>{
  if(!ctx){ alert("Erst Audio starten!"); return; }
  const dest = ctx.createMediaStreamDestination();
  gain.disconnect();
  gain.connect(dest);
  gain.connect(ctx.destination);
  chunks=[];
  mediaRecorder = new MediaRecorder(dest.stream);
  mediaRecorder.ondataavailable = (e)=>chunks.push(e.data);
  mediaRecorder.onstop = ()=>{ recordedBlob = new Blob(chunks,{type:"audio/webm"}); };
  mediaRecorder.start();
  document.querySelector("#st").textContent="Recording…";
};

document.querySelector("#stop").onclick = ()=>{
  if(mediaRecorder && mediaRecorder.state!=="inactive"){
    mediaRecorder.stop();
    document.querySelector("#st").textContent="Aufnahme gespeichert ✅";
  }
};

document.querySelector("#play").onclick = async ()=>{
  if(!recordedBlob){ alert("Noch nichts aufgenommen."); return; }
  const ab = await recordedBlob.arrayBuffer();
  const buf = await ctx.decodeAudioData(ab.slice(0));
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination);
  src.start();
  document.querySelector("#st").textContent="Playback ▶";
};

buildKeys();
