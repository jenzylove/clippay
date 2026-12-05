import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

if (process.env.VERCEL !== "1") {
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../../.env"),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (found) {
    dotenv.config({ path: found });
  } else {
    dotenv.config();
  }
}
