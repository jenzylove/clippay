import "dotenv/config";
import fs from "node:fs";
import { paidGatewayCall } from "../src/paidData.js";

/** Spike: read a TikTok video and an Instagram reel's live stats by link. About half a cent per call. */
const GW = "https://gateway.usebuy.ai/v1/social";

async function save(name: string, path: string, body: unknown, dir: string) {
  try {
    const { data, paidAtomic } = await paidGatewayCall(`${GW}${path}`, body);
    const text = JSON.stringify(data);
    fs.writeFileSync(`${dir}/${name}.json`, text);
    console.log(name, "ok, paid", paidAtomic, "bytes", text.length);
    return text;
  } catch (e) {
    console.log(name, "FAILED", e instanceof Error ? e.message : e);
    return "";
  }
}

async function main() {
  const dir = process.argv[2];
  const tt = await save("tiktok-latest", "/tiktok/tools/apify-apidojo-tiktok-scraper", { body: { startUrls: ["https://www.tiktok.com/@khaby.lame"] }, maxResults: 1 }, dir);
  const url = tt.match(/"(?:webVideoUrl|url|postPage)"\s*:\s*"(https:\/\/www\.tiktok\.com\/@[^"]+\/video\/\d+)/)?.[1];
  console.log("tiktok video url:", url);
  if (url) await save("tiktok-by-url", "/tiktok/tools/apify-apidojo-tiktok-scraper", { body: { startUrls: [url] }, maxResults: 1 }, dir);

  const info = await save("ig-user", "/instagram/tools/tikhub-api-v1-instagram-v1-fetch-user-info-by-username", { queryParams: { username: "instagram" } }, dir);
  const userId = info.match(/"(?:pk|id|user_id)"\s*:\s*"?(\d{5,20})/)?.[1];
  console.log("ig user id:", userId);
  if (userId) {
    const reels = await save("ig-reels", "/instagram/tools/tikhub-api-v1-instagram-v1-fetch-user-reels", { queryParams: { user_id: userId, count: 1 } }, dir);
    const code = reels.match(/"code"\s*:\s*"([A-Za-z0-9_-]{8,14})"/)?.[1];
    console.log("ig reel code:", code);
    if (code) await save("ig-post", "/instagram/tools/tikhub-api-v1-instagram-v1-fetch-post-by-url", { queryParams: { post_url: `https://www.instagram.com/reel/${code}/` } }, dir);
  }
}
main();
