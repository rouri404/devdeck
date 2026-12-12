// Pilcrow Rounded is licensed under the ITF Free Font License, which does not allow redistributing the files, so
// they are not in the repository: each copy of the project downloads the official package from Fontshare
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

const URL_ = "https://api.fontshare.com/v2/fonts/download/pilcrow-rounded";
const root = new URL("..", import.meta.url);
const weights = { 400: "Regular", 500: "Medium", 700: "Bold" };

const files = Object.entries(weights).map(([w, name]) => [`public/assets/fonts/pilcrow-rounded-${w}.woff2`, `${name}.woff2`]);
for (const w of [400, 500]) files.push([`src/lib/card-image/fonts/pilcrow-${w}.ttf`, `${weights[w]}.ttf`]);

// Minimal zip reader: finds an entry through the central directory and inflates it
function unzip(zip, suffix) {
  const end = zip.lastIndexOf(Buffer.from("PK\x05\x06"));
  let at = zip.readUInt32LE(end + 16);
  for (let i = 0; i < zip.readUInt16LE(end + 10); i++) {
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const local = zip.readUInt32LE(at + 42);
    const name = zip.toString("utf8", at + 46, at + 46 + nameLength);
    if (name.endsWith(suffix)) {
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const data = zip.subarray(start, start + size);
      return method === 8 ? inflateRawSync(data) : data;
    }
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  throw new Error(`${suffix} is not in the Fontshare package`);
}

const missing = files.filter(([path]) => !existsSync(new URL(path, root)));
if (missing.length) {
  const res = await fetch(URL_);
  if (!res.ok) throw new Error(`Could not download Pilcrow Rounded from Fontshare (${res.status})`);
  const zip = Buffer.from(await res.arrayBuffer());
  for (const [path, entry] of missing) {
    const target = fileURLToPath(new URL(path, root));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, unzip(zip, `/WEB/fonts/PilcrowRounded-${entry}`));
  }
  console.log(`Pilcrow Rounded: ${missing.length} files downloaded from Fontshare`);
}
