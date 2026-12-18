// Draws the Android launcher icons from public/icon.svg.
import { mkdirSync, readFileSync } from "node:fs";
import sharp from "sharp";

const resources = "android/app/src/main/res";
const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const icon = readFileSync("public/icon.svg", "utf8");
const symbol = icon.replace(/<rect[^>]*\/>/, "");

const render = (svg, size) => sharp(Buffer.from(svg), { density: 300 }).resize(size, size);

async function withMargin(svg, size, share, path) {
  const inner = Math.round(size * share);
  const before = Math.floor((size - inner) / 2);
  const after = size - inner - before;
  await render(svg, inner)
    .extend({
      top: before,
      bottom: after,
      left: before,
      right: after,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toFile(path);
}

for (const [name, scale] of Object.entries(densities)) {
  const folder = `${resources}/mipmap-${name}`;
  mkdirSync(folder, { recursive: true });
  // Only the middle 66 of 108 dp of an adaptive icon is always visible.
  await withMargin(symbol, 108 * scale, 0.7, `${folder}/ic_launcher_foreground.png`);
  await render(icon, 48 * scale)
    .png()
    .toFile(`${folder}/ic_launcher.png`);
  const round = icon.replace('rx="112"', 'rx="256"');
  await render(round, 48 * scale)
    .png()
    .toFile(`${folder}/ic_launcher_round.png`);
}
mkdirSync(`${resources}/drawable-xxhdpi`, { recursive: true });
await withMargin(
  icon.replace('rx="112"', 'rx="256"'),
  288 * 3,
  0.62,
  `${resources}/drawable-xxhdpi/splash_icon.png`,
);
console.log("Icons are ready");
