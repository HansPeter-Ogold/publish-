const questions = [
  { q:"Wie viele Saiten hat eine Standard-Gitarre?", a:["4","5","6","8"], c:2 },
  { q:"Welche Note ist in der Mitte der Klaviertastatur grob 'C4'?", a:["Mittleres C","A4","D2","G5"], c:0 },
  { q:"Was bedeutet BPM?", a:["Beats per Minute","Bass per Measure","Bars per Melody","Beats per Measure"], c:0 }
];
let idx = 0;
let score = 0;

const qEl = document.querySelector("#q");
const aEl = document.querySelector("#a");
const msg = document.querySelector("#msg");

function render(){
  const item = questions[idx];
  qEl.innerHTML = `<h2>${item.q}</h2>`;
  aEl.innerHTML = "";
  msg.textContent = `Punkte: ${score}`;
  item.a.forEach((t,i)=>{
    const d = document.createElement("div");
    d.className = "ans";
    d.textContent = t;
    d.onclick = ()=>{
      if(i===item.c){ score++; msg.textContent = "Richtig! Punkte: " + score; }
      else msg.textContent = "Falsch. Punkte: " + score;
    };
    aEl.appendChild(d);
  });
}

document.querySelector("#next").onclick = ()=>{
  idx = (idx+1) % questions.length;
  render();
};
render();
