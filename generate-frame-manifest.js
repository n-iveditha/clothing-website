const fs = require("node:fs");
const path = require("node:path");

const projectRoot = __dirname;
const folders = JSON.parse(fs.readFileSync(path.join(projectRoot, "frame-folders.json"), "utf8"));
const imageExtension = /\.(?:avif|gif|jpe?g|png|webp)$/i;

if (!Array.isArray(folders) || folders.length === 0 || folders[0] !== "frames") {
  throw new Error("frame-folders.json must be a non-empty list starting with frames.");
}

const seenFolders = new Set();
const framePaths = [];

for (const folder of folders) {
  if (typeof folder !== "string" || path.basename(folder) !== folder || seenFolders.has(folder)) {
    throw new Error(`Invalid or duplicate frame folder: ${folder}`);
  }
  seenFolders.add(folder);

  const folderPath = path.join(projectRoot, folder);
  const imageFiles = fs.readdirSync(folderPath, { withFileTypes: true })
    .filter(entry => entry.isFile() && imageExtension.test(entry.name))
    .map(entry => {
      const match = entry.name.match(/(\d+)(?=\.[^.]+$)/);
      if (!match) throw new Error(`Frame filename has no trailing number: ${folder}/${entry.name}`);
      return { name: entry.name, number: Number(match[1]) };
    })
    .sort((a, b) => a.number - b.number || a.name.localeCompare(b.name));

  if (imageFiles.length === 0) throw new Error(`No numbered images found in ${folder}/.`);
  imageFiles.forEach((image, index) => {
    if (!Number.isSafeInteger(image.number) || image.number !== index + 1) {
      throw new Error(`${folder}/ must be numbered consecutively from 1; found ${image.name}.`);
    }
    framePaths.push(`${encodeURIComponent(folder)}/${encodeURIComponent(image.name)}`);
  });
}

const manifestPath = path.join(projectRoot, "frames-manifest.json");
fs.writeFileSync(manifestPath, `${JSON.stringify(framePaths, null, 2)}\n`);
console.log(`Generated ${framePaths.length} frame paths from ${folders.length} folders.`);
