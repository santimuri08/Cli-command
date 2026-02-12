"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebSearchCommand = void 0;
const output_1 = require("../core/output");

class WebSearchCommand {
  constructor(service) {
    this.service = service;
    this.name = 'web-search';
    this.description = 'Search the web with the OpenAI web search tool';
  }

  register(program) {
    program
      .command(this.name)
      .description(this.description)
      .argument('<query>', 'Search query')
      .option('-m, --model <model>', 'OpenAI model', 'gpt-4o-mini')
      .action(async (query, options) => {
        try {
          const result = await this.service.search(query, options.model);
          const text = result.text.trim();
          const output = text.length > 0 ? text : 'No output.';

          // Build sources section from annotations
          let sourcesSection = '';
          if (result.annotations && result.annotations.length > 0) {
            const uniqueUrls = new Map();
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
          const filePath = await (0, output_1.writeReferenceFile)(query, content);

          process.stdout.write(`${output}\n`);
          if (result.annotations && result.annotations.length > 0) {
            process.stdout.write(`\nSources:\n`);
            const seen = new Set();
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
exports.WebSearchCommand = WebSearchCommand;
