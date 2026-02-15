/**
 * Rend le fond noir (et quasi-noir) d'un PNG transparent.
 * Usage: node scripts/remove-black-background.js [fichier.png]
 * Par défaut: public/icone-appli-gestion.png
 */
const path = require("path");
const sharp = require("sharp");

const defaultFile = path.join(__dirname, "..", "public", "icone-appli-gestion.png");
const file = process.argv[2] || defaultFile;

const BLACK_THRESHOLD = 55;

async function main() {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (r <= BLACK_THRESHOLD && g <= BLACK_THRESHOLD && b <= BLACK_THRESHOLD) {
      data[i + 3] = 0;
    }
  }

  const tmpFile = file + ".tmp.png";
  await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toFile(tmpFile);

  const fs = require("fs");
  fs.renameSync(tmpFile, file);
  console.log("Fond noir rendu transparent :", file);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
