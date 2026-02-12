"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandRegistry = void 0;
class CommandRegistry {
    constructor() {
        this.commands = [];
    }
    register(command) {
        this.commands.push(command);
    }
    apply(program) {
        for (const command of this.commands) {
            command.register(program);
        }
    }
}
exports.CommandRegistry = CommandRegistry;
