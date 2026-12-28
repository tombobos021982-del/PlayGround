#!/usr/bin/env bash
set -euo pipefail

CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node --input-type=module - "$CAPTURE_URL" "$CAPTURE_DIR" <<'NODE'
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const [url, output] = process.argv.slice(2);
let parsedUrl;
try {
  parsedUrl = new URL(url);
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('URL must use HTTP or HTTPS.');
} catch (error) {
  console.error(`Invalid CAPTURE_URL: ${error.message}`);
  process.exit(1);
}

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
const { chromium } = require('playwright');
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'));
if (process.platform === 'linux') {
  try { process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim(); }
  catch (error) {
    console.error(`Browser display setup is unavailable: ${error.message}`);
    process.exit(75);
  }
}
mkdirSync(output, { recursive: true });

let browser;
let exitCode = 0;
const temporary = (error) => {
  console.error(`Temporary browser/navigation failure: ${error.message}`);
  exitCode = 75;
};
const defect = (message) => {
  console.error(`Capture/rendering defect: ${message}`);
  exitCode = 1;
};

try {
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 });
  } catch (error) {
    temporary(error);
  }

  if (browser) {
    for (const [name, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
      let page;
      try {
        page = await browser.newPage({ viewport: { width, height } });
        page.setDefaultTimeout(20000);
        const pageErrors = [];
        page.on('pageerror', error => pageErrors.push(error.message));
        let response;
        try {
          response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        } catch (error) {
          temporary(error);
          break;
        }
        if (!response) {
          temporary(new Error(`No response while opening ${url}`));
          break;
        }
        if (response.status() >= 500 || response.status() === 408 || response.status() === 429) {
          temporary(new Error(`Preview returned HTTP ${response.status()}`));
          break;
        }
        if (!response.ok()) {
          defect(`Preview returned HTTP ${response.status()} for ${url}`);
          break;
        }
        try {
          await page.locator('main').waitFor({ state: 'visible', timeout: 20000 });
          await page.waitForFunction(() => document.body.innerText.trim().length > 20, null, { timeout: 10000 });
        } catch (error) {
          defect(`Visible app content did not render in ${name} view: ${error.message}`);
          break;
        }
        const content = await page.locator('main').innerText();
        if (!/AFTER DARK|Who.s playing|Pick your challenge/i.test(content)) {
          defect(`Expected game content was missing in ${name} view.`);
          break;
        }
        await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 10000 }).catch(() => {});
        await page.waitForTimeout(500);
        if (pageErrors.length) {
          defect(`Browser runtime errors in ${name} view: ${pageErrors.join('; ')}`);
          break;
        }
        await page.screenshot({ path: join(output, `final-${name}.png`), fullPage: false, timeout: 30000 });
        console.log(`Captured ${name} view (${width}x${height}) from ${url}`);
      } catch (error) {
        if (error.name === 'TimeoutError' || !browser.isConnected()) temporary(error);
        else defect(error.stack || error.message);
        break;
      } finally {
        await page?.close().catch(() => {});
      }
      if (exitCode) break;
    }
  }
} finally {
  if (browser) {
    try { await browser.close(); }
    catch (error) {
      console.error(`Could not close capture browser cleanly: ${error.message}`);
      exitCode ||= 75;
    }
  }
}
process.exitCode = exitCode;
NODE
