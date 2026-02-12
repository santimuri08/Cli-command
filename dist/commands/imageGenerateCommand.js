"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImageGenerateCommand = void 0;
const output_1 = require("../core/output");
class ImageGenerateCommand {
    constructor(service) {
        this.service = service;
        this.name = 'image-generate';
        this.description = 'Generate an image with OpenAI and save it locally';
    }
    register(program) {
        program
            .command(this.name)
            .description(this.description)
            .argument('<prompt>', 'Image prompt')
            .option('-m, --model <model>', 'OpenAI image model', 'gpt-image-1')
            .option('-s, --size <size>', 'Image size', '1024x1024')
            .option('-q, --quality <quality>', 'Image quality', 'auto')
            .action(async (prompt, options) => {
            try {
                const result = await this.service.generate({
                    model: options.model,
                    prompt,
                    size: options.size,
                    quality: options.quality
                });
                const imagePath = await (0, output_1.writeImageFile)(prompt, result.buffer, result.extension);
                const revised = result.revisedPrompt?.trim();
                if (revised) {
                    process.stdout.write(`Revised prompt: ${revised}\n`);
                }
                process.stdout.write(`Saved image to: ${imagePath}\n`);
            }
            catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                process.stderr.write(`${message}\n`);
                process.exitCode = 1;
            }
        });
    }
}
exports.ImageGenerateCommand = ImageGenerateCommand;
