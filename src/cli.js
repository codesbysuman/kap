import { Command } from "commander";

import { init } from "./commands/init.js";
import { publish } from "./commands/publish.js";

const program = new Command();

program.name('kap').version('1.0.0');

program.command('init [pdir]').action(init)
        .option("--package, -p")
        .description('Initialise kap project. Use --package or -p to initialise or convert to a package from project')
program.command('publish [tdir]').action(publish)
        .option('--local, -l')

program.parse();