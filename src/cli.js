import { Command } from "commander";

import { init } from "./commands/init.js";
import { publish } from "./commands/publish.js";
import { install } from "./commands/install.js";
import { uninstall } from "./commands/uninstall.js";
import { list } from "./commands/list.js";
import { forceExit } from "./utils/log.js";
import { edit } from "./commands/edit.js";
import { show } from "./commands/show.js";
import { doc } from "./commands/doc.js";

const program = new Command();

program.name('kap').version('1.0.0');

program.command('init [cwd]')
        .action(init)
        .option("--package, -p", 'Use --package or -p to initialise empty package or convert to a package from project')
        .description('Initialise kap project.')

program.command('publish [cwd]')
        .action(publish)
        .option('--local, -l')

program.command('install [pkg]')
        .action(install)
        .option('--local, -l')
        .option('--dry-run, -d')

program.command('uninstall [pkg]')
        .action(uninstall)
        .option('--dry-run, -d');

program.command('edit [cwd]')
        .action(edit);

program.command('list [cwd]')
        .action(list);

program.command('preview [cwd]')
        .action(show);

program.command('doc [cwd]')
        .action(doc);

program.parse();
process.on('SIGINT', forceExit)