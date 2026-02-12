"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createContainer = void 0;
const openai_1 = require("openai");
const openaiImageService_1 = require("./services/openaiImageService");
const openaiWebSearchService_1 = require("./services/openaiWebSearchService");
const geminiService_1 = require("./services/geminiService");
const playwrightScreenshotService_1 = require("./services/playwrightScreenshotService");

function createContainer() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is missing in the environment.');
  }

  const client = new openai_1.default({ apiKey });
  const geminiApiKey = process.env.GEMINI_API_KEY;

  return {
    webSearchService: new openaiWebSearchService_1.OpenAIWebSearchService(client),
    imageService: new openaiImageService_1.OpenAIImageService(client),
    geminiService: geminiApiKey
      ? new geminiService_1.GeminiService(geminiApiKey)
      : null,
    screenshotService: new playwrightScreenshotService_1.PlaywrightScreenshotService(),
  };
}
exports.createContainer = createContainer;