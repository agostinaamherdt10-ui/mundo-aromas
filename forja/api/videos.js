// Videos reales de YouTube para cada módulo. Necesita YOUTUBE_API_KEY en Vercel;
// sin ella (o sin cupo) la web deja el enlace de búsqueda.
import { base, corto, json } from "./_base.js";

const sinEscapes = t => String(t || "").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

export async function POST(request) {
  const clave = (process.env.YOUTUBE_API_KEY || "").trim();
  const p = await request.json().catch(() => ({}));
  const busqueda = corto(p?.busqueda, 150);
  if (!clave || !busqueda) return json({ videos: [] });
  const permiso = await base("pedir_video", { p_token: corto(p.token, 100) });
  if (!permiso.ok) return json({ videos: [] });
  try {
    const q = new URLSearchParams({ part: "snippet", type: "video", maxResults: "10", safeSearch: "strict", relevanceLanguage: "es", videoEmbeddable: "true", q: busqueda });
    const r = await fetch(`https://www.googleapis.com/youtube/v3/search?${q}`, { headers: { "x-goog-api-key": clave }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
    const { items = [] } = await r.json();
    return json({ videos: items.filter(v => v.id?.videoId).map(v => ({ url: `https://www.youtube.com/watch?v=${v.id.videoId}`, titulo: corto(sinEscapes(`${v.snippet.title} (${v.snippet.channelTitle})`), 150) })) });
  } catch (e) {
    console.error("videos", e.message);
    return json({ videos: [] });
  }
}
