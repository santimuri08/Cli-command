#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.main = void 0;
const commander_1 = require("commander");
const env_1 = require("./config/env");
const commandRegistry_1 = require("./core/commandRegistry");
const container_1 = require("./container");
const geminiCommand_1 = require("./commands/geminiCommand");
const imageGenerateCommand_1 = require("./commands/imageGenerateCommand");
const webSearchCommand_1 = require("./commands/webSearchCommand");
const screenshotFeedbackCommand_1 = require("./commands/screenshotFeedbackCommand");

async function main() {
  (0, env_1.loadEnv)();

  const container = (0, container_1.createContainer)();
  const program = new commander_1.Command();
  program
    .name('ai-toolkit')
    .description('CLI AI toolkit')
    .version('0.1.0');

  const registry = new commandRegistry_1.CommandRegistry();
  registry.register(new webSearchCommand_1.WebSearchCommand(container.webSearchService));
  registry.register(new imageGenerateCommand_1.ImageGenerateCommand(container.imageService));
  registry.register(new geminiCommand_1.GeminiCommand(container.geminiService));
  registry.register(
    new screenshotFeedbackCommand_1.ScreenshotFeedbackCommand(
      container.screenshotService,
      container.geminiService
    )
  );
  registry.apply(program);

  await program.parseAsync(process.argv);
}
exports.main = main;

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});