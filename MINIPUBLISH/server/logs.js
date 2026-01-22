import fs from "fs";
import path from "path";

const LOG_DIR = path.join(process.cwd(), "logs");
const LOG_FILE = path.join(LOG_DIR, "events.log");
fs.mkdirSync(LOG_DIR, { recursive: true });

const ring = [];
const MAX = 200;

export function logEvent(topic, message, level="info"){
  const entry = {
    ts: new Date().toISOString(),
    level,
    topic,
    message
  };
  ring.push(entry);
  while(ring.length > MAX) ring.shift();
  fs.appendFile(LOG_FILE, JSON.stringify(entry)+"\n", ()=>{});
}

export function getRecentLogs(){
  return ring.slice(-120);
}
