"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenAIWebSearchService = void 0;

class OpenAIWebSearchService {
  constructor(client) {
    this.client = client;
  }

  async search(query, model) {
    // Use the OpenAI Responses API with the built-in web_search tool
    const response = await this.client.responses.create({
      model,
      tools: [{ type: 'web_search' }],
      input: query,
    });

    // Extract the text output
    const text = response.output_text ?? '';

    // Extract citation annotations from output items
    const annotations = [];
    const output = response.output;
    if (Array.isArray(output)) {
      for (const item of output) {
        if (item.type === 'message' && Array.isArray(item.content)) {
          for (const content of item.content) {
            if (
              content.type === 'output_text' &&
              Array.isArray(content.annotations)
            ) {
              for (const annotation of content.annotations) {
                if (annotation.type === 'url_citation' && annotation.url) {
                  annotations.push({
                    title: annotation.title ?? '',
                    url: annotation.url,
                  });
                }
              }
            }
          }
        }
      }
    }

    return {
      text,
      annotations,
      raw: response,
    };
  }
}
exports.OpenAIWebSearchService = OpenAIWebSearchService;