import { json, storeImage, toPublic, handleError, HttpError } from "../../../lib/api.js";

// POST /api/posts/:id — multipart form: slot ("can" | "wow"), image
// A slot can only be filled once, so nobody can overwrite someone else's photo.
export async function onRequestPost({ request, env, params }) {
  try {
    const form = await request.formData();
    const slot = form.get("slot");
    if (slot !== "can" && slot !== "wow") throw new HttpError(400, "Unknown photo slot.");
    const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ? AND hidden = 0").bind(params.id).first();
    if (!post) throw new HttpError(404, "This spot no longer exists.");
    if (post[slot + "_img"]) throw new HttpError(409, "Someone already added this photo. Reload to see it.");

    const img = await storeImage(env, form.get("image"));
    const res = await env.DB.prepare(
      `UPDATE posts SET ${slot}_img = ?, ${slot}_at = ? WHERE id = ? AND ${slot}_img IS NULL`
    ).bind(img, Date.now(), params.id).run();
    if (!res.meta.changes) {
      await env.IMAGES.delete(img);
      throw new HttpError(409, "Someone already added this photo. Reload to see it.");
    }
    const updated = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(params.id).first();
    return json({ post: toPublic(updated) });
  } catch (e) { return handleError(e); }
}

// DELETE /api/posts/:id — moderation, needs header x-admin-key matching the ADMIN_KEY secret
export async function onRequestDelete({ request, env, params }) {
  try {
    if (!env.ADMIN_KEY || request.headers.get("x-admin-key") !== env.ADMIN_KEY)
      throw new HttpError(403, "Not allowed.");
    const res = await env.DB.prepare("UPDATE posts SET hidden = 1 WHERE id = ?").bind(params.id).run();
    return json({ removed: res.meta.changes > 0 });
  } catch (e) { return handleError(e); }
}
