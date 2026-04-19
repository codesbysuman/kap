import path from "path";
import { toAbsolutePath } from "../utils/paths.js";
import { ensureDir, exist, readJSON } from "../utils/fs.js";
import { updateJSON, writeJSON } from "../utils/json.js";
import { PACKAGE_JSON_FILE_NAME } from "../utils/constants.js";
import inquirer from "inquirer";
import { fatal, info, pretty, success, warn } from "../utils/log.js";

export async function init(pdir, options = {}) {
    const { package: isPackageInit } = options;
    const projectDir = toAbsolutePath(pdir);

    await ensureDir(projectDir);

    const pkgPath = path.join(projectDir, PACKAGE_JSON_FILE_NAME);

    try {
        if (Object.hasOwn(await readJSON(pkgPath) || {}, "rules")) return warn("Kap package already initialised!");
    } catch (err) {
        fatal(`in ${pkgPath} ${err}`)
    }

    if (await exist(pkgPath) && !isPackageInit) return warn("Kap project already initialised!");

    const { packageName, version } = await inquirer.prompt([
        {
            name: "packageName",
            message: "Package Name:",
            default: path.basename(projectDir)
        },
        {
            name: "version",
            message: "Version:",
            default: "1.0.0"
        },
    ]);

    const pkg = await readJSON(pkgPath) || {
        name: packageName,
        version
    };

    if (isPackageInit) {
        if (!Array.isArray(pkg?.rules)) pkg.rules = []

        info("Kap package install rules mapping");
        while (true) {
            const { from, to, strategy, repeat } = await inquirer.prompt([
                {
                    name: "from",
                    message: "Match pattern:",
                    default: "src/**"
                },
                {
                    name: "to",
                    message: "Destination:",
                    default: "." //relative to cwd when installing
                },
                {
                    name: "strategy",
                    message: "Merge Conflict Handle Strategy:",
                    type: "rawlist",
                    choices: ["overwrite", "error", "skip", "rename", "backup"],
                    default: "overwrite"
                },
                {
                    name: "repeat",
                    type: "confirm",
                    message: "Add another rule:",
                    default: true
                },
            ]);

            let patterns = from.split(',').map(p => p.trim());
            
            const rule = { match: patterns, to, onConflict: strategy };
            pkg.rules.push(rule)
            if (!repeat) break;
        }

        updateJSON(pkgPath, pkg)

    }

    await writeJSON(pkgPath, pkg);

    success(`Initialized project at: ${projectDir}`);
}