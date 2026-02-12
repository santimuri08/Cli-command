import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { readdir, readFile, stat } from 'fs/promises';
import { loadEnv } from './config/env';
import { createContainer } from './container';

loadEnv();

const container = createContainer();
const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Serve the frontend
app.use(express.static(path.resolve(__dirname, '../public')));

// Serve generated images and references statically
app.use('/files/images', express.static(path.resolve(process.cwd(), 'images')));
app.use(
  '/files/references',
  express.static(path.resolve(process.cwd(), 'references'))
);

// ──────────────────────────────────────────────
// API: Web Search
// ──────────────────────────────────────────────
app.post('/api/web-search', async (req: Request, res: Response) => {
  try {
    const { query, model } = req.body;
    if (!query) { res.status(400).json({ error: 'query is required' }); return; }

    const result = await container.webSearchService.search(
      query,
      model ?? 'gpt-4o-mini'
    );

    const { writeReferenceFile } = await import('./core/output');
    let sourcesSection = '';
    if (result.annotations && result.annotations.length > 0) {
      const uniqueUrls = new Map<string, string>();
      for (const a of result.annotations) {
        if (!uniqueUrls.has(a.url)) uniqueUrls.set(a.url, a.title);
      }
      const sourceLines = Array.from(uniqueUrls.entries())
        .map(([url, title], i) => `${i + 1}. [${title || url}](${url})`)
        .join('\n');
      sourcesSection = `\n\n## Sources\n\n${sourceLines}\n`;
    }
    const content = `# Web Search\n\n**Query:** ${query}\n\n${result.text}${sourcesSection}\n`;
    const filePath = await writeReferenceFile(query, content);

    res.json({
      text: result.text,
      annotations: result.annotations,
      savedTo: filePath,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// ──────────────────────────────────────────────
// API: Image Generate
// ──────────────────────────────────────────────
app.post('/api/image-generate', async (req: Request, res: Response) => {
  try {
    const { prompt, model, size, quality } = req.body;
    if (!prompt) { res.status(400).json({ error: 'prompt is required' }); return; }

    const result = await container.imageService.generate({
      model: model ?? 'gpt-image-1',
      prompt,
      size: size ?? '1024x1024',
      quality: quality ?? 'auto',
    });

    const { writeImageFile } = await import('./core/output');
    const imagePath = await writeImageFile(prompt, result.buffer, result.extension);
    const filename = path.basename(imagePath);

    res.json({
      revisedPrompt: result.revisedPrompt,
      savedTo: imagePath,
      url: `/files/images/${filename}`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// ──────────────────────────────────────────────
// API: Gemini
// ──────────────────────────────────────────────
app.post('/api/gemini', async (req: Request, res: Response) => {
  try {
    const { prompt, model, media } = req.body;
    if (!prompt) { res.status(400).json({ error: 'prompt is required' }); return; }
    if (!container.geminiService) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured' });
      return;
    }

    const result = await container.geminiService.generate({
      model: model ?? 'gemini-2.0-flash',
      prompt,
      media: media ?? [],
    });

    const { writeReferenceFile } = await import('./core/output');
    const content = `# Gemini Response\n\n**Prompt:** ${prompt}\n\n${result.text}\n`;
    const filePath = await writeReferenceFile(prompt, content, 'aI_feedback');

    res.json({
      text: result.text,
      savedTo: filePath,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// ──────────────────────────────────────────────
// API: Screenshot Feedback
// ──────────────────────────────────────────────
app.post('/api/screenshot-feedback', async (req: Request, res: Response) => {
  try {
    const { url, model, width, height, fullPage, prompt: customPrompt } = req.body;
    if (!url) { res.status(400).json({ error: 'url is required' }); return; }
    if (!container.geminiService) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured' });
      return;
    }

    const screenshot = await container.screenshotService.capture({
      url,
      width: width ?? 1280,
      height: height ?? 720,
      fullPage: fullPage ?? false,
    });

    const { writeImageFile, writeReferenceFile } = await import('./core/output');
    const imagePath = await writeImageFile(
      `screenshot-${new URL(url).hostname}`,
      screenshot.buffer,
      'png'
    );
    const imageFilename = path.basename(imagePath);

    const feedbackPrompt =
      customPrompt ??
      `You are an expert UI/UX designer reviewing a website screenshot.
Analyze the design and provide detailed, actionable feedback covering:
1. Visual Hierarchy 2. Layout & Spacing 3. Typography 4. Color & Contrast
5. Navigation & UX 6. Mobile Readiness 7. Overall Impression.
End with a prioritized list of the top 3 things to fix.`;

    const result = await container.geminiService.generate({
      model: model ?? 'gemini-2.0-flash',
      prompt: feedbackPrompt,
      media: [
        {
          mimeType: 'image/png',
          data: screenshot.buffer.toString('base64'),
        },
      ],
    });

    const content = `# Screenshot Design Feedback\n\n**URL:** ${url}\n\n---\n\n${result.text}\n`;
    const filePath = await writeReferenceFile(
      `feedback-${new URL(url).hostname}`,
      content,
      'aI_feedback'
    );

    res.json({
      feedback: result.text,
      screenshotUrl: `/files/images/${imageFilename}`,
      savedTo: filePath,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// ──────────────────────────────────────────────
// API: List generated images
// ──────────────────────────────────────────────
app.get('/api/images', async (_req: Request, res: Response) => {
  try {
    const imagesDir = path.resolve(process.cwd(), 'images');
    try {
      await stat(imagesDir);
    } catch {
      res.json({ images: [] });
      return;
    }
    const files = await readdir(imagesDir);
    const images = files
      .filter((f) => /\.(png|jpg|jpeg|webp|gif)$/i.test(f))
      .sort()
      .reverse()
      .map((f) => ({ name: f, url: `/files/images/${f}` }));
    res.json({ images });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// ──────────────────────────────────────────────
// API: List references
// ──────────────────────────────────────────────
app.get('/api/references', async (_req: Request, res: Response) => {
  try {
    const refsDir = path.resolve(process.cwd(), 'references');
    try {
      await stat(refsDir);
    } catch {
      res.json({ references: [] });
      return;
    }

    const collectFiles = async (dir: string, prefix = ''): Promise<{ name: string; path: string }[]> => {
      const entries = await readdir(dir, { withFileTypes: true });
      const results: { name: string; path: string }[] = [];
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          results.push(...(await collectFiles(fullPath, relativePath)));
        } else if (entry.name.endsWith('.md')) {
          results.push({ name: relativePath, path: `/files/references/${relativePath}` });
        }
      }
      return results;
    };

    const references = (await collectFiles(refsDir)).reverse();
    res.json({ references });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// ──────────────────────────────────────────────
// API: Read a reference file
// ──────────────────────────────────────────────
app.get('/api/references/*', async (req: Request, res: Response) => {
  try {
    const params = req.params as Record<string, string>;
    const filePath = path.resolve(
      process.cwd(),
      'references',
      params[0] ?? ''
    );
    const content = await readFile(filePath, 'utf-8');
    res.json({ content });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(404).json({ error: message });
  }
});

app.listen(PORT, () => {
  process.stdout.write(`\n  AI Toolkit server running at http://localhost:${PORT}\n\n`);
});