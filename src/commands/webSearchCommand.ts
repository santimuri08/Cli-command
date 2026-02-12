import type { Command as CommanderProgram } from 'commander';
import type { Command } from '../core/command';
import { writeReferenceFile } from '../core/output';
import type { OpenAIWebSearchService } from '../services/openaiWebSearchService';

export class WebSearchCommand implements Command {
  name = 'web-search';
  description = 'Search the web with the OpenAI web search tool';

  constructor(private readonly service: OpenAIWebSearchService) {}

  register(program: CommanderProgram): void {
    program
      .command(this.name)
      .description(this.description)
      .argument('<query>', 'Search query')
      .option('-m, --model <model>', 'OpenAI model', 'gpt-4o-mini')
      .action(async (query: string, options: { model: string }) => {
        try {
          const result = await this.service.search(query, options.model);
          const text = result.text.trim();
          const output = text.length > 0 ? text : 'No output.';

          // Build sources section from annotations
          let sourcesSection = '';
          if (result.annotations && result.annotations.length > 0) {
            const uniqueUrls = new Map<string, string>();
            for (const a of result.annotations) {
              if (!uniqueUrls.has(a.url)) {
                uniqueUrls.set(a.url, a.title);
              }
            }
            const sourceLines = Array.from(uniqueUrls.entries())
              .map(([url, title], i) => `${i + 1}. [${title || url}](${url})`)
              .join('\n');
            sourcesSection = `\n\n## Sources\n\n${sourceLines}\n`;
          }

          const content = `# Web Search\n\n**Query:** ${query}\n\n${output}${sourcesSection}\n`;
          const filePath = await writeReferenceFile(query, content);

          process.stdout.write(`${output}\n`);
          if (result.annotations && result.annotations.length > 0) {
            process.stdout.write(`\nSources:\n`);
            const seen = new Set<string>();
            for (const a of result.annotations) {
              if (!seen.has(a.url)) {
                seen.add(a.url);
                process.stdout.write(`  - ${a.title || a.url}: ${a.url}\n`);
              }
            }
          }
          process.stdout.write(`\nSaved to: ${filePath}\n`);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          process.stderr.write(`${message}\n`);
          process.exitCode = 1;
        }
      });
  }
}