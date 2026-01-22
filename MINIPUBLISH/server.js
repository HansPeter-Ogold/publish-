import express from "express";
import path from "path";
import fs from "fs";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { WebSocketServer } from "ws";

import { initDb, ensureAdmin, db } from "./server/db.js";
import { authRequired, adminRequired, setSessionCookie, clearSessionCookie, getSessionUser } from "./server/auth.js";
import { uploadZipMiddleware, handleZipUpload } from "./server/publish.js";
import { aiProxyHandler } from "./server/aiProxy.js";
import { logEvent, getRecentLogs } from "./server/logs.js";

const app = express();
const PORT = Number(process.env.PORT || 3000);

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");
const SITES_DIR = path.join(ROOT, "sites");
const UPLOADS_DIR = path.join(ROOT, "uploads");

fs.mkdirSync(SITES_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

await initDb();
await ensureAdmin();

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "default-src": ["'self'"],
      "script-src": ["'self'", "'unsafe-inline'"],
      "style-src": ["'self'", "'unsafe-inline'"],
      "img-src": ["'self'", "data:", "blob:"],
      "connect-src": ["'self'", "ws:", "wss:"]
    }
  }
}));
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false
});
app.use(limiter);

// Static UI
app.use(express.static(PUBLIC_DIR));

// Published sites: /s/<slug>/
app.use("/s", express.static(SITES_DIR, {
  extensions: ["html"]
}));

// API: whoami
app.get("/api/me", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.json({ ok: true, user: null });
  res.json({ ok: true, user: { id: user.id, email: user.email, role: user.role } });
});

// API: login
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = await db.users.verifyUser(email, password);
  if (!user) {
    logEvent("auth", `Failed login for ${String(email||"").toLowerCase()}`, "warn");
    return res.status(401).json({ ok: false, error: "invalid_credentials" });
  }
  setSessionCookie(res, user);
  logEvent("auth", `Login: ${user.email}`, "info");
  res.json({ ok: true });
});

// API: logout
app.post("/api/logout", (req, res) => {
  const user = getSessionUser(req);
  if (user) logEvent("auth", `Logout: ${user.email}`, "info");
  clearSessionCookie(res);
  res.json({ ok: true });
});

// API: create user (admin)
app.post("/api/admin/users", adminRequired, async (req, res) => {
  const { email, password, role } = req.body || {};
  const created = await db.users.createUser(email, password, role || "user");
  if (!created.ok) return res.status(400).json(created);
  logEvent("admin", `User created: ${email}`, "info");
  res.json(created);
});

// API: list sites
app.get("/api/sites", authRequired, async (req, res) => {
  const user = getSessionUser(req);
  const sites = await db.sites.listSitesFor(user);
  res.json({ ok: true, sites });
});

// API: publish zip
app.post("/api/publish", authRequired, uploadZipMiddleware, async (req, res) => {
  try {
    const user = getSessionUser(req);
    const result = await handleZipUpload({ req, user, SITES_DIR, UPLOADS_DIR });
    logEvent("publish", `Site published by ${user.email}: ${result.slug}`, "info");
    res.json({ ok: true, ...result });
  } catch (e) {
    logEvent("publish", `Publish error: ${e?.message || e}`, "error");
    res.status(500).json({ ok: false, error: "publish_failed", message: String(e?.message || e) });
  }
});

// API: AI proxy (optional)
app.post("/api/ai", authRequired, aiProxyHandler);

// Admin logs
app.get("/api/admin/logs", adminRequired, (req, res) => {
  res.json({ ok: true, logs: getRecentLogs() });
});

// Health
app.get("/health", (req, res) => res.send("OK"));

// 404
app.use((req, res) => res.status(404).send("Not Found"));

// Start server
const server = app.listen(PORT, () => {
  logEvent("server", `MiniPublish running on port ${PORT}`, "info");
  console.log("MiniPublish running on port", PORT);
});

// WebSocket for admin live logs
const wss = new WebSocketServer({ server, path: "/ws" });
wss.on("connection", (ws) => {
  ws.send(JSON.stringify({ type: "hello", logs: getRecentLogs() }));
});
setInterval(() => {
  const payload = JSON.stringify({ type: "logs", logs: getRecentLogs() });
  wss.clients.forEach(c => {
    try { c.send(payload); } catch {}
  });
}, 1500);
