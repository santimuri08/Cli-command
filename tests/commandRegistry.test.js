"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const commander_1 = require("commander");
const commandRegistry_1 = require("../src/core/commandRegistry");
(0, vitest_1.describe)('CommandRegistry', () => {
    (0, vitest_1.it)('registers and applies commands', () => {
        const program = new commander_1.Command();
        const registry = new commandRegistry_1.CommandRegistry();
        const testCommand = {
            name: 'test',
            description: 'test',
            register: (p) => {
                p.command('test').action(() => undefined);
            }
        };
        registry.register(testCommand);
        registry.apply(program);
        const commands = program.commands.map((cmd) => cmd.name());
        (0, vitest_1.expect)(commands).toContain('test');
    });
});
