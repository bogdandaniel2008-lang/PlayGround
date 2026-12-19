#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

/usr/bin/time -p node <<'EOF'
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const url = process.env.CAPTURE_URL;
  const output = process.env.CAPTURE_DIR;
  const runtime = path.join(process.env.HOME, '.local/share/omgithub-playwright');
  const { createRequire } = require('node:module');
  const requireRuntime = createRequire(path.join(runtime, 'package.json'));
  const { chromium } = requireRuntime('playwright');

  const linuxConfig = path.join(runtime, 'linux.json');
  const macConfig = path.join(runtime, 'metal.json');
  const configPath = fs.existsSync(linuxConfig) ? linuxConfig : macConfig;
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (process.platform === 'linux') {
    process.env.DISPLAY ||= ':' + fs.readFileSync(path.join(runtime, 'display'), 'utf8').trim();
  }

  let browser;
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 });

    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      page.setDefaultTimeout(30000);

      let renderingDefect = false;
      page.on('pageerror', error => {
        console.error(`Page error (${name}): ${error.message}`);
        renderingDefect = true;
      });

      let response;
      try {
        response = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
      } catch (error) {
        if (/timeout|net::|navigation|ERR_|socket|crash/i.test(`${error.name} ${error.message}`)) {
          process.exitCode = 75;
          throw error;
        }
        throw Object.assign(error, { exitCode: 1 });
      }

      if (!response || !response.ok()) {
        const status = response ? response.status() : 0;
        const temporary = !response || [408, 429, 500, 502, 503, 504].includes(status);
        throw Object.assign(new Error(`HTTP ${status} loading ${url}`), { exitCode: temporary ? 75 : 1 });
      }

      await page.locator('body').waitFor({ state: 'visible', timeout: 30000 });
      await page.evaluate(() => document.fonts?.ready);
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(output, `final-${name}.png`), timeout: 30000 });

      if (renderingDefect) {
        throw Object.assign(new Error(`Rendering defect detected on ${name} view`), { exitCode: 1 });
      }
      await page.close();
    }
  } catch (error) {
    console.error(error.message || error);
    process.exitCode = error.exitCode || 1;
  } finally {
    if (browser) {
      await browser.close().catch(error => {
        console.error(`Browser close failed: ${error.message}`);
        process.exitCode ||= 75;
      });
    }
  }
})();
EOF
