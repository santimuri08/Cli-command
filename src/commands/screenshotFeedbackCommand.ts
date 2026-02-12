import type { Command as CommanderProgram } from 'commander';
import type { Command } from '../core/command';
import { writeImageFile, writeReferenceFile } from '../core/output';
import type { GeminiService } from '../services/geminiService';
import type { PlaywrightScreenshotService } from '../services/playwrightScreenshotService';

const DEFAULT_FEEDBACK_PROMPT = `You are an expert UI/UX designer reviewing a website screenshot.
Analyze the design and provide detailed, actionable feedback covering:

1. **Visual Hierarchy** – Is it clear what to look at first?
2. **Layout & Spacing** – Are elements well-aligned and properly spaced?
3. **Typography** – Are fonts readable, consistent, and well-sized?
4. **Color & Contrast** – Are colors harmonious and accessible (WCAG)?
5. **Navigation & UX** – Is it intuitive to use?
6. **Mobile Readiness** – Does it look like it would work on small screens?
7. **Overall Impression** – Professional polish, brand consistency, trustworthiness.

Be specific. Reference areas of the page (top nav, hero section, footer, etc.).
End with a prioritized list of the top 3 things to fix.`;

export class ScreenshotFeedbackCommand implements Command {
  name = 'screenshot-feedback';
  description =
    'Take a screenshot of a website and get AI design feedback from Gemini';

  constructor(
    private readonly screenshotService: PlaywrightScreenshotService,
    private readonly geminiService: GeminiService | null
  ) {}

  register(program: CommanderProgram): void {
    program
      .command(this.name)
      .description(this.description)
      .argument('<url>', 'URL of the website to screenshot')
      .option('-m, --model <model>', 'Gemini model', 'gemini-2.0-flash')
      .option('-w, --width <width>', 'Viewport width', '1280')
      .option('-h, --height <height>', 'Viewport height', '720')
      .option('--full-page', 'Capture full scrollable page', false)
      .option(
        '-p, --prompt <prompt>',
        'Custom prompt for Gemini (replaces default)'
      )
      .action(
        async (
          url: string,
          options: {
            model: string;
            width: string;
            height: string;
            fullPage: boolean;
            prompt?: string;
          }
        ) => {
          try {
            if (!this.geminiService) {
              throw new Error(
                'GEMINI_API_KEY is missing in the environment. Gemini is required for design feedback.'
              );
            }

            // Step 1: Take screenshot
            process.stdout.write(`Taking screenshot of ${url} ...\n`);
            const screenshot = await this.screenshotService.capture({
              url,
              width: parseInt(options.width, 10),
              height: parseInt(options.height, 10),
              fullPage: options.fullPage,
            });

            // Step 2: Save the screenshot to images folder
            const imagePath = await writeImageFile(
              `screenshot-${new URL(url).hostname}`,
              screenshot.buffer,
              'png'
            );
            process.stdout.write(`Screenshot saved to: ${imagePath}\n`);

            // Step 3: Send to Gemini for feedback
            process.stdout.write(`Sending to Gemini for design feedback ...\n`);
            const feedbackPrompt = options.prompt ?? DEFAULT_FEEDBACK_PROMPT;
            const result = await this.geminiService.generate({
              model: options.model,
              prompt: feedbackPrompt,
              media: [
                {
                  mimeType: 'image/png',
                  data: screenshot.buffer.toString('base64'),
                },
              ],
            });

            const feedback = result.text.trim();
            const output =
              feedback.length > 0 ? feedback : 'No feedback received.';

            // Step 4: Save feedback to references
            const content = `# Screenshot Design Feedback\n\n**URL:** ${url}\n**Viewport:** ${options.width}x${options.height}\n**Full Page:** ${options.fullPage}\n**Screenshot:** ${imagePath}\n\n---\n\n${output}\n`;
            const filePath = await writeReferenceFile(
              `feedback-${new URL(url).hostname}`,
              content,
              'aI_feedback'
            );

            process.stdout.write(`\n${output}\n`);
            process.stdout.write(`\nFeedback saved to: ${filePath}\n`);
          } catch (error) {
            const message =
              error instanceof Error ? error.message : String(error);
            process.stderr.write(`${message}\n`);
            process.exitCode = 1;
          }
        }
      );
  }
}