import inquirer from "inquirer";
import { Command } from "commander";

import { init } from "./commands/init.js";

const program = new Command();

program.name('kap').version('1.0.0');

program.command('init [pdir]').action(init)
        .option("--package")
        .option("--project");


program.parse();