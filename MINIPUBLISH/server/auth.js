import crypto from "crypto";
import { db } from "./db.js";

const COOKIE = "mp_session";
const sessions = new Map(); // sid -> {userId, exp}

function now(){ return Date.now(); }

function makeSid(){
  return crypto.randomBytes(24).toString("hex");
}

export function setSessionCookie(res, user){
  const sid = makeSid();
  const exp = now() + 7*24*60*60*1000;
  sessions.set(sid, { userId: user.id, exp });
  res.cookie(COOKIE, sid, {
    httpOnly: true,
    sameSite: "lax",
    secure: String(process.env.COOKIE_SECURE||"0")==="1",
    maxAge: 7*24*60*60*1000
  });
}

export function clearSessionCookie(res){
  res.clearCookie(COOKIE);
}

export function getSessionUser(req){
  const sid = req.cookies?.[COOKIE];
  if(!sid) return null;
  const rec = sessions.get(sid);
  if(!rec) return null;
  if(rec.exp < now()){
    sessions.delete(sid);
    return null;
  }
  // cache user object on req
  if(req._mp_user) return req._mp_user;
  return null;
}

// middleware resolves user lazily
async function resolveUser(req){
  const sid = req.cookies?.[COOKIE];
  if(!sid) return null;
  const rec = sessions.get(sid);
  if(!rec) return null;
  if(rec.exp < now()){
    sessions.delete(sid);
    return null;
  }
  const user = await db.users.findById(rec.userId);
  req._mp_user = user;
  return user;
}

export async function authRequired(req, res, next){
  const user = await resolveUser(req);
  if(!user) return res.status(401).json({ ok:false, error:"not_logged_in" });
  next();
}

export async function adminRequired(req, res, next){
  const user = await resolveUser(req);
  if(!user) return res.status(401).json({ ok:false, error:"not_logged_in" });
  if(user.role !== "admin") return res.status(403).json({ ok:false, error:"admin_only" });
  next();
}

export function getSessionUser(req){
  return req._mp_user || null;
}
