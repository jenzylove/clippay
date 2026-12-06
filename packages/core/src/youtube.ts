import { createHash } from "node:crypto";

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
  durationSeconds: number | null;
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
  postBonusUsdt?: number;
  minChannelAgeDays?: number;
  minChannelSubscribers?: number;
  /** Per Short cap for clippers who have not verified with Self */
  unverifiedMaxPerClipUsdt?: number;
  /** Pay only clippers a Self passport scan proves are one real person */
  requireSelfVerified?: boolean;
  /** Most one person can earn per UTC day on this bounty, across all their wallets and agents */
  humanDailyCapUsdt?: number;
}

/** Textile FX v2 will not fill a sell below 1 USD₮, so smaller earnings wait until they reach this. */
export const MIN_SETTLEMENT_USDT = 1;
/** YouTube Shorts can be up to 3 minutes long. */
export const MAX_SHORT_DURATION_SECONDS = 180;

/**
 * Ownership code bound to the payout wallet. Only the channel owner can put it in the
 * video description, so a stranger cannot point someone else's Short at their own wallet.
 */
export function ownershipCodeForWallet(wallet: string): string {
  const hex = createHash("sha256").update(wallet.trim().toLowerCase()).digest("hex");
  return `clippay-${hex.slice(0, 10)}`;
}

export function parseIsoDurationSeconds(iso: string | undefined | null): number | null {
  if (!iso) return null;
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return null;
  const [, d, h, min, sec] = m;
  return Number(d ?? 0) * 86400 + Number(h ?? 0) * 3600 + Number(min ?? 0) * 60 + Number(sec ?? 0);
}

export interface ClipEvaluationResult {
  approved: boolean;
  reasons: string[];
  notes: string[];
  checks: {
    ownershipTagPassed: boolean;
    requiredOwnershipTag: string;
    isShortPassed: boolean;
    brandMentionPassed: boolean;
    publishDatePassed: boolean;
    engagementSanityPassed: boolean;
    promptInjectionDetected: boolean;
    promptInjectionSignals: string[];
    channelEstablished: boolean;
    channelBonusAlreadyPaid: boolean;
    humanVerified: boolean;
    humanGatePassed: boolean;
  };
  metrics: {
    totalViews: number;
    previouslyPaidViews: number;
    deltaViews: number;
    viewsToRecord: number;
    likeRatio: number;
    viewEarningsUsdt: number;
    postBonusUsdt: number;
    channelAgeDays: number | null;
    channelSubscribers: number | null;
    perClipCapUsdt: number;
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
  endpoint.searchParams.set("part", "snippet,statistics,contentDetails");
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
      contentDetails?: { duration?: string };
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
    durationSeconds: parseIsoDurationSeconds(item.contentDetails?.duration),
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

export interface YouTubeChannelInfo {
  channelId: string;
  title: string;
  publishedAt: string;
  subscriberCount: number | null;
}

/** Reads a channel's age and subscriber count live, so new throwaway channels cannot farm the bonus. */
export async function fetchLiveYouTubeChannel(
  channelId: string,
  apiKey: string = process.env.YOUTUBE_API_KEY ?? ""
): Promise<YouTubeChannelInfo> {
  if (!apiKey) throw new Error("YOUTUBE_API_KEY is required for live YouTube verification.");
  const endpoint = new URL("https://www.googleapis.com/youtube/v3/channels");
  endpoint.searchParams.set("part", "snippet,statistics");
  endpoint.searchParams.set("id", channelId);
  endpoint.searchParams.set("key", apiKey);
  const res = await fetch(endpoint.toString(), { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`YouTube channel lookup failed (${res.status})`);
  const json = (await res.json()) as {
    items?: Array<{
      id: string;
      snippet?: { title?: string; publishedAt?: string };
      statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean };
    }>;
  };
  const item = json.items?.[0];
  if (!item) throw new Error(`YouTube channel not found: ${channelId}`);
  return {
    channelId: item.id,
    title: item.snippet?.title ?? "",
    publishedAt: item.snippet?.publishedAt ?? new Date().toISOString(),
    subscriberCount: item.statistics?.hiddenSubscriberCount
      ? null
      : Number.parseInt(item.statistics?.subscriberCount ?? "0", 10) || 0,
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Deterministic clip evaluation and payout calculator.
 * 1) Ownership code bound to the payout wallet must be in the description
 * 2) Campaign tag in title or description
 * 3) Must be a Short (3 minutes or less)
 * 4) Engagement sanity ratio to flag botted views
 * 5) One time bonus per YouTube channel, only for established channels (age and subscribers read live)
 * 6) Views: a Short posted after the campaign opened earns all its views; an older Short earns only
 *    views gained after its first claim. Capped per Short and by remaining budget.
 *    Earnings under 1 USD₮ wait, because Textile FX cannot settle less.
 */
