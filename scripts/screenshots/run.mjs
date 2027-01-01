/**
 * @file Makes screenshots of the app from made-up content. It renders the app's own components with the
 * content in `fixtures.ts`, opens the pages in headless Chrome in light and dark, and saves each one.
 * Nothing in the images comes from a real repository.
 *
 * With no arguments it remakes the README's images in `docs/images/screenshots/` as WebP. Naming views
 * picks only those, and `--out <folder>` saves them as PNG in that folder instead, which is how a pull
 * request gets its screenshots: the images are attached to the description and never committed.
 *
 * It needs a built app, because it links the build's stylesheet and fonts, Chrome (set `CHROME_PATH`
 * when it is not in the usual place on macOS) and, for WebP and for narrow views, `cwebp` and `dwebp`:
 *
 * ```sh
 * bun run build
 * bun run screenshots                                   # the README's images
 * bun run screenshots reader list --out ../pr-shots     # two views, as PNG, outside the repository
 * ```
 */

import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const CHUNKS = path.join(".next", "static", "chunks");
const README_OUT = path.join("docs", "images", "screenshots");
const THEMES = ["light", "dark"];

/** Headless Chrome will not make a window narrower than this, in CSS pixels. */
const MIN_WINDOW = 500;

/**
 * Headless Chrome paints a little less than the window's height, which leaves the bottom of a framed
 * page blank. A narrow view gets a window this much taller, and the crop takes it off again.
 */
const UNPAINTED = 120;

/** The picture is taken at this scale, so it stays sharp on a high density screen. */
const SCALE = 2;

/**
 * One image: the page to open, how large the window is, and what to call the result.
 * @typedef {object} Shot
 * @property {string} name - The page's name, which is also the start of the file name.
 * @property {string} [file] - The rendered page to open, when it is not the one with the same name.
 * @property {boolean} [narrow] - Whether the page is narrower than the browser's smallest window. It is
 * then shown in a frame of that width and the picture is cropped to it.
 * @property {number} width - The window's width in CSS pixels.
 * @property {number} height - The window's height in CSS pixels.
 * @property {number} [wait] - How long to let scripts run before the picture, in milliseconds.
 * @property {number} [scale] - The pixels per CSS pixel, when not the usual `SCALE`.
 */

/** @type {Shot[]} */
const SHOTS = [
  { name: "dashboard", width: 1440, height: 1500 },
  { name: "dashboard-phone", file: "dashboard", width: 390, height: 1900, narrow: true },
  { name: "reader", width: 1440, height: 900 },
  { name: "reader-log", width: 1440, height: 1500 },
  { name: "wide-panel", width: 1440, height: 1000, wait: 4000 },
  { name: "log", width: 1440, height: 900 },
  { name: "diagrams", width: 1440, height: 1500 },
  { name: "palette", width: 1440, height: 900, wait: 4000 },
  { name: "compare", width: 1440, height: 760 },
  { name: "list", width: 1440, height: 960 },
  { name: "list-newest", width: 1440, height: 960 },
  { name: "list-phone", file: "list", width: 390, height: 844, narrow: true },
  { name: "history", width: 1440, height: 760 },
  { name: "changes", width: 1440, height: 960 },
  { name: "reference-details", width: 1440, height: 640 },
  { name: "new", width: 1440, height: 1700 },
  { name: "new-review", width: 1440, height: 2700 },
  { name: "editor", width: 1440, height: 1900 },
  { name: "editor-review", width: 1440, height: 2600 },
  { name: "editing", file: "editor", width: 1440, height: 1500 },
  { name: "creating", file: "new", width: 1440, height: 1100 },
  { name: "settings", width: 1440, height: 960 },
  { name: "settings-lookup-on", width: 1440, height: 960 },
  { name: "new-changes", width: 1440, height: 1440 },
  { name: "refresh-tooltip", width: 1440, height: 400, wait: 4000 },
  { name: "changelog", width: 1440, height: 1200 },
  { name: "not-found", width: 1440, height: 640 },
  { name: "home", width: 1440, height: 4332 },
  { name: "home-phone", file: "home", width: 390, height: 6387, narrow: true },
  { name: "home-menu", file: "home-menu", width: 390, height: 844, narrow: true },
  // Link previews expect this size in real pixels, and the file is committed, so it is not doubled.
  { name: "home-share", width: 1200, height: 630, scale: 1 },
  { name: "account-menu", width: 1440, height: 900 },
  { name: "phone", file: "reader", width: 390, height: 844, narrow: true },
];

/**
 * Reads the command line: the views to make, and where to save them.
 * @param {string[]} args - The arguments after the script's name.
 * @returns {{ shots: Shot[], out: string, png: boolean }} The views, the folder, and whether to save PNG.
 */
