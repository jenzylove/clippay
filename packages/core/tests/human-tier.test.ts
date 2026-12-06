import { describe, expect, it } from "vitest";
import {
  ClipPayDatabase,
  evaluateClipSubmission,
  ownershipCodeForWallet,
  type ClipCampaignRules,
  type YouTubeVideoMetrics,
} from "../src/index.js";

const WALLET_A = "0x1111111111111111111111111111111111111111";
const WALLET_B = "0x2222222222222222222222222222222222222222";
const NOW = Date.parse("2026-12-06T12:00:00.000Z");

const CAMP: ClipCampaignRules = {
  id: "camp_clippay_launch",
  title: "t",
  requiredTag: "@celo",
  ratePer1kUsdt: 2,
  maxPerClipUsdt: 3,
  unverifiedMaxPerClipUsdt: 1.5,
  totalBudgetUsdt: 10,
  spentUsdt: 0,
  postBonusUsdt: 1,
  minChannelAgeDays: 30,
  minChannelSubscribers: 25,
  createdAt: "2026-12-05T23:00:00.000Z",
};
const YOUNG_CHANNEL = { channelId: "UC_young", title: "Young", publishedAt: "2026-12-01T00:00:00.000Z", subscriberCount: 4 };

function shortFor(wallet: string, overrides: Partial<YouTubeVideoMetrics> = {}): YouTubeVideoMetrics {
  return {
    videoId: "abcdefghijk",
    url: "https://www.youtube.com/shorts/abcdefghijk",
    title: "Paid in naira @celo",
    description: `${ownershipCodeForWallet(wallet)} @celo`,
    channelId: "UC_young",
    channelTitle: "Young",
    publishedAt: "2026-12-06T01:00:00.000Z",
    thumbnailUrl: "",
    viewCount: 5_000,
    likeCount: 300,
    commentCount: 20,
    durationSeconds: 40,
    ...overrides,
  };
}

describe("Self Agent ID tier", () => {
  it("lets a verified person on a brand new channel get the bonus and the full cap", () => {
    const res = evaluateClipSubmission({
      video: shortFor(WALLET_A), campaign: CAMP, clipperWallet: WALLET_A, previouslyPaidViews: 0,
      allowPreExistingVideo: true, channel: YOUNG_CHANNEL, humanVerified: true, now: NOW,
    });
    expect(res.metrics.postBonusUsdt).toBe(1);
    expect(res.payoutUsdt).toBe(3);
  });

  it("caps an unverified clipper lower and gives no bonus on a young channel", () => {
    const res = evaluateClipSubmission({
      video: shortFor(WALLET_A), campaign: CAMP, clipperWallet: WALLET_A, previouslyPaidViews: 0,
      allowPreExistingVideo: true, channel: YOUNG_CHANNEL, humanVerified: false, now: NOW,
    });
    expect(res.metrics.postBonusUsdt).toBe(0);
    expect(res.payoutUsdt).toBe(1.5);
  });

  it("gives one person's second wallet no second bonus", () => {
    const res = evaluateClipSubmission({
      video: shortFor(WALLET_B, { videoId: "zzzzzzzzzzz", viewCount: 100, likeCount: 10 }), campaign: CAMP,
      clipperWallet: WALLET_B, previouslyPaidViews: 0, allowPreExistingVideo: true, channel: YOUNG_CHANNEL,
      humanVerified: true, humanBonusAlreadyPaid: true, now: NOW,
    });
    expect(res.metrics.postBonusUsdt).toBe(0);
    expect(res.approved).toBe(false);
  });

  it("remembers the bonus by human, not by wallet", () => {
    const db = new ClipPayDatabase(undefined, { memoryOnly: true });
    db.importState(null);
    db.recordSubmission({
      id: "s1", campaignId: CAMP.id, videoId: "v1", videoUrl: "", videoTitle: "", channelTitle: "", thumbnailUrl: "",
      clipperAgentId: "c", clipperHumanNullifier: "", clipperWallet: WALLET_A, payoutCurrency: "cNGN", verifiedViews: 1,
      paidDeltaViews: 1, payoutUsdt: 1, payoutLocalFormatted: "", status: "paid", rejectionReason: null, x402FeeWaived: false,
      x402TxHash: null, textileTxHash: "0x1", erc8004TxHash: null, erc8021Verified: true, channelId: "UC_x", bonusUsdt: 1,
      humanNullifier: "42",
    });
    expect(db.hasHumanReceivedBonus(CAMP.id, "42")).toBe(true);
    expect(db.hasHumanReceivedBonus(CAMP.id, "43")).toBe(false);
  });
});

