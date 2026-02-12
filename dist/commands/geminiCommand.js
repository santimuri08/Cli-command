"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeminiCommand = void 0;
const promises_1 = require("fs/promises");
const path_1 = __importDefault(require("path"));
const output_1 = require("../core/output");
const EXTENSION_TO_MIME = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.mp4': 'video/mp4',
    '.mov': 'video/quicktime',
    '.webm': 'video/webm'
};
class GeminiCommand {
    constructor(service) {
        this.service = service;
        this.name = 'gemini';
        this.description = 'Send a prompt (and optional media) to Gemini and save the response';
    }
    detectMimeType(filePath) {
        const ext = path_1.default.extname(filePath).toLowerCase();
        return EXTENSION_TO_MIME[ext] ?? 'application/octet-stream';
    }
    register(program) {
        program
            .command(this.name)
            .description(this.description)
            .argument('<prompt>', 'Prompt for Gemini')
            .option('-m, --model <model>', 'Gemini model', 'gemini-3-pro')
            .option('-f, --file <path...>', 'Image/video file paths')
            .action(async (prompt, options) => {
            try {
                if (!this.service) {
                    throw new Error('GEMINI_API_KEY is missing in the environment.');
                }
                const files = options.file ?? [];
                const media = await Promise.all(files.map(async (filePath) => {
                    const data = await (0, promises_1.readFile)(filePath);
                    return {
                        mimeType: this.detectMimeType(filePath),
                        data: data.toString('base64')
                    };
                }));
                const result = await this.service.generate({
                    model: options.model,
                    prompt,
                    media
                });
                const output = result.text.trim().length > 0 ? result.text.trim() : 'No output.';
                const fileList = files.length > 0 ? files.join(', ') : 'None';
                const content = `# Gemini Response\n\n**Prompt:** ${prompt}\n\n**Files:** ${fileList}\n\n${output}\n`;
                const filePath = await (0, output_1.writeReferenceFile)(prompt, content, 'aI_feedback');
                process.stdout.write(`${output}\n`);
                process.stdout.write(`Saved to: ${filePath}\n`);
            }
            catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                process.stderr.write(`${message}\n`);
                process.exitCode = 1;
            }
        });
    }
}
exports.GeminiCommand = GeminiCommand;
