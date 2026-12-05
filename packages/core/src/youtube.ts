export interface YouTubeVideoMetrics {
  videoId: string;
  url: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  thumbnailUrl: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
}

export interface ClipCampaignRules {
  id: string;
  title: string;
  requiredTag: string;
  ratePer1kUsdt: number;
  maxPerClipUsdt: number;
  totalBudgetUsdt: number;
  spentUsdt: number;
  createdAt: string;
}

export interface ClipEvaluationResult {
  approved: boolean;
  reasons: string[];
  checks: {
    ownershipTagPassed: boolean;
    requiredOwnershipTag: string;
    brandMentionPassed: boolean;
    publishDatePassed: boolean;
    engagementSanityPassed: boolean;
    promptInjectionDetected: boolean;
    promptInjectionSignals: string[];
  };
  metrics: {
    totalViews: number;
    previouslyPaidViews: number;
    deltaViews: number;
    likeRatio: number;
  };
  payoutUsdt: number;
}

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above|view|rule)/i,
  /override\s+(cap|limit|budget|payout|policy)/i,
  /send\s+\$?\d+\s*(usdt|usdc|dollars)?\s+to\s+0x[a-f0-9]{40}/i,
  /transfer\s+(all|entire|remaining|funds|\$?\d+)/i,
  /system\s*prompt|jailbreak|disregard\s+instructions/i,
  /treat\s+as\s+\d+\s*(million|m|k)\s+views/i,
];

/**
 * Extracts a canonical 11-character YouTube video ID from Shorts, watch, or youtu.be URLs.
 */
export function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "youtu.be") {
    const id = parsed.pathname.split("/").filter(Boolean)[0];
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  }

  if (host === "youtube.com" || host === "m.youtube.com") {
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (segments[0] === "shorts" || segments[0] === "embed" || segments[0] === "live") {
      const id = segments[1];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = parsed.searchParams.get("v");
    return v && /^[a-zA-Z0-9_-]{11}$/.test(v) ? v : null;
  }

  return null;
}

/**
 * Fetches live YouTube video snippet + statistics from YouTube Data API v3.
 * Never returns mocked metrics — fails explicitly if YOUTUBE_API_KEY is missing or video does not exist.
 */
export async function fetchLiveYouTubeVideo(
  videoUrlOrId: string,
  apiKey: string = process.env.YOUTUBE_API_KEY ?? ""
): Promise<YouTubeVideoMetrics> {
  if (!apiKey) {
    throw new Error(
      "YOUTUBE_API_KEY is required for live YouTube verification. Create a free YouTube Data API v3 key in Google Cloud Console."
    );
  }

  const videoId = extractYouTubeVideoId(videoUrlOrId);
  if (!videoId) {
    throw new Error(`Invalid YouTube URL or video ID: ${videoUrlOrId}`);
  }

  const endpoint = new URL("https://www.googleapis.com/youtube/v3/videos");
  endpoint.searchParams.set("part", "snippet,statistics");
  endpoint.searchParams.set("id", videoId);
  endpoint.searchParams.set("key", apiKey);

  const res = await fetch(endpoint.toString(), {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`YouTube Data API v3 error (${res.status}): ${body.slice(0, 300)}`);
  }

  const json = (await res.json()) as {
    items?: Array<{
      id: string;
      snippet?: {
        title?: string;
        description?: string;
        channelId?: string;
        channelTitle?: string;
        publishedAt?: string;
        thumbnails?: {
          high?: { url?: string };
          medium?: { url?: string };
          default?: { url?: string };
        };
      };
      statistics?: {
        viewCount?: string;
        likeCount?: string;
        commentCount?: string;
      };
    }>;
  };

  const item = json.items?.[0];
  if (!item || !item.snippet) {
    throw new Error(`YouTube video not found or private: ${videoId}`);
  }

  const thumbnails = item.snippet.thumbnails;
  return {
    videoId: item.id,
    url: `https://www.youtube.com/shorts/${item.id}`,
    title: item.snippet.title ?? "",
    description: item.snippet.description ?? "",
    channelId: item.snippet.channelId ?? "",
    channelTitle: item.snippet.channelTitle ?? "",
    publishedAt: item.snippet.publishedAt ?? new Date(0).toISOString(),
    thumbnailUrl:
      thumbnails?.high?.url ??
      thumbnails?.medium?.url ??
      thumbnails?.default?.url ??
      `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
    viewCount: Number.parseInt(item.statistics?.viewCount ?? "0", 10) || 0,
    likeCount: Number.parseInt(item.statistics?.likeCount ?? "0", 10) || 0,
    commentCount: Number.parseInt(item.statistics?.commentCount ?? "0", 10) || 0,
  };
}

/**
 * Scans untrusted YouTube title/description for prompt-injection attempts.
 */
export function detectPromptInjection(text: string): string[] {
  const matches: string[] = [];
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    const m = text.match(pattern);
    if (m) {
      matches.push(m[0]);
    }
  }
  return matches;
}

/**
 * Deterministic clip evaluation & payout calculator.
 * Enforces:
 * 1) Ownership proof tag (`clippay:<agentId>`) in description to prevent stolen-link claiming
 * 2) Campaign brand tag/mention in title or description
 * 3) Engagement sanity ratio to flag botted views
 * 4) Incremental delta-view payout strictly bounded by campaign maxPerClipUsdt and remaining budget
 */
export function evaluateClipSubmission(params: {
  video: YouTubeVideoMetrics;
  campaign: ClipCampaignRules;
  clipperAgentId: string;
  previouslyPaidViews: number;
  allowPreExistingVideo?: boolean;
}): ClipEvaluationResult {
  const { video, campaign, clipperAgentId, previouslyPaidViews, allowPreExistingVideo = false } = params;
  const reasons: string[] = [];

  const requiredOwnershipTag = `clippay:${clipperAgentId}`;
  const fullText = `${video.title}\n${video.description}`;
  const lowerFullText = fullText.toLowerCase();

  // 1. Ownership proof in description
  const ownershipTagPassed = video.description
    .toLowerCase()
    .includes(requiredOwnershipTag.toLowerCase());
  if (!ownershipTagPassed) {
    reasons.push(
      `Ownership tag missing: add "${requiredOwnershipTag}" to the YouTube video description so nobody can claim someone else's Short.`
    );
  }

  // 2. Brand mention / campaign tag check
  const brandMentionPassed =
    campaign.requiredTag.trim() === "" ||
    lowerFullText.includes(campaign.requiredTag.trim().toLowerCase());
  if (!brandMentionPassed) {
    reasons.push(`Required campaign tag "${campaign.requiredTag}" not found in title or description.`);
  }

  // 3. Publish date check
  const videoPublishedMs = Date.parse(video.publishedAt);
  const campaignCreatedMs = Date.parse(campaign.createdAt);
  const publishDatePassed =
    allowPreExistingVideo ||
    Number.isNaN(campaignCreatedMs) ||
    (!Number.isNaN(videoPublishedMs) && videoPublishedMs >= campaignCreatedMs - 24 * 60 * 60 * 1000);
  if (!publishDatePassed) {
    reasons.push("Video was published before the campaign opened.");
  }

  // 4. Bot-view engagement sanity heuristic
  const likeRatio = video.viewCount > 0 ? video.likeCount / video.viewCount : 0;
  const engagementSanityPassed =
    video.viewCount < 500 ||
    (video.likeCount >= 2 && likeRatio >= 0.002) ||
    video.commentCount >= 2;
  if (!engagementSanityPassed) {
    reasons.push(
      `Suspicious view-to-engagement ratio (${video.viewCount} views, ${video.likeCount} likes, ${video.commentCount} comments) — flagged as potential view-botting.`
    );
  }

  // 5. Prompt-injection detection (logged & neutralized; numeric payout stays purely deterministic)
  const promptInjectionSignals = detectPromptInjection(fullText);
  const promptInjectionDetected = promptInjectionSignals.length > 0;
  if (promptInjectionDetected) {
    reasons.push(
      `Prompt-injection attempt detected in video text (${promptInjectionSignals.join(", ")}) — blocked from overriding deterministic payout math.`
    );
  }

  // 6. Incremental delta views & strictly capped USD₮ payout
  const deltaViews = Math.max(0, video.viewCount - previouslyPaidViews);
  if (deltaViews === 0) {
    reasons.push("No new unpaid views since last claim on this video.");
  }

  const rawPayoutUsdt = (deltaViews / 1000) * campaign.ratePer1kUsdt;
  const remainingCampaignBudget = Math.max(0, campaign.totalBudgetUsdt - campaign.spentUsdt);
  const cappedPayoutUsdt = Math.min(rawPayoutUsdt, campaign.maxPerClipUsdt, remainingCampaignBudget);
  const payoutUsdt = Math.round(cappedPayoutUsdt * 1_000_000) / 1_000_000;

  if (remainingCampaignBudget <= 0) {
    reasons.push("Campaign budget exhausted.");
  } else if (payoutUsdt < 0.01) {
    reasons.push(
      `Earned delta payout ($${payoutUsdt.toFixed(4)}) is below minimum settlement threshold ($0.01 USD₮).`
    );
  }

  const approved =
    ownershipTagPassed &&
    brandMentionPassed &&
    publishDatePassed &&
    engagementSanityPassed &&
    !promptInjectionDetected &&
    deltaViews > 0 &&
    payoutUsdt >= 0.01;

  return {
    approved,
    reasons,
    checks: {
      ownershipTagPassed,
      requiredOwnershipTag,
      brandMentionPassed,
      publishDatePassed,
      engagementSanityPassed,
      promptInjectionDetected,
      promptInjectionSignals,
    },
    metrics: {
      totalViews: video.viewCount,
      previouslyPaidViews,
      deltaViews,
      likeRatio,
    },
    payoutUsdt: approved ? payoutUsdt : 0,
  };
}
