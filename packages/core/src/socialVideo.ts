import { paidGatewayCall } from "./paidData.js";
import { fetchLiveYouTubeVideo, type YouTubeVideoMetrics } from "./youtube.js";

/**
 * One reader for every platform a clipper posts on. YouTube is read free from the YouTube Data API;
 * TikTok, Instagram and X are read live through buy (usebuy), and the agent pays for each read itself over x402.
 */

export type ClipPlatform = "youtube" | "tiktok" | "instagram" | "x";

export interface LiveClip extends YouTubeVideoMetrics {
  platform: ClipPlatform;
  /** Account bio, where a clipper can also put their code */
  ownerBio: string;
  /** The x402 payment the agent made for this read, if any */
  dataPayment: { usd: string; txHash: string | null } | null;
}

const GW = "https://gateway.usebuy.ai/v1/social";

export function detectPlatform(url: string): ClipPlatform | null {
  let host = "";
  try {
    host = new URL(url.trim()).hostname.replace(/^www\.|^m\./, "").toLowerCase();
  } catch {
    return /^[a-zA-Z0-9_-]{11}$/.test(url.trim()) ? "youtube" : null;
  }
  if (host === "youtube.com" || host === "youtu.be") return "youtube";
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) return "tiktok";
  if (host === "instagram.com") return "instagram";
  if (host === "x.com" || host === "twitter.com") return "x";
  return null;
}

// Short cache so repeated previews of the same link do not pay twice
const cache = new Map<string, { at: number; clip: LiveClip }>();
const CACHE_MS = 5 * 60_000;

export async function fetchLiveClip(url: string): Promise<LiveClip> {
  const platform = detectPlatform(url);
  if (!platform) throw new Error("Paste a YouTube Short, TikTok, Instagram Reel or X post link.");
  const key = (() => {
    try {
      const u = new URL(url.trim());
      const v = u.searchParams.get("v");
      return `${u.hostname.replace(/^www\.|^m\./, "").toLowerCase()}${u.pathname.replace(/\/$/, "")}${v ? `?v=${v}` : ""}`;
    } catch {
      return url.trim();
    }
  })();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return { ...hit.clip, dataPayment: null };

  let clip: LiveClip;
  if (platform === "youtube") {
    const v = await fetchLiveYouTubeVideo(url);
    clip = { ...v, platform, ownerBio: "", dataPayment: null };
  } else if (platform === "tiktok") {
    clip = await readTikTok(url);
  } else if (platform === "x") {
    clip = await readX(url);
  } else {
    clip = await readInstagram(url);
  }
  cache.set(key, { at: Date.now(), clip });
  return clip;
}

type Paid<T> = { capability?: string; transaction?: string; payment?: { usd?: string }; output: T };

async function readTikTok(url: string): Promise<LiveClip> {
  const { data } = await paidGatewayCall<Paid<Array<Record<string, any>>>>(`${GW}/tiktok/tools/apify-apidojo-tiktok-scraper`, {
    body: { startUrls: [url.trim()] },
    maxResults: 1,
  });
  const it = data.output?.[0];
  if (!it?.id) throw new Error("We could not find that TikTok. Check that the link is right and the video is public.");
  const ch = (it.channel ?? {}) as Record<string, any>;
  return {
    platform: "tiktok",
    videoId: `tt:${it.id}`,
    url: String(it.postPage ?? url),
    title: String(it.title ?? ""),
    description: String(it.title ?? ""),
    channelId: `tt:${ch.id ?? ch.username ?? ""}`,
    channelTitle: String(ch.username ? `@${ch.username}` : ch.name ?? ""),
    publishedAt: String(it.uploadedAtFormatted ?? new Date((Number(it.uploadedAt) || 0) * 1000).toISOString()),
    thumbnailUrl: String(it.video?.cover ?? ch.avatar ?? ""),
    viewCount: Number(it.views) || 0,
    likeCount: Number(it.likes) || 0,
    commentCount: Number(it.comments) || 0,
    durationSeconds: Number(it.video?.duration) || null,
    ownerBio: String(ch.bio ?? ""),
    dataPayment: { usd: data.payment?.usd ?? "0.0036", txHash: data.transaction ?? null },
  };
}

