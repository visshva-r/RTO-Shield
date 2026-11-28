import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(dir, "..");
const envPath = path.join(root, ".env.local");

if (!fs.existsSync(envPath)) {
  console.log("NO_ENV_FILE");
  process.exit(1);
}

const env = fs.readFileSync(envPath, "utf8");
const key = (env.match(/^GEMINI_API_KEY=(.*)$/m) || [])[1]?.trim();
const model = process.argv[2] || "gemini-2.5-flash";

if (!key) {
  console.log("KEY_MISSING");
  process.exit(1);
}

console.log("KEY_PREFIX", key.slice(0, 6) + "...");
console.log("KEY_LENGTH", key.length);

const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: 'Return JSON: {"ok":true}' }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0 },
    }),
  },
);

const body = await res.text();
console.log("HTTP", res.status);
console.log("BODY_SNIPPET", body.slice(0, 400));