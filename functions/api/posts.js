import { json, storeImage, ipHash, clean, toPublic, handleError, HttpError } from "../../lib/api.js";

const HOURLY_LIMIT = 10; // new spots per visitor per hour

// GET /api/posts — latest spots
export async function onRequestGet({ env }) {
  try {
    const { results } = await env.DB.prepare(
      "SELECT * FROM posts WHERE hidden = 0 ORDER BY created_at DESC LIMIT 500"
    ).all();
    return json({ posts: results.map(toPublic) });
  } catch (e) { return handleError(e); }
}

// POST /api/posts — multipart form: image, title, city, state, pin, cat, note
export async function onRequestPost({ request, env }) {
  try {
    const form = await request.formData();
    const title = clean(form.get("title"), 90);
    const city = clean(form.get("city"), 60);
    const pin = clean(form.get("pin"), 6);
    if (!title || !city) throw new HttpError(400, "Add what's wrong and the area or city.");
    if (pin && !/^\d{6}$/.test(pin)) throw new HttpError(400, "PIN code must be 6 digits.");

    const hash = await ipHash(request);
    const since = Date.now() - 3600_000;
    const row = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM posts WHERE ip_hash = ? AND created_at > ?"
    ).bind(hash, since).first();
    if (row && row.n >= HOURLY_LIMIT) throw new HttpError(429, "You've posted a lot this hour. Try again later.");

    const img = await storeImage(env, form.get("image"));
    const id = crypto.randomUUID();
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO posts (id,title,city,state,pin,cat,note,created_at,ip_hash,now_img,now_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`
    ).bind(id, title, city, clean(form.get("state"), 60), pin, clean(form.get("cat"), 40),
      clean(form.get("note"), 300), now, hash, img, now).run();

    const created = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(id).first();
    return json({ post: toPublic(created) }, 201);
  } catch (e) { return handleError(e); }
}
