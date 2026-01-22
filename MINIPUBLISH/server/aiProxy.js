export async function aiProxyHandler(req, res){
  const url = (process.env.AI_API_URL || "").trim();
  const key = (process.env.AI_API_KEY || "").trim();
  const model = (process.env.AI_MODEL || "").trim();

  if(!url || !key){
    return res.status(400).json({ ok:false, error:"ai_not_configured" });
  }
  const prompt = String(req.body?.prompt || "").slice(0, 8000);
  if(!prompt) return res.status(400).json({ ok:false, error:"missing_prompt" });

  const payload = {
    model: model || undefined,
    messages: [{ role: "user", content: prompt }]
  };

  try{
    const r = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type":"application/json",
        "Authorization": `Bearer ${key}`
      },
      body: JSON.stringify(payload)
    });
    const data = await r.json().catch(()=>null);
    if(!r.ok){
      return res.status(502).json({ ok:false, error:"ai_upstream_error", status:r.status, data });
    }
    const text = data?.choices?.[0]?.message?.content ?? data?.output ?? data?.text ?? "";
    res.json({ ok:true, text, raw: data });
  }catch(e){
    res.status(502).json({ ok:false, error:"ai_proxy_failed", message:String(e?.message||e) });
  }
}
