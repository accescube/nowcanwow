// Shared helpers for the Now Can Wow API (Cloudflare Pages Functions).
export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // client shrinks to ~300 KB; 4 MB hard cap

// Accept only real JPEG / PNG / WebP by checking magic bytes, not the claimed type.
export function sniffImage(bytes) {
  const b = new Uint8Array(bytes.slice(0, 12));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
}

export async function storeImage(env, file) {
  if (!file || typeof file === "string") throw new HttpError(400, "Choose an image to upload.");
  if (file.size > MAX_IMAGE_BYTES) throw new HttpError(413, "That image is too large. Pick one under 4 MB.");
  const buf = await file.arrayBuffer();
  const type = sniffImage(buf);
  if (!type) throw new HttpError(415, "Use a JPG, PNG or WebP image.");
  const key = crypto.randomUUID().replace(/-/g, "");
  await env.IMAGES.put(key, buf, { metadata: { type } });
  return key;
}

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export async function ipHash(request) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + "|" + day));
  return [...new Uint8Array(d)].slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join("");
}

export const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function toPublic(r) {
  const slot = (img, at) => (img ? { img: "/img/" + img, at } : null);
  return {
    id: r.id, title: r.title, city: r.city, state: r.state, pin: r.pin, cat: r.cat, note: r.note,
    createdAt: r.created_at,
    now: slot(r.now_img, r.now_at), can: slot(r.can_img, r.can_at), wow: slot(r.wow_img, r.wow_at),
  };
}

export function handleError(e) {
  if (e instanceof HttpError) return json({ error: e.message }, e.status);
  console.error(e);
  return json({ error: "Something went wrong. Try again." }, 500);
}
