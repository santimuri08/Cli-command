import { chromium } from 'playwright';

export interface ScreenshotOptions {
  url: string;
  width?: number;
  height?: number;
  fullPage?: boolean;
}

export interface ScreenshotResult {
  buffer: Buffer;
  url: string;
  width: number;
  height: number;
}

export class PlaywrightScreenshotService {
  async capture(options: ScreenshotOptions): Promise<ScreenshotResult> {
    const width = options.width ?? 1280;
    const height = options.height ?? 720;

    const browser = await chromium.launch({ headless: true });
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