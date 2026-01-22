import path from "path";
import fs from "fs";
import crypto from "crypto";
import multer from "multer";
import unzipper from "unzipper";
import { db } from "./db.js";

const MAX_ZIP_BYTES = Number(process.env.MAX_ZIP_BYTES || 50 * 1024 * 1024);

export const uploadZipMiddleware = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads"),
    filename: (req, file, cb) => cb(null, Date.now() + "-" + safeName(file.originalname))
  }),
  limits: { fileSize: MAX_ZIP_BYTES },
  fileFilter: (req, file, cb) => {
    if(!file.originalname.toLowerCase().endsWith(".zip")) return cb(new Error("Only .zip allowed"));
    cb(null, true);
  }
}).single("zip");

function safeName(name){
  return String(name||"upload.zip").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
}

function slugify(){
  return crypto.randomBytes(4).toString("hex");
}

async function findIndexRoot(dir){
  // if dir contains index.html -> ok
  const direct = path.join(dir, "index.html");
  if(fs.existsSync(direct)) return dir;

  // else if single top folder -> check inside
  const entries = fs.readdirSync(dir, { withFileTypes:true }).filter(d=>d.isDirectory());
  if(entries.length === 1){
    const nested = path.join(dir, entries[0].name);
    const nestedIndex = path.join(nested, "index.html");
    if(fs.existsSync(nestedIndex)) return nested;
  }
  // search deeper (limited)
  const maxDepth = 3;
  function search(current, depth){
    if(depth>maxDepth) return null;
    const idx = path.join(current, "index.html");
    if(fs.existsSync(idx)) return current;
    for(const ent of fs.readdirSync(current, {withFileTypes:true})){
      if(ent.isDirectory()){
        const found = search(path.join(current, ent.name), depth+1);
        if(found) return found;
      }
    }
    return null;
  }
  return search(dir, 0);
}

export async function handleZipUpload({ req, user, SITES_DIR, UPLOADS_DIR }){
  if(!req.file) throw new Error("missing_zip");

  const slug = slugify();
  const siteDir = path.join(SITES_DIR, slug);
  fs.mkdirSync(siteDir, { recursive: true });

  // unzip into siteDir/tmp then move root into siteDir
  const tmpDir = path.join(siteDir, "__tmp__");
  fs.mkdirSync(tmpDir, { recursive: true });

  await fs.createReadStream(req.file.path)
    .pipe(unzipper.Extract({ path: tmpDir }))
    .promise();

  // choose root that contains index.html
  const root = await findIndexRoot(tmpDir);
  if(!root) throw new Error("index.html not found in zip");

  // move content
  for(const ent of fs.readdirSync(root)){
    const src = path.join(root, ent);
    const dst = path.join(siteDir, ent);
    if(fs.existsSync(dst)) fs.rmSync(dst, { recursive:true, force:true });
    fs.renameSync(src, dst);
  }

  // cleanup
  fs.rmSync(tmpDir, { recursive:true, force:true });
  fs.rmSync(req.file.path, { force:true });

  await db.sites.createSite({ ownerId: user.id, slug, rootPath: siteDir });

  return {
    slug,
    url: `/s/${slug}/`,
    index: `/s/${slug}/index.html`
  };
}