const readArguments = (args) => {
  const names = [];
  let out;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--out") {
      out = args[index + 1];
      index += 1;
      if (!out) {
        throw new Error("--out needs a folder.");
      }
    } else if (arg.startsWith("--")) {
      throw new Error(`Unknown option ${arg}.`);
    } else {
      names.push(arg);
    }
  }
  const unknown = names.filter((name) => !SHOTS.some((shot) => shot.name === name));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown view ${unknown.join(", ")}. Views: ${SHOTS.map((shot) => shot.name).join(", ")}.`,
    );
  }
  const shots = names.length === 0 ? SHOTS : SHOTS.filter((shot) => names.includes(shot.name));
  return { shots, out: out ?? README_OUT, png: out !== undefined };
};

/**
 * Runs a program and stops with its output when it fails.
 * @param {string} command - The program.
 * @param {string[]} args - Its arguments.
 * @returns {void}
 */
const run = (command, args) => {
  const result = spawnSync(command, args, { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`${command} failed:\n${result.stdout}\n${result.stderr}`);
  }
};

/**
 * Finds Chrome.
 * @returns {string} The path to the program.
 */
const chrome = () => {
  const found = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((candidate) => candidate && existsSync(candidate));
  if (!found) {
    throw new Error("Chrome was not found. Set CHROME_PATH to the browser's program.");
  }
  return found;
};

/**
 * Waits for a file to exist, since the browser can return before it has finished writing.
 * @param {string} file - The file.
 * @returns {Promise<void>} Resolves when the file is there.
 */
const appears = async (file) => {
  for (let tries = 0; tries < 50 && !existsSync(file); tries += 1) {
    await sleep(200);
  }
  if (!existsSync(file)) {
    throw new Error(`${file} was not written.`);
  }
};

const { shots, out: OUT, png: asPng } = readArguments(process.argv.slice(2));

if (!existsSync(CHUNKS)) {
  throw new Error("Build the app first with `bun run build`.");
}
mkdirSync(OUT, { recursive: true });

run("bunx", ["vitest", "run", "-c", "vitest.screenshots.config.mts"]);

// The palette, a tooltip and the line that resizes a panel are drawn by scripts on the page, so bundle the real components for the
// browser and add each to a copy of a rendered page.
for (const live of [
  {
    name: "palette",
    entry: "palette-entry.tsx",
    from: "dashboard",
    // The rendered page has the palette closed, and the script opens its own.
    remove: /<dialog[\s\S]*?<\/dialog>/,
    root: '<div id="palette-root"></div>',
  },
  { name: "refresh-tooltip", entry: "tooltip-entry.tsx", from: "new-changes" },
  { name: "wide-panel", entry: "panel-entry.tsx", from: "wide-panel-still" },
]) {
  run("bun", [
    "build",
    `scripts/screenshots/${live.entry}`,
    "--target",
    "browser",
    // A classic script's top-level functions become properties of `window`, and React's own
    // `dispatchEvent` would replace the browser's. An IIFE keeps them out of the global scope.
    "--format",
    "iife",
    "--tsconfig-override",
    "scripts/screenshots/tsconfig.bundle.json",
    "--define",
    'process.env.NODE_ENV="production"',
    "--define",
    "process.env={}",
    "--outfile",
    path.join(CHUNKS, `shot-${live.name}.js`),
  ]);
  for (const theme of THEMES) {
    const page = readFileSync(path.join(CHUNKS, `shot-${live.from}-${theme}.html`), "utf8");
    writeFileSync(
      path.join(CHUNKS, `shot-${live.name}-${theme}.html`),
      (live.remove ? page.replace(live.remove, "") : page).replace(
        "</body>",
        `${live.root ?? ""}<script>window.process={env:{}}</script><script src="shot-${live.name}.js"></script></body>`,
      ),
    );
  }
}

const browser = chrome();
const scratch = path.join(".next", "shots");
rmSync(scratch, { recursive: true, force: true });
mkdirSync(scratch, { recursive: true });

for (const shot of shots) {
  for (const theme of THEMES) {
    const png = path.join(scratch, `${shot.name}-${theme}.png`);
    let page = path.resolve(CHUNKS, `shot-${shot.file ?? shot.name}-${theme}.html`);
    const width = shot.narrow ? Math.max(shot.width, MIN_WINDOW) : shot.width;
    if (shot.narrow) {
      // The page goes in a frame of its real width, so its layout answers to that width and not to the window's.
      page = path.resolve(CHUNKS, `shot-${shot.name}-frame-${theme}.html`);
      writeFileSync(
        page,
        `<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe src="shot-${shot.file}-${theme}.html" width="${shot.width}" height="${shot.height}" style="border:0;display:block"></iframe>`,
      );
    }
    run(browser, [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      `--force-device-scale-factor=${shot.scale ?? SCALE}`,
      `--window-size=${width},${shot.height + (shot.narrow ? UNPAINTED : 0)}`,
      `--virtual-time-budget=${shot.wait ?? 1500}`,
      `--screenshot=${path.resolve(png)}`,
      `file://${page}`,
    ]);
    await appears(png);
    const crop = shot.narrow
      ? ["-crop", "0", "0", String(shot.width * SCALE), String(shot.height * SCALE)]
      : [];
    if (asPng) {
      // Chrome will not make a window as narrow as a phone, so the picture is wider than the view and
      // is cropped to it. cwebp does that for WebP. A PNG goes through it and back without loss,
      // because macOS's sips reads a crop offset of zero as "keep the middle".
      const file = path.join(OUT, `${shot.name}-${theme}.png`);
      if (shot.narrow) {
        const cropped = path.join(scratch, `${shot.name}-${theme}.webp`);
        run("cwebp", ["-quiet", "-lossless", ...crop, png, "-o", cropped]);
        run("dwebp", ["-quiet", cropped, "-o", file]);
      } else {
        copyFileSync(png, file);
      }
    } else {
      run("cwebp", [
        "-quiet",
        "-q",
        "82",
        ...crop,
        png,
        "-o",
        path.join(OUT, `${shot.name}-${theme}.webp`),
      ]);
    }
  }
}

rmSync(scratch, { recursive: true, force: true });
for (const name of readdirSync(CHUNKS)) {
  if (name.startsWith("shot-")) {
    rmSync(path.join(CHUNKS, name));
  }
}
console.log(`Wrote ${shots.length * THEMES.length} images to ${OUT}.`);