describe("Judge pass and the agent's own re-checks", () => {
  const JUDGE: ClipCampaignRules = {
    id: "camp_judge_pass", title: "Judge pass", requiredTag: "", ratePer1kUsdt: 0, maxPerClipUsdt: 1,
    totalBudgetUsdt: 10, spentUsdt: 0, postBonusUsdt: 1, createdAt: "2026-12-05T23:00:00.000Z",
  };

  it("pays a judge $1 on any public clip without the ownership code, but still refuses bought views", () => {
    const ok = evaluateClipSubmission({
      video: shortFor(WALLET_A, { description: "someone else's clip", publishedAt: "2025-01-01T00:00:00.000Z" }),
      campaign: JUDGE, clipperWallet: WALLET_A, previouslyPaidViews: 0, allowPreExistingVideo: true, judgePass: true, now: NOW,
    });
    expect(ok.approved).toBe(true);
    expect(ok.payoutUsdt).toBe(1);
    const botted = evaluateClipSubmission({
      video: shortFor(WALLET_A, { description: "x", viewCount: 900_000, likeCount: 0, commentCount: 0 }),
      campaign: JUDGE, clipperWallet: WALLET_A, previouslyPaidViews: 0, allowPreExistingVideo: true, judgePass: true, now: NOW,
    });
    expect(botted.approved).toBe(false);
  });

  it("still holds a judge's clip to the brand word the judge set", () => {
    const brand = { ...JUDGE, requiredTag: "Celo" };
    const off = evaluateClipSubmission({
      video: shortFor(WALLET_A, { title: "Cello music", description: "strings" }),
      campaign: brand, clipperWallet: WALLET_A, previouslyPaidViews: 0, allowPreExistingVideo: true, judgePass: true, now: NOW,
    });
    expect(off.approved).toBe(false);
    expect(off.checks.brandMentionPassed).toBe(false);
    const on = evaluateClipSubmission({
      video: shortFor(WALLET_A, { title: "Paid on Celo in seconds", description: "x" }),
      campaign: brand, clipperWallet: WALLET_A, previouslyPaidViews: 0, allowPreExistingVideo: true, judgePass: true, now: NOW,
    });
    expect(on.approved).toBe(true);
  });

  it("keeps a watch list of claimed clips and drops them after 14 days", () => {
    const db = new ClipPayDatabase(undefined, { memoryOnly: true });
    db.importState(null);
    db.watchClip({ campaignId: "camp_clippay_launch", videoUrl: "u1", clipperWallet: WALLET_A, payoutCurrency: "cNGN" });
    db.watchClip({ campaignId: "camp_clippay_launch", videoUrl: "u1", clipperWallet: WALLET_A, payoutCurrency: "cNGN" });
    expect(db.listWatchedClips()).toHaveLength(1);
    db.touchWatchedClip("camp_clippay_launch", "u1");
    expect(db.listWatchedClips()[0].lastCheckedAt).not.toBeNull();
    const old = db.exportState();
    old.watched![0].addedAt = "2026-01-01T00:00:00.000Z";
    db.importState(old);
    expect(db.listWatchedClips()).toHaveLength(0);
    expect(db.getCampaign("camp_judge_pass")?.totalBudgetUsdt).toBe(10);
  });
});

describe("Loopholes closed after the Dec 6 review", () => {
  const GATED: ClipCampaignRules = { ...CAMP, requireSelfVerified: true, humanDailyCapUsdt: 5 };

  it("refuses an unverified clipper on a bounty that requires Self", () => {
    const res = evaluateClipSubmission({
      video: shortFor(WALLET_A), campaign: GATED, clipperWallet: WALLET_A, previouslyPaidViews: 0,
      allowPreExistingVideo: true, channel: YOUNG_CHANNEL, humanVerified: false, now: NOW,
    });
    expect(res.approved).toBe(false);
    expect(res.checks.humanGatePassed).toBe(false);
  });

  it("shares one daily limit across all of one person's wallets", () => {
    const res = evaluateClipSubmission({
      video: shortFor(WALLET_B), campaign: GATED, clipperWallet: WALLET_B, previouslyPaidViews: 0,
      allowPreExistingVideo: true, channel: YOUNG_CHANNEL, humanVerified: true, humanBonusAlreadyPaid: true,
      humanPaidTodayUsdt: 4.5, now: NOW,
    });
    expect(res.approved).toBe(false);
    const fresh = evaluateClipSubmission({
      video: shortFor(WALLET_B), campaign: GATED, clipperWallet: WALLET_B, previouslyPaidViews: 0,
      allowPreExistingVideo: true, channel: YOUNG_CHANNEL, humanVerified: true, humanBonusAlreadyPaid: true,
      humanPaidTodayUsdt: 2, now: NOW,
    });
    expect(fresh.payoutUsdt).toBe(3);
  });

  it("matches the brand tag as a whole word only", () => {
    const res = evaluateClipSubmission({
      video: shortFor(WALLET_A, { title: "Payouts", description: `${ownershipCodeForWallet(WALLET_A)} thanks @CeloAfricaDAO` }),
      campaign: CAMP, clipperWallet: WALLET_A, previouslyPaidViews: 0, allowPreExistingVideo: true, humanVerified: true, now: NOW,
    });
    expect(res.checks.brandMentionPassed).toBe(false);
  });

  it("no longer lets two comments vouch for bought views", () => {
    const res = evaluateClipSubmission({
      video: shortFor(WALLET_A, { viewCount: 200_000, likeCount: 0, commentCount: 40 }),
      campaign: CAMP, clipperWallet: WALLET_A, previouslyPaidViews: 0, allowPreExistingVideo: true, humanVerified: true, now: NOW,
    });
    expect(res.checks.engagementSanityPassed).toBe(false);
  });

  it("gives an old established channel no bonus without Self", () => {
    const res = evaluateClipSubmission({
      video: shortFor(WALLET_A, { viewCount: 100, likeCount: 10 }), campaign: CAMP, clipperWallet: WALLET_A, previouslyPaidViews: 0,
      allowPreExistingVideo: true, channel: { ...YOUNG_CHANNEL, publishedAt: "2020-01-01T00:00:00.000Z", subscriberCount: 5000 },
      humanVerified: false, now: NOW,
    });
    expect(res.metrics.postBonusUsdt).toBe(0);
  });
});

describe("X clips", () => {
  it("recognises X and Twitter links as their own platform", async () => {
    const { detectPlatform } = await import("../src/socialVideo.js");
    expect(detectPlatform("https://x.com/someone/status/2128573503548936272")).toBe("x");
    expect(detectPlatform("https://twitter.com/someone/status/2128573503548936272")).toBe("x");
    expect(detectPlatform("https://www.youtube.com/shorts/abcdefghijk")).toBe("youtube");
  });
});
