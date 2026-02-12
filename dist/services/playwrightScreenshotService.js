"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlaywrightScreenshotService = void 0;
const playwright_1 = require("playwright");

class PlaywrightScreenshotService {
  async capture(options) {
    const width = options.width ?? 1280;
    const height = options.height ?? 720;

    const browser = await playwright_1.chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({
        viewport: { width, height },
      });

      await page.goto(options.url, { waitUntil: 'networkidle', timeout: 30000 });

      // Small delay to let any animations / lazy-loaded content settle
      await page.waitForTimeout(1000);

      const buffer = await page.screenshot({
        fullPage: options.fullPage ?? false,
        type: 'png',
      });

      return {
        buffer: Buffer.from(buffer),
        url: options.url,
        width,
        height,
      };
    } finally {
      await browser.close();
    }
  }
}
exports.PlaywrightScreenshotService = PlaywrightScreenshotService;