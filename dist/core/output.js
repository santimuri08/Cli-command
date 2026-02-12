"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildTimestampedFilename = buildTimestampedFilename;
exports.buildTimestampedFilenameWithExt = buildTimestampedFilenameWithExt;
exports.getReferencesDir = getReferencesDir;
exports.getImagesDir = getImagesDir;
exports.writeReferenceFile = writeReferenceFile;
exports.writeImageFile = writeImageFile;
const promises_1 = require("fs/promises");
const path_1 = __importDefault(require("path"));
function buildTimestampedFilename(input) {
    const safeInput = input
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '')
        .slice(0, 60);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const name = safeInput.length > 0 ? safeInput : 'output';
    return `${timestamp}-${name}.md`;
}
function buildTimestampedFilenameWithExt(input, extension) {
    const safeInput = input
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '')
        .slice(0, 60);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const name = safeInput.length > 0 ? safeInput : 'output';
    const ext = extension.startsWith('.') ? extension : `.${extension}`;
    return `${timestamp}-${name}${ext}`;
}
function getReferencesDir(subdir) {
    return subdir
        ? path_1.default.resolve(process.cwd(), 'references', subdir)
        : path_1.default.resolve(process.cwd(), 'references');
}
function getImagesDir() {
    return path_1.default.resolve(process.cwd(), 'images');
}
async function writeReferenceFile(input, content, subdir) {
    const referencesDir = getReferencesDir(subdir);
    await (0, promises_1.mkdir)(referencesDir, { recursive: true });
    const filename = buildTimestampedFilename(input);
    const filePath = path_1.default.join(referencesDir, filename);
    await (0, promises_1.writeFile)(filePath, content, 'utf8');
    return filePath;
}
async function writeImageFile(input, data, extension = 'png') {
    const imagesDir = getImagesDir();
    await (0, promises_1.mkdir)(imagesDir, { recursive: true });
    const filename = buildTimestampedFilenameWithExt(input, extension);
    const filePath = path_1.default.join(imagesDir, filename);
    await (0, promises_1.writeFile)(filePath, data);
    return filePath;
}