export function evaluateClipSubmission(params: {
  video: YouTubeVideoMetrics;
  campaign: ClipCampaignRules;
  clipperWallet: string;
  previouslyPaidViews: number;
  previouslyPaidUsdt?: number;
  allowPreExistingVideo?: boolean;
  channel?: YouTubeChannelInfo | null;
  channelBonusAlreadyPaid?: boolean;
  /** Self verified human behind the payout wallet, if any */
  humanVerified?: boolean;
  humanBonusAlreadyPaid?: boolean;
  /** TikTok and Instagram: the code may also sit in the account bio */
  ownerBio?: string;
  /** Judge pass: replaces only the "you own this clip" check; one fixed payout per pass */
  judgePass?: boolean;
  /** What this person (by Self nullifier) was already paid today on this bounty, over all wallets */
  humanPaidTodayUsdt?: number;
  now?: number;
}): ClipEvaluationResult {
  const {
    video,
    campaign,
    clipperWallet,
    previouslyPaidViews,
    previouslyPaidUsdt = 0,
    allowPreExistingVideo = false,
    channel = null,
    channelBonusAlreadyPaid = false,
    humanVerified = false,
    humanBonusAlreadyPaid = false,
    ownerBio = "",
    judgePass = false,
    humanPaidTodayUsdt = 0,
    now = Date.now(),
  } = params;
  const reasons: string[] = [];
  const notes: string[] = [];

  const requiredOwnershipTag = ownershipCodeForWallet(clipperWallet);
  const fullText = `${video.title}\n${video.description}`;
  const lowerFullText = fullText.toLowerCase();

  const ownershipTagPassed =
    judgePass ||
    video.description.toLowerCase().includes(requiredOwnershipTag) ||
    ownerBio.toLowerCase().includes(requiredOwnershipTag);
  if (!ownershipTagPassed) {
    reasons.push(
      `Add your code "${requiredOwnershipTag}" to the video description. It proves the Short is yours and that this wallet should be paid.`
    );
  }

  // Whole word: "@celo" must not match "@CeloAfricaDAO"
  const brandWord = campaign.requiredTag.trim().toLowerCase();
  const brandMentionPassed =
    brandWord === "" ||
    new RegExp(`(^|[^a-z0-9_])${brandWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9_])`).test(lowerFullText);
  if (!brandMentionPassed) {
    reasons.push(`Add the campaign tag "${campaign.requiredTag}" to the title or description.`);
  }

  const isShortPassed =
    video.durationSeconds !== null &&
    video.durationSeconds > 0 &&
    video.durationSeconds <= MAX_SHORT_DURATION_SECONDS;
  if (!isShortPassed) {
    reasons.push("This video is longer than 3 minutes. Bounties pay for short clips only.");
  }

  const videoPublishedMs = Date.parse(video.publishedAt);
  const campaignCreatedMs = Date.parse(campaign.createdAt);
  const postedAfterCampaign =
    Number.isNaN(campaignCreatedMs) ||
    (!Number.isNaN(videoPublishedMs) && videoPublishedMs >= campaignCreatedMs);
  const publishDatePassed = allowPreExistingVideo || postedAfterCampaign;
  if (!publishDatePassed) {
    reasons.push("This Short was posted before the campaign opened. Post a new one.");
  }

  const likeRatio = video.viewCount > 0 ? video.likeCount / video.viewCount : 0;
  // Real views come with likes. Comments alone are easy to fake, so they no longer count.
  const engagementSanityPassed = video.viewCount < 500 || (video.likeCount >= 2 && likeRatio >= 0.002);
  if (!engagementSanityPassed) {
    reasons.push(
      `The views look bought: ${video.viewCount} views but only ${video.likeCount} likes and ${video.commentCount} comments.`
    );
  }

  const promptInjectionSignals = detectPromptInjection(fullText);
  const promptInjectionDetected = promptInjectionSignals.length > 0;
  if (promptInjectionDetected) {
    reasons.push("The description tries to give the payout agent instructions, so this clip is not paid.");
  }

  // Self gate: on bounties that require it, only a verified person is paid
  const humanGatePassed = judgePass || !campaign.requireSelfVerified || humanVerified;
  if (!humanGatePassed) {
    reasons.push(
      "This bounty pays only people verified with Self. Verify once with a passport scan, then claim again. It stops one person farming the budget with many wallets."
    );
  }

  // Channel standing for the one time bonus
  const minAgeDays = campaign.minChannelAgeDays ?? 0;
  const minSubs = campaign.minChannelSubscribers ?? 0;
  const channelAgeDays = channel ? Math.floor((now - Date.parse(channel.publishedAt)) / DAY_MS) : null;
  const channelEstablished =
    channel !== null &&
    channelAgeDays !== null &&
    channelAgeDays >= minAgeDays &&
    (channel.subscriberCount ?? 0) >= minSubs;
  const offersBonus = (campaign.postBonusUsdt ?? 0) > 0;
  let postBonusUsdt = 0;
  if (judgePass && offersBonus && previouslyPaidUsdt === 0) {
    postBonusUsdt = campaign.postBonusUsdt ?? 0;
  } else if (offersBonus && previouslyPaidUsdt === 0) {
    if (channelBonusAlreadyPaid) {
      notes.push("This channel already got its one time bonus.");
    } else if (humanVerified) {
      if (humanBonusAlreadyPaid) {
        notes.push("You already got your one time bonus. It is once per person, across all your wallets and channels.");
      } else {
        postBonusUsdt = campaign.postBonusUsdt ?? 0;
      }
    } else {
      // The bonus is once per person, so only a Self verified person can get it
      notes.push(`Verify with Self to get the $${campaign.postBonusUsdt} bonus. It is once per person.`);
    }
  }

  // Views: older Shorts only earn views gained after their first claim
  const isFirstClaim = previouslyPaidViews === 0 && previouslyPaidUsdt === 0;
  const baselineOnly = isFirstClaim && !postedAfterCampaign;
  const deltaViews = baselineOnly ? 0 : Math.max(0, video.viewCount - previouslyPaidViews);
  const viewsToRecord = baselineOnly ? video.viewCount : deltaViews;
  if (baselineOnly) {
    notes.push(
      `This Short was posted before the campaign, so its ${video.viewCount.toLocaleString()} existing views are not paid. New views from now on are.`
    );
  }
  const viewEarningsUsdt = (deltaViews / 1000) * campaign.ratePer1kUsdt;

  const perClipCap = humanVerified
    ? campaign.maxPerClipUsdt
    : Math.min(campaign.maxPerClipUsdt, campaign.unverifiedMaxPerClipUsdt ?? campaign.maxPerClipUsdt);
  const clipRoomLeft = Math.max(0, perClipCap - previouslyPaidUsdt);
  const remainingCampaignBudget = Math.max(0, campaign.totalBudgetUsdt - campaign.spentUsdt);
  // One limit per person per day, shared by every wallet and agent that person uses
  const humanRoomToday =
    !judgePass && humanVerified && campaign.humanDailyCapUsdt
      ? Math.max(0, campaign.humanDailyCapUsdt - humanPaidTodayUsdt)
      : Number.POSITIVE_INFINITY;
  const cappedPayoutUsdt = Math.min(
    viewEarningsUsdt + postBonusUsdt,
    clipRoomLeft,
    remainingCampaignBudget,
    humanRoomToday
  );
  const payoutUsdt = Math.floor(cappedPayoutUsdt * 1_000_000) / 1_000_000;

  if (remainingCampaignBudget < MIN_SETTLEMENT_USDT) {
    reasons.push("This campaign has run out of budget.");
  } else if (humanRoomToday < MIN_SETTLEMENT_USDT) {
    reasons.push(
      `You reached today's limit of $${campaign.humanDailyCapUsdt} for one person on this bounty, across all your wallets. Claim again tomorrow.`
    );
  } else if (clipRoomLeft <= 0) {
    reasons.push(
      humanVerified
        ? `This Short already earned the most a clip can earn ($${perClipCap}).`
        : `This Short reached the $${perClipCap} limit for unverified clippers. Verify with Self to earn up to $${campaign.maxPerClipUsdt} a Short.`
    );
  } else if (payoutUsdt < MIN_SETTLEMENT_USDT) {
    reasons.push(
      `This Short has earned $${payoutUsdt.toFixed(2)} so far. Payouts go out once it has earned $${MIN_SETTLEMENT_USDT}. Come back when it has more views.`
    );
  }

  const approved =
    ownershipTagPassed &&
    brandMentionPassed &&
    isShortPassed &&
    publishDatePassed &&
    engagementSanityPassed &&
    !promptInjectionDetected &&
    humanGatePassed &&
    payoutUsdt >= MIN_SETTLEMENT_USDT;

  return {
    approved,
    reasons: approved ? [] : [...reasons, ...notes],
    notes,
    checks: {
      ownershipTagPassed,
      requiredOwnershipTag,
      isShortPassed,
      brandMentionPassed,
      publishDatePassed,
      engagementSanityPassed,
      promptInjectionDetected,
      promptInjectionSignals,
      channelEstablished,
      channelBonusAlreadyPaid,
      humanVerified,
      humanGatePassed,
    },
    metrics: {
      totalViews: video.viewCount,
      previouslyPaidViews,
      deltaViews,
      viewsToRecord,
      likeRatio,
      viewEarningsUsdt: Math.round(viewEarningsUsdt * 1_000_000) / 1_000_000,
      postBonusUsdt,
      channelAgeDays,
      channelSubscribers: channel?.subscriberCount ?? null,
      perClipCapUsdt: perClipCap,
    },
    payoutUsdt: approved ? payoutUsdt : 0,
  };
}
