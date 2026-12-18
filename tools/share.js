// Optional artwork export. The site serves the two committed PNGs directly.
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const chrome = process.env.CHROME || Bun.which("google-chrome") || Bun.which("chromium")
  || Bun.which("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
if (!chrome) throw new Error("Set CHROME to the path of a Chrome or Chromium executable.");

const temp = mkdtempSync(join(tmpdir(), "opcodes-share-"));
try {
  for (const [file, height] of [["share.png", 630], ["share-square.png", 1200]]) {
    const output = join(temp, file);
    const result = Bun.spawnSync([
      chrome, "--headless", "--no-first-run", "--disable-background-networking",
      `--user-data-dir=${temp}/profile`, "--hide-scrollbars", "--force-device-scale-factor=1",
      `--window-size=1200,${height}`, "--virtual-time-budget=1200", `--screenshot=${output}`,
      new URL("./share.html", import.meta.url).href
    ]);
    if (!result.success) throw new Error(result.stderr.toString());
    copyFileSync(output, join(import.meta.dir, "../assets", file));
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
