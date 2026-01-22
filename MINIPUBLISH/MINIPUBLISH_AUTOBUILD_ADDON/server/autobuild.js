import path from "path";
import fs from "fs";
import crypto from "crypto";

function slugify(){
  return crypto.randomBytes(4).toString("hex");
}

function safeText(s, max=400){
  return String(s||"").replace(/[\u0000-\u001f]/g," ").slice(0,max);
}

function readTpl(root, rel){
  return fs.readFileSync(path.join(root, rel), "utf-8");
}

function writeFile(filePath, content){
  fs.mkdirSync(path.dirname(filePath), { recursive:true });
  fs.writeFileSync(filePath, content, "utf-8");
}

function applyPlaceholders(text, vars){
  return text.replace(/\{\{(\w+)\}\}/g, (_,k)=> (vars[k] ?? ""));
}

export async function handleAutoBuild({ req, user, SITES_DIR }){
  const idea = safeText(req.body?.idea, 2000);
  const template = safeText(req.body?.template, 40) || "landing";

  const slug = slugify();
  const siteDir = path.join(SITES_DIR, slug);
  fs.mkdirSync(siteDir, { recursive:true });

  const tplRoot = path.join(process.cwd(), "server", "templates");
  const tplMap = {
    landing: "landing",
    storyroulette: "storyroulette",
    quiz: "quiz",
    musicmini: "musicmini"
  };
  const dir = tplMap[template] || "landing";
  const srcDir = path.join(tplRoot, dir);

  if(!fs.existsSync(srcDir)) throw new Error("template_missing");

  // Variables
  const title = dir === "landing" ? "Deine neue Website" :
                dir === "storyroulette" ? "Story Roulette" :
                dir === "quiz" ? "Quiz Arena" : "Music Mini Studio";

  const vars = {
    TITLE: title,
    IDEA: idea || "Beschreibung fehlt.",
    OWNER: user?.email || "creator",
    YEAR: String(new Date().getFullYear()),
    BUILD: new Date().toISOString()
  };

  // Copy all files from template folder
  const stack = [ { from: srcDir, to: siteDir } ];
  while(stack.length){
    const {from, to} = stack.pop();
    for(const ent of fs.readdirSync(from, {withFileTypes:true})){
      const src = path.join(from, ent.name);
      const dst = path.join(to, ent.name);
      if(ent.isDirectory()){
        fs.mkdirSync(dst, { recursive:true });
        stack.append({from: src, to: dst});
      } else {
        const ext = ent.name.split(".").pop().toLowerCase();
        const isText = ["html","css","js","json","txt","md","webmanifest"].includes(ext);
        if(isText){
          const raw = fs.readFileSync(src, "utf-8");
          writeFile(dst, applyPlaceholders(raw, vars));
        } else {
          fs.copyFileSync(src, dst);
        }
      }
    }
  }

  // simple metadata
  writeFile(path.join(siteDir, "build.json"), JSON.stringify({
    slug, template: dir, idea, owner: vars.OWNER, builtAt: vars.BUILD
  }, null, 2));

  return {
    slug,
    url: `/s/${slug}/`,
    index: `/s/${slug}/index.html`
  };
}
