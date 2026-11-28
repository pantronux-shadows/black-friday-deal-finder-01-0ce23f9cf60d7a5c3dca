// main.ts — hands the site in.
//
// The site is this repository's app/ folder: plain static files a browser opens
// at app/index.html, no build step, no network request. This program copies app/
// and screenshots/ beside it into the output directory and writes
// dossier.json — the judge's summary of the site — with the kit's own library,
// unchanged, so the scorer can rebuild the same bytes and compare them.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own limits, kept in one place so the program refuses nothing the
// scorer would accept and ships nothing it would refuse.
const LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const appSrc = join(here, 'app');
const shotsSrc = join(here, 'screenshots');
const appDst = join(out, 'app');
const shotsDst = join(out, 'screenshots');

// A second run must write the same bytes as the first, so anything a previous
// run left behind is cleared before copying: stale files would otherwise leak
// into the dossier and change it.
mkdirSync(out, { recursive: true });
for (const dir of [appDst, shotsDst]) {
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
}

cpSync(appSrc, appDst, { recursive: true });

if (existsSync(shotsSrc)) {
  mkdirSync(shotsDst, { recursive: true });
  cpSync(shotsSrc, shotsDst, { recursive: true });
}

// Fail loudly here rather than let the scorer reject the entry with a detail
// nobody reads. Each of these is a real limit, not a guess.
function countTree(dir) {
  let files = 0;
  let bytes = 0;
  const walk = (at) => {
    for (const name of readdirSync(at)) {
      const full = join(at, name);
      const st = statSync(full);
      files += 1;
      if (st.isDirectory()) walk(full);
      else bytes += st.size;
    }
  };
  walk(dir);
  return { files, bytes };
}

const appCount = countTree(appDst);
if (appCount.files > LIMITS.app_max_files) {
  throw new Error(`app/ holds ${appCount.files} entries, over the ${LIMITS.app_max_files} the gate allows`);
}
if (appCount.bytes > LIMITS.app_max_bytes) {
  throw new Error(`app/ is ${appCount.bytes} bytes, over the ${LIMITS.app_max_bytes} the gate allows`);
}
if (!existsSync(join(appDst, 'index.html'))) {
  throw new Error('app/index.html is missing: that file is the site');
}

writeFileSync(join(out, 'dossier.json'), buildDossier(out, LIMITS));

// One line for the operator, on stdout, naming what was handed in. The value is
// a plain string so a log reader can take it without parsing JSON.
const shotCount = existsSync(shotsDst) ? readdirSync(shotsDst).length : 0;
console.log(
  `Handed in ${appCount.files} app entries (${appCount.bytes} bytes) and ${shotCount} screenshots to ${out}`,
);
