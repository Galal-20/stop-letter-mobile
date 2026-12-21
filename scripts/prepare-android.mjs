/**
 * Builds the folder the Android shell ships.
 *
 * Capacitor copies everything in `webDir` into the APK, so `www/` holds exactly
 * the two files the page needs: index.html (markup, styles, inline artwork) and
 * the bundled app. Run after `npm run bundle`, never edited by hand.
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const out = join(root, "www");
const files = ["index.html", "app.bundle.js"];

for (const file of files) {
  const path = join(root, file);
  if (!existsSync(path)) {
    console.error(`prepare-android: ${file} is missing. Run "npm run bundle" first.`);
    process.exit(1);
  }
}

const html = readFileSync(join(root, "index.html"), "utf8");
if (!html.includes("./app.bundle.js")) {
  console.error("prepare-android: index.html no longer loads ./app.bundle.js");
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const file of files) {
  copyFileSync(join(root, file), join(out, file));
  const kb = Math.round(statSync(join(out, file)).size / 1024);
  console.log(`prepare-android: www/${file} (${kb} KB)`);
}
