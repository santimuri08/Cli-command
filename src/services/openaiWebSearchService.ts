import OpenAI from 'openai';

export interface WebSearchResult {
  text: string;
  annotations: WebSearchAnnotation[];
  raw: unknown;
}

export interface WebSearchAnnotation {
  title: string;
  url: string;
}

export class OpenAIWebSearchService {
  constructor(private readonly client: OpenAI) {}

  async search(query: string, model: string): Promise<WebSearchResult> {
    // Use the OpenAI Responses API with the built-in web_search tool
    const response = await (this.client as any).responses.create({
      model,
      tools: [{ type: 'web_search' }],
      input: query,
    });

    // Extract the text output
    const text = response.output_text ?? '';

    // Extract citation annotations from output items
    const annotations: WebSearchAnnotation[] = [];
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