import { createClient } from "npm:@supabase/supabase-js@2";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const BOT = (Deno.env.get("BOT_TOKEN") || "").trim(), SITE = "https://maddsgnr.github.io/PhotoBooth/";
const H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Cache-Control": "no-store" };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...H, "Content-Type": "application/json" } });
const sha = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const must = <T>(r: { data: T; error: unknown }) => { if (r.error) throw r.error; return r.data; };
async function tg(m: string, body: Record<string, unknown> | FormData) {
  const f = body instanceof FormData;
  const r = await (await fetch(`https://api.telegram.org/bot${BOT}/${m}`, { method: "POST", ...(f ? { body } : { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }) })).json();
  if (!r.ok) throw new Error(`telegram ${m}: ${r.description}`);
  return r.result;
}
/* личная ссылка на заказы: в базе лежит только отпечаток ключа */
async function link(id?: number) {
  const k = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
  await db.from("sessions").delete().lt("expires_at", new Date().toISOString());
  must(await db.from("sessions").insert({ token_hash: await sha(k), expires_at: new Date(Date.now() + 60 * 864e5).toISOString() }));
  return `${SITE}orders.html#k=${k}${id ? "&id=" + id : ""}`;
}
async function owner() { return must(await db.from("owner").select("*").eq("id", 1).maybeSingle()); }
/* тарифы хозяйки: пластик за кг, час печати, наценка %, фото и упаковка по форматам. Наружу уходят только итоговые ставки, без наценки отдельно */
type T = { kg: number; hour: number; markup: number; booth: number; polaroid: number; photo: number };
const KEYS = ["kg", "hour", "markup", "booth", "polaroid", "photo"] as const;
async function rates() {
  const t = must(await db.from("settings").select("tariff").eq("id", 1).single())?.tariff as T | null; if (!t) return null;
  const m = 1 + t.markup / 100; return { g: t.kg / 1000 * m, h: t.hour * m, base: { booth: t.booth, polaroid: t.polaroid, photo: t.photo } as Record<string, number> };
}
// deno-lint-ignore no-explicit-any
async function notify(o: any) {
  const me = await owner(); if (!BOT || !me?.chat_id) return false;
  const text = `Новый заказ ${o.id}\n${o.summary}${o.price ? "\nЦена на сайте: " + o.price.toLocaleString("ru-RU") + " сум" : ""}\n\n${o.name}, ${o.phone}\n${o.address}${o.comment ? "\n" + o.comment : ""}`.slice(0, 1000);
  const kb = { inline_keyboard: [[{ text: "Открыть заказ", url: await link(o.id) }]] };
  const pic = o.files.find((x: string) => x.endsWith("/frame.jpg"));
  const file = pic ? (await db.storage.from("orders").download(pic)).data : null;
  if (file) { const f = new FormData(); f.set("chat_id", String(me.chat_id)); f.set("caption", text); f.set("reply_markup", JSON.stringify(kb)); f.set("photo", file, "frame.jpg"); await tg("sendPhoto", f); }
  else await tg("sendMessage", { chat_id: me.chat_id, text, reply_markup: kb });
  await db.from("orders").update({ notified: true }).eq("id", o.id); return true;
}
/* мелочи: картинки, что лежат на сайте, начинаются с img/, загруженные хозяйкой живут в хранилище shop */
const purl = (x: string) => x.startsWith("img/") ? SITE + x : db.storage.from("shop").getPublicUrl(x).data.publicUrl;
type Item = { id: number; title: string; price: number; photos: number; stock: number | null };
async function goods(list: unknown) {
  if (!Array.isArray(list) || !list.length || list.length > 12) return null;
  const g = list.map((x) => ({ id: Number(x?.id), n: Number(x?.n), f: Number(x?.f) || 0 }));
  if (g.some((x) => !Number.isInteger(x.id) || !Number.isInteger(x.n) || x.n < 1 || x.n > 20 || !Number.isInteger(x.f) || x.f < 0 || x.f > 4) || new Set(g.map((x) => x.id)).size !== g.length) return null;
  const I = must(await db.from("items").select("id,title,price,photos,stock").in("id", g.map((x) => x.id)).eq("hidden", false).not("price", "is", null)) as Item[];
  if (I.length !== g.length) return null;
  let at = 0; const L: string[] = []; let price = 0;
  for (const x of g) { const i = I.find((q) => q.id === x.id)!; if (i.photos ? x.f < 1 || x.f > i.photos : x.f) return null; price += i.price * x.n; L.push(`${i.title}, ${x.n} шт.${x.f ? ` Фото ${x.f > 1 ? `${at + 1}–${at + x.f}` : at + 1}` : ""}`); at += x.f; }
  return at > 8 ? null : { g, price, photos: at, summary: L.join("\n") };
}
async function items(req: Request) {
  if (!await authed(req)) return out({ error: "Ссылка устарела" }, 401);
  if (req.method === "POST") {
    if (+(req.headers.get("content-length") || 0) > 25e6) return out({ error: "Фото слишком большие" }, 413);
    const f = await req.formData(), d = JSON.parse(String(f.get("data") || "{}")), id = d.id ? Number(d.id) : 0;
    const old = id ? must(await db.from("items").select("pics").eq("id", id).single())!.pics as string[] : [];
    const drop = async (l: string[]) => { const x = l.filter((p) => !p.startsWith("img/")); if (x.length) await db.storage.from("shop").remove(x); };
    if (d.del) { must(await db.from("items").delete().eq("id", id).select("id").single()); await drop(old); return out({ ok: true }); }
    const num = (v: unknown, max: number) => { if (v === null || v === "" || v === undefined) return null; const n = Number(v); if (!Number.isInteger(n) || n < 0 || n > max) throw new Bad("Проверь цену и количество"); return n; };
    const row = { title: String(d.title || "").trim().slice(0, 80), about: String(d.about || "").trim().slice(0, 400), price: num(d.price, 1e8) || null, stock: num(d.stock, 9999), photos: num(d.photos, 4) || 0, hidden: !!d.hidden };
    if (!row.title) return out({ error: "Нужно название" }, 400);
    const pics = old.filter((x) => Array.isArray(d.keep) && d.keep.includes(x));
    for (let i = 1; i <= 6 && pics.length < 6; i++) {
      const x = f.get("pic" + i); if (!(x instanceof File)) continue; const u = new Uint8Array(await x.arrayBuffer());
      if (u.length > 8e6 || u[0] !== 0xff || u[1] !== 0xd8) return out({ error: "Фото не подошло, попробуй другое" }, 400);
      const p = crypto.randomUUID() + ".jpg"; must(await db.storage.from("shop").upload(p, u, { contentType: "image/jpeg", cacheControl: "31536000" })); pics.push(p);
    }
    if (!pics.length) return out({ error: "Нужна хотя бы одна фотография" }, 400);
    const q = id ? db.from("items").update({ ...row, pics }).eq("id", id) : db.from("items").insert({ ...row, pics });
    must(await q.select("id").single()); await drop(old.filter((x) => !pics.includes(x))); return out({ ok: true });
  }
  return out((must(await db.from("items").select("*").order("id")) || []).map((i) => ({ ...i, urls: i.pics.map(purl) })));
}
class Bad extends Error {}
async function order(req: Request) {
  if (+(req.headers.get("content-length") || 0) > 25e6) return out({ error: "Файлы слишком большие" }, 413);
  const f = await req.formData(), d = JSON.parse(String(f.get("data") || "{}")), s = (k: string, n: number) => String(d[k] ?? "").trim().slice(0, n);
  const row = { name: s("name", 80), phone: s("phone", 30), address: s("address", 300), comment: s("comment", 500), summary: s("summary", 1000), client_key: s("key", 36) };
  if (d.goods) row.summary = "мелочи";
  if (!row.name || row.phone.replace(/\D/g, "").length < 9 || !row.address || !row.summary || !/^[0-9a-f-]{36}$/.test(row.client_key)) return out({ error: "Проверьте имя, телефон и адрес" }, 400);
  let spec = d.spec && typeof d.spec === "object" && JSON.stringify(d.spec).length < 8000 ? d.spec : {};
  const n = (k: string, max: number) => { const v = Number(d.calc?.[k]); return v > 0 && v <= max ? v : 0; };
  const calc = n("g", 2000) && n("h", 100) ? { g: n("g", 2000), h: n("h", 100), w: n("w", 1000), l: n("l", 1000), z: n("z", 200) } : null;
  /* цену считаем заново здесь, присланной из браузера не верим */
  const R = await rates(), base = R?.base[String(d.spec?.format)], fprice = R && calc && base != null ? Math.ceil((base + R.g * calc.g + R.h * calc.h) / 1000) * 1000 : null;
  const was = must(await db.from("orders").select("id").eq("client_key", row.client_key).maybeSingle()); if (was) return out({ id: was.id });
  const G = d.goods ? await goods(d.goods) : null; if (d.goods && !G) return out({ error: "Что-то из корзины уже недоступно. Обновите страницу" }, 409);
  const price = G ? G.price : fprice; if (G) { row.summary = G.summary.slice(0, 1000); spec = { goods: G.g }; }
  const ip_hash = await sha("ip" + (req.headers.get("x-forwarded-for") || "").split(",")[0] + Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!.slice(-12)), hour = new Date(Date.now() - 36e5).toISOString();
  const a = await db.from("orders").select("id", { count: "exact", head: true }).eq("ip_hash", ip_hash).gt("created_at", hour), b = await db.from("orders").select("id", { count: "exact", head: true }).gt("created_at", hour);
  if (a.error || b.error) throw a.error || b.error;
  if (a.count! >= 6 || b.count! >= 60) return out({ error: "Слишком много заказов подряд, попробуйте через час" }, 429);
  const files: string[] = [];
  for (const n of ["frame", "photo1", "photo2", "photo3", "photo4", "photo5", "photo6", "photo7", "photo8"]) {
    const x = f.get(n); if (!(x instanceof File)) continue;
    const u = new Uint8Array(await x.arrayBuffer()); if (u.length > 8e6 || u[0] !== 0xff || u[1] !== 0xd8) return out({ error: "Фото не подошло, попробуйте ещё раз" }, 400);
    const p = `${row.client_key}/${n}.jpg`; must(await db.storage.from("orders").upload(p, u, { contentType: "image/jpeg", upsert: true })); files.push(p);
  }
  if (G ? files.filter((p) => p.includes("/photo")).length !== G.photos : !files.some((p) => p.includes("/photo"))) return out({ error: "Фото не дошло, попробуйте ещё раз" }, 400);
  if (G) { const t = await db.rpc("take_items", { g: G.g }); if (t.error) { if (String(t.error.message).includes("sold_out")) return out({ error: "Пока вы оформляли, вещь разобрали. Обновите страницу" }, 409); throw t.error; } }
  const o = must(await db.from("orders").insert({ ...row, spec, files, ip_hash, price, calc: G ? null : calc }).select().single());
  try { await notify(o); } catch (e) { console.error(String(e)); }
  return out({ id: o.id });
}
async function hook(req: Request) {
  if (!BOT || req.headers.get("x-telegram-bot-api-secret-token") !== await sha("wh:" + BOT)) return out({}, 401);
  const m = (await req.json()).message; if (!m?.text || m.chat?.type !== "private") return out({});
  const id = m.chat.id, t = m.text.trim(), me = await owner(), say = (text: string, x = {}) => tg("sendMessage", { chat_id: id, text, ...x });
  try {
    if (me?.chat_id === id) await say("Все заказы лежат на странице по кнопке. Новые я пришлю сюда сам. Ссылка личная, не пересылай её никому.", { reply_markup: { inline_keyboard: [[{ text: "Открыть заказы", url: await link() }]] } });
    else if (me && !me.chat_id && me.claim_hash && me.claim_tries < 10 && await sha(t.replace(/^\/start\s*/, "").toUpperCase()) === me.claim_hash) {
      must(await db.from("owner").update({ chat_id: id, claim_hash: null }).eq("id", 1).is("chat_id", null).select().single());
      await say("Готово, это твой бот. Сюда будут приходить заказы фотобудки. Напиши мне что угодно, и я дам ссылку на все заказы.");
      for (const o of must(await db.from("orders").select("*").eq("notified", false).order("id").limit(20)) || []) await notify(o);
    } else if (me && !me.chat_id) { if (t !== "/start") await db.from("owner").update({ claim_tries: me.claim_tries + 1 }).eq("id", 1); await say("Пришли код, который тебе дали для подключения."); }
    else await say("Заказать фото и рамку можно на сайте " + SITE);
  } catch (e) { console.error(String(e)); }
  return out({});
}
async function authed(req: Request) {
  const k = (req.headers.get("authorization") || "").replace("Bearer ", ""); if (!/^[0-9a-f]{64}$/.test(k)) return false;
  return !!must(await db.from("sessions").select("token_hash").eq("token_hash", await sha(k)).gt("expires_at", new Date().toISOString()).maybeSingle());
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: H });
  const p = new URL(req.url).pathname.split("/").pop();
  try {
    if (p === "order" && req.method === "POST") return await order(req);
    if (p === "tg" && req.method === "POST") return await hook(req);
    if (p === "setup") {
      if (!BOT) return out({ bot: null });
      const me = await tg("getMe", {}); await tg("setWebhook", { url: Deno.env.get("SUPABASE_URL") + "/functions/v1/api/tg", secret_token: await sha("wh:" + BOT), allowed_updates: ["message"] });
      return out({ bot: me.username, owner: !!(await owner())?.chat_id });
    }
    if (p === "shop") return out((must(await db.from("items").select("id,title,about,price,photos,stock,pics").eq("hidden", false).order("id")) || []).map((i) => ({ ...i, pics: i.pics.map(purl), hang: i.pics[0]?.startsWith("img/") })));
    if (p === "items") return await items(req);
    if (p === "prices") return out(await rates());
    if (p === "tariffs") {
      if (!await authed(req)) return out({ error: "Ссылка устарела" }, 401);
      if (req.method === "POST") {
        const b = await req.json(), t: Record<string, number> = {};
        for (const k of KEYS) { const v = Number(b[k]); if (!Number.isFinite(v) || v < 0 || v > 1e8) return out({ error: "Проверь числа" }, 400); t[k] = v; }
        must(await db.from("settings").update({ tariff: t }).eq("id", 1).select("id").single()); return out({ ok: true });
      }
      return out(must(await db.from("settings").select("tariff").eq("id", 1).single())?.tariff ?? null);
    }
    if (p === "orders") {
      if (!await authed(req)) return out({ error: "Ссылка устарела" }, 401);
      if (req.method === "POST") { const { id, status } = await req.json(); must(await db.from("orders").update({ status }).eq("id", id).select("id").single()); return out({ ok: true }); }
      const l = must(await db.from("orders").select("id,created_at,status,name,phone,address,comment,summary,spec,files,price,calc").order("id", { ascending: false }).limit(200)) || [];
      const all = l.flatMap((o) => o.files), sg = all.length ? must(await db.storage.from("orders").createSignedUrls(all, 7200)) || [] : [], by = new Map(sg.map((x) => [x.path, x.signedUrl]));
      return out(l.map((o) => ({ ...o, files: o.files.map((x: string) => ({ n: x.split("/")[1], u: by.get(x) })) })));
    }
    return out({ error: "Нет такой страницы" }, 404);
  } catch (e) { if (e instanceof Bad) return out({ error: e.message }, 400); console.error(e instanceof Error ? e.message : JSON.stringify(e)); return out({ error: "Не получилось, попробуйте ещё раз" }, 500); }
});
