/**
 * Minimal Gaian v2 client (https://developer.gaian.network/v2).
 * Auth: HMAC-SHA256 over apiKey + METHOD + path + query + canonicalBody + timestamp (Unix seconds),
 * base64url with "=" padding kept. Body = compact JSON with top-level keys sorted.
 */
export type GaianEnv = { GAIAN_KEY: string; GAIAN_SECRET: string; GAIAN_BASE?: string };

const b64url = (buf: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_");

export const canonical = (body?: Record<string, unknown>) =>
  body ? JSON.stringify(Object.fromEntries(Object.keys(body).sort().map((k) => [k, body[k]]))) : "";

export async function gaian<T = any>(env: GaianEnv, method: string, path: string, body?: Record<string, unknown>, extra: Record<string, string> = {}): Promise<T> {
  const base = env.GAIAN_BASE ?? "https://sandbox.gaian.network";
  const [p, q = ""] = path.split("?");
  const ts = Math.floor(Date.now() / 1000).toString();
  const raw = canonical(body);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.GAIAN_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = b64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(env.GAIAN_KEY + method + p + q + raw + ts)));
  const res = await fetch(base + path, {
    method,
    headers: {
      "content-type": "application/json",
      "user-agent": "yapa-hackathon/1.0",
      "X-Gaian-Key": env.GAIAN_KEY,
      "X-Gaian-Signature": sig,
      "X-Gaian-Timestamp": ts,
      "X-Request-ID": crypto.randomUUID(),
      ...extra,
    },
    body: raw || undefined,
  });
  const text = await res.text();
  let json: any; try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) throw Object.assign(new Error(`Gaian ${method} ${p} → ${res.status}`), { status: res.status, body: json });
  return json as T;
}
