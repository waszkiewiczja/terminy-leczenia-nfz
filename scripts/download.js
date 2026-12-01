import fs from "fs";
import path from "path";
import https from "https";
import http from "http";
import { pathToFileURL } from "node:url";

const DOWNLOAD_PAGE = "https://terminyleczenia.nfz.gov.pl/Download";
const DANE_DIR = "dane";

function get(url, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (redirectCount > 10) {
      reject(new Error("Too many redirects"));
      return;
    }

    const mod = url.startsWith("https") ? https : http;
    let request;
    try {
      request = mod.get(
        url,
        { headers: { "User-Agent": "Mozilla/5.0" } },
        (res) => {
          if (
            res.statusCode >= 300 &&
            res.statusCode < 400 &&
            res.headers.location
          ) {
            const redirectedUrl = new URL(res.headers.location, url).toString();
            return get(redirectedUrl, redirectCount + 1).then(resolve, reject);
          }
          const chunks = [];
          res.on("data", (c) => chunks.push(c));
          res.on("end", () =>
            resolve({
              status: res.statusCode,
              headers: res.headers,
              body: Buffer.concat(chunks),
            }),
          );
          res.on("error", reject);
        },
      );
    } catch (error) {
      reject(new Error(`Request failed for URL: ${url} (${error.message})`));
      return;
    }

    request.on("error", reject);
  });
}

function looksLikeXlsx(body) {
  if (!body || body.length < 4) {
    return false;
  }
  // XLSX files are ZIP containers and should start with PK signature.
  return body[0] === 0x50 && body[1] === 0x4b;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isUnchanged(body, oldSize, readPrevious) {
  return oldSize === body.length && readPrevious().equals(body);
}

async function main() {
  if (!fs.existsSync(DANE_DIR)) {
    fs.mkdirSync(DANE_DIR, { recursive: true });
  }
  console.log(`[${new Date().toISOString()}] Fetching download page...`);
  const { body: html } = await get(DOWNLOAD_PAGE);
  const page = html.toString("utf-8");

  // Find all download links: href="/DownloadFile/UUID?mime=..."
  const linkRegex =
    /href="(\/DownloadFile\/[^"]+)">[\s\S]*?<span[^>]*>(?:Plik danych dla województwa:\s*)?<\/span>([\s\S]*?)<\/a>/g;

  const links = [];
  let m;
  while ((m = linkRegex.exec(page)) !== null) {
    const href = m[1];
    // Extract voivodeship name from surrounding text
    const rawName = m[2].trim().replace(/&[^;]+;/g, (ent) => {
      const div = {
        "&#x15B;": "ś",
        "&#x105;": "ą",
        "&#x107;": "ć",
        "&#x119;": "ę",
        "&#x142;": "ł",
        "&#x144;": "ń",
        "&#xF3;": "ó",
        "&#x17A;": "ź",
        "&#x17C;": "ż",
        "&#x15A;": "Ś",
        "&#x104;": "Ą",
        "&#x106;": "Ć",
        "&#x118;": "Ę",
        "&#x141;": "Ł",
        "&#x143;": "Ń",
        "&#xD3;": "Ó",
        "&#x179;": "Ź",
        "&#x17B;": "Ż",
      };
      return div[ent] || ent;
    });
    links.push({ href, name: rawName });
  }

  if (links.length === 0) {
    // Fallback: simpler regex
    const simpleRegex = /href="(\/DownloadFile\/[^"]+\?mime=[^"]+)"/g;
    const nameRegex = /województwa:\s*<\/span>(.*?)<\/a>/g;
    let sm;
    while ((sm = simpleRegex.exec(page)) !== null) {
      links.push({ href: sm[1], name: "" });
    }
    console.log(`Found ${links.length} download links (names not parsed)`);
  }

  if (links.length === 0) {
    console.error("No download links found on page!");
    process.exit(1);
  }

  console.log(`Found ${links.length} voivodeship files`);

  // Get existing file sizes for logging and a fast preliminary comparison.
  const existing = {};
  if (fs.existsSync(DANE_DIR)) {
    for (const f of fs
      .readdirSync(DANE_DIR)
      .filter((f) => f.endsWith(".xlsx"))) {
      existing[f] = fs.statSync(path.join(DANE_DIR, f)).size;
    }
  }

  let changed = false;

  for (let i = 0; i < links.length; i++) {
    const { href, name } = links[i];
    const url = `https://terminyleczenia.nfz.gov.pl${href}`;

    // Determine filename from name or fallback to index
    const filename = name
      ? `${name.toLowerCase().replace(/\s+/g, "-")}.xlsx`
      : `woj-${i + 1}.xlsx`;

    console.log(`Downloading ${filename}...`);
    console.log(`  URL: ${url}`);
    const { status, headers, body } = await get(url);

    if (status !== 200) {
      console.error(`  Failed: HTTP ${status}`);
      if (i < links.length - 1) {
        await sleep(2000);
      }
      continue;
    }

    if (!looksLikeXlsx(body)) {
      const contentType = headers["content-type"] || "unknown";
      console.error(`  Skipped: unexpected content (${contentType})`);
      if (i < links.length - 1) {
        await sleep(2000);
      }
      continue;
    }

    const oldSize = existing[filename];
    if (
      isUnchanged(body, oldSize, () =>
        fs.readFileSync(path.join(DANE_DIR, filename)),
      )
    ) {
      console.log(`  Unchanged (${body.length} bytes)`);
      if (i < links.length - 1) {
        await sleep(2000);
      }
      continue;
    }

    fs.writeFileSync(path.join(DANE_DIR, filename), body);
    console.log(`  Saved (${body.length} bytes, was ${oldSize ?? "new"})`);
    changed = true;

    if (i < links.length - 1) {
      await sleep(2000);
    }
  }

  if (changed) {
    console.log("\nDATA_CHANGED=true");
  } else {
    console.log("\nDATA_CHANGED=false");
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
