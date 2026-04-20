import path from "path";
import inquirer from "inquirer";
import { ensureDir } from "../utils/fs.js";
import { blue, fatal, forceExit, success, warn } from "../utils/log.js";
import { kapType, readPackageJSON, safeUpdatePackageJSON } from "../utils/package-json.js";
import { absToCwd } from "../utils/paths.js";
import { deepMerge } from "../utils/deep-merge.js";

export async function init(pdir = '.', { package: isPackageInit }) {
    const project_dir = absToCwd(pdir);

    await ensureDir(project_dir);

    const type = await kapType(pdir);

    let input;
    if (!type) {
        try {
            input = await inquirer.prompt([
                {
                    name: "name",
                    message: "Package Name:",
                    default: path.basename(project_dir)
                },
                {
                    name: "version",
                    message: "Version:",
                    default: "1.0.0"
                },
            ]);
        } catch (e) {
            forceExit(e)
        }

    }
    else if (type === 'project' && !isPackageInit) return warn("[project detected] already initialised");
    else if( type === 'project' && isPackageInit){
        try {
            input = await readPackageJSON(pdir);
        } catch (e) {
            fatal(`[kap.package.json not found]`)
        }
    }
    else if (type === 'package') return warn("[package detected] already initialised");
 

    if (isPackageInit) {
        blue("Set instructions for package to make it installable");
        input.rules = [];
        while (true) {
            try {
                const { match, to, onConflict, repeat } = await inquirer.prompt([
                    {
                        name: "match",
                        message: "Match pattern:",
                        default: "src/**"
                    },
                    {
                        name: "to",
                        message: "Destination:",
                        default: "." //relative to cwd when installing
                    },
                    {
                        name: "onConflict",
                        message: "Merge Conflict Handle Strategy:",
                        type: "rawlist",
                        choices: ["overwrite", "error", "skip", "rename", "backup"],
                        default: "overwrite"
                    },
                    {
                        name: "repeat",
                        type: "confirm",
                        message: "Add another rule:",
                        default: false
                    },
                ]);

                let patterns = match.split(',').map(p => p.trim());

                input.rules.push({ match: patterns, to, onConflict });
                if (!repeat) break
            } catch (e) {
                forceExit(e)
            }

        }
    }

    await safeUpdatePackageJSON(input, pdir);
    success(`Initialized project at: ${project_dir}`);
}