import sqlite3 from "sqlite3";
import path from "path";
import bcrypt from "bcryptjs";
import { logEvent } from "./logs.js";

const DB_PATH = path.join(process.cwd(), "db.sqlite");

let _db;

function run(sql, params=[]){
  return new Promise((resolve, reject) => {
    _db.run(sql, params, function(err){
      if (err) return reject(err);
      resolve(this);
    });
  });
}
function get(sql, params=[]){
  return new Promise((resolve, reject) => {
    _db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}
function all(sql, params=[]){
  return new Promise((resolve, reject) => {
    _db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

export const db = {
  users: {
    async createUser(email, password, role="user"){
      email = String(email||"").trim().toLowerCase();
      if(!email || !password) return { ok:false, error:"missing_fields" };
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok:false, error:"invalid_email" };
      const hash = await bcrypt.hash(String(password), 10);
      try{
        await run("INSERT INTO users(email, passhash, role) VALUES(?,?,?)", [email, hash, role]);
        return { ok:true };
      }catch(e){
        if(String(e?.message||"").includes("UNIQUE")) return { ok:false, error:"email_exists" };
        return { ok:false, error:"db_error" };
      }
    },
    async verifyUser(email, password){
      email = String(email||"").trim().toLowerCase();
      const row = await get("SELECT id,email,passhash,role FROM users WHERE email=?", [email]);
      if(!row) return null;
      const ok = await bcrypt.compare(String(password||""), row.passhash);
      if(!ok) return null;
      return { id: row.id, email: row.email, role: row.role };
    },
    async findById(id){
      return await get("SELECT id,email,role FROM users WHERE id=?", [id]);
    },
    async ensureAdmin(email, password){
      email = String(email||"").trim().toLowerCase();
      const existing = await get("SELECT id FROM users WHERE email=?", [email]);
      if(existing) return;
      const created = await db.users.createUser(email, password, "admin");
      if(created.ok) logEvent("db", `Admin created: ${email}`, "info");
    }
  },
  sites: {
    async createSite({ownerId, slug, rootPath}){
      await run("INSERT INTO sites(owner_id, slug, root_path, created_at) VALUES(?,?,?,?)",
        [ownerId, slug, rootPath, new Date().toISOString()]);
    },
    async listSitesFor(user){
      if(user.role === "admin"){
        return await all("SELECT id, owner_id, slug, root_path, created_at FROM sites ORDER BY id DESC");
      }
      return await all("SELECT id, owner_id, slug, root_path, created_at FROM sites WHERE owner_id=? ORDER BY id DESC", [user.id]);
    }
  }
};

export async function initDb(){
  sqlite3.verbose();
  _db = new sqlite3.Database(DB_PATH);
  await run(`CREATE TABLE IF NOT EXISTS users(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    passhash TEXT NOT NULL,
    role TEXT NOT NULL
  )`);
  await run(`CREATE TABLE IF NOT EXISTS sites(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    root_path TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`);
}

export async function ensureAdmin(){
  const email = process.env.ADMIN_EMAIL || "admin@example.com";
  const pass = process.env.ADMIN_PASSWORD || "ChangeThis123!";
  await db.users.ensureAdmin(email, pass);
}