async function readInstagram(url: string): Promise<LiveClip> {
  const clean = url.trim().split("?")[0];
  const { data } = await paidGatewayCall<Paid<Record<string, any>>>(
    `${GW}/instagram/tools/tikhub-api-v1-instagram-v1-fetch-post-by-url`,
    { queryParams: { post_url: clean } }
  );
  const p = findMedia(data.output);
  if (!p?.shortcode) throw new Error("We could not find that Reel. Check that the link is right and the account is public.");
  const caption = String(p.edge_media_to_caption?.edges?.[0]?.node?.text ?? "");
  const owner = (p.owner ?? {}) as Record<string, any>;
  return {
    platform: "instagram",
    videoId: `ig:${p.shortcode}`,
    url: `https://www.instagram.com/reel/${p.shortcode}/`,
    title: caption.slice(0, 100),
    description: caption,
    channelId: `ig:${owner.id ?? owner.username ?? ""}`,
    channelTitle: owner.username ? `@${owner.username}` : "",
    publishedAt: new Date((Number(p.taken_at_timestamp) || 0) * 1000).toISOString(),
    thumbnailUrl: String(p.display_url ?? p.thumbnail_src ?? ""),
    viewCount: Number(p.video_view_count ?? p.video_play_count) || 0,
    likeCount: Number(p.edge_media_preview_like?.count) || 0,
    commentCount: Number(p.edge_media_to_parent_comment?.count ?? p.edge_media_to_comment?.count) || 0,
    durationSeconds: p.is_video === false ? null : Number(p.video_duration) || null,
    ownerBio: String(owner.biography ?? ""),
    dataPayment: { usd: data.payment?.usd ?? "0.005", txHash: data.transaction ?? null },
  };
}

async function readX(url: string): Promise<LiveClip> {
  const id = /\/status(?:es)?\/(\d{5,25})/.exec(url.trim())?.[1];
  if (!id) throw new Error("Paste the link to the X post itself, the one that ends in /status/ and a number.");
  const { data } = await paidGatewayCall<Paid<Record<string, any>>>(
    `${GW}/x/tools/tikhub-api-v1-twitter-web-fetch-tweet-detail`,
    { queryParams: { tweet_id: id } }
  );
  const t = data.output ?? {};
  if (!t.text && !t.display_text) throw new Error("We could not find that X post. Check that the link is right and the account is public.");
  const durationMs = findNumber(t, "duration_millis");
  if (!durationMs) throw new Error("That X post has no video. Paste the post that has your clip in it.");
  const author = (t.author ?? {}) as Record<string, any>;
  const text = decodeEntities(String(t.display_text ?? t.text ?? ""));
  const created = Date.parse(String(t.created_at ?? ""));
  return {
    platform: "x",
    videoId: `x:${id}`,
    url: `https://x.com/${author.screen_name ?? "i"}/status/${id}`,
    title: text.slice(0, 100),
    description: text,
    channelId: `x:${author.rest_id ?? author.screen_name ?? ""}`,
    channelTitle: author.screen_name ? `@${author.screen_name}` : String(author.name ?? ""),
    publishedAt: Number.isFinite(created) ? new Date(created).toISOString() : new Date(0).toISOString(),
    thumbnailUrl: String(findString(t, "media_url_https") ?? author.image ?? ""),
    viewCount: Number(t.views) || 0,
    likeCount: Number(t.likes) || 0,
    commentCount: Number(t.replies) || 0,
    durationSeconds: Math.round(durationMs / 1000),
    ownerBio: "",
    dataPayment: { usd: data.payment?.usd ?? "0.005", txHash: data.transaction ?? null },
  };
}

function decodeEntities(s: string): string {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}

function findNumber(o: unknown, key: string, depth = 0): number | null {
  if (!o || typeof o !== "object" || depth > 8) return null;
  for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
    if (k === key && Number(v) > 0) return Number(v);
    const found = findNumber(v, key, depth + 1);
    if (found) return found;
  }
  return null;
}

function findString(o: unknown, key: string, depth = 0): string | null {
  if (!o || typeof o !== "object" || depth > 8) return null;
  for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
    if (k === key && typeof v === "string" && v) return v;
    const found = findString(v, key, depth + 1);
    if (found) return found;
  }
  return null;
}

/** The post object sits at different depths depending on the provider response. */
function findMedia(o: unknown, depth = 0): Record<string, any> | null {
  if (!o || typeof o !== "object" || depth > 5) return null;
  const rec = o as Record<string, any>;
  if (typeof rec.shortcode === "string" && ("video_view_count" in rec || "edge_media_preview_like" in rec)) return rec;
  for (const v of Object.values(rec)) {
    const found = Array.isArray(v) ? findMedia(v[0], depth + 1) : findMedia(v, depth + 1);
    if (found) return found;
  }
  return null;
}
