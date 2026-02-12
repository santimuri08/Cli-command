"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeminiService = void 0;
class GeminiService {
    constructor(apiKey, baseUrl = 'https://generativelanguage.googleapis.com/v1beta') {
        this.apiKey = apiKey;
        this.baseUrl = baseUrl;
    }
    async generate(options) {
        const url = `${this.baseUrl}/models/${options.model}:generateContent?key=${this.apiKey}`;
        const parts = [
            { text: options.prompt }
        ];
        if (options.media && options.media.length > 0) {
            for (const media of options.media) {
                parts.push({
                    inlineData: {
                        mimeType: media.mimeType,
                        data: media.data
                    }
                });
            }
        }
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [
                    {
                        role: 'user',
                        parts
                    }
                ]
            })
        });
        if (!response.ok) {
            const errorBody = await response.text();
            throw new Error(`Gemini API error ${response.status}: ${errorBody}`);
        }
        const data = (await response.json());
        const text = data.candidates
            ?.flatMap((candidate) => candidate.content?.parts ?? [])
            .map((part) => part.text)
            .filter((part) => Boolean(part))
            .join('\n') ?? '';
        return {
            text,
            raw: data
        };
    }
}
exports.GeminiService = GeminiService;
