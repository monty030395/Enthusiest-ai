// One-off: rasterises public/icon.svg into the PNG icons Android's install
// check and iPhone's Add to Home Screen want. Re-run if the icon changes:
//   node scripts/make-icons.mjs
import sharp from "sharp";
import { readFile } from "node:fs/promises";

const svg = await readFile(new URL("../public/icon.svg", import.meta.url));
const out = (name) => new URL(`../public/${name}`, import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const BG = "#09090b";

await sharp(svg, { density: 384 }).resize(192, 192).png().toFile(out("icon-192.png"));
await sharp(svg, { density: 384 }).resize(512, 512).png().toFile(out("icon-512.png"));

// Maskable and Apple icons are cropped/rounded by the OS, so the wheel sits
// inside the safe zone on a full-bleed background
async function padded(size, file, scale) {
  const inner = Math.round(size * scale);
  const wheel = await sharp(svg, { density: 384 }).resize(inner, inner).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: wheel, gravity: "center" }])
    .png()
    .toFile(out(file));
}
await padded(512, "icon-maskable-512.png", 0.8);
await padded(180, "apple-touch-icon.png", 0.9);
console.log("icons written");
