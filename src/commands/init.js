import { basename, ensureDir, safeIsFile } from "../utils/fs.js";
import { blue, fatal, success, warn } from "../utils/log.js";
import { safeKapType, safeMergePackageJSON } from "../utils/package-json.js";
import { absPath as toAbsPath } from "../utils/paths.js";
import { ask, askRule } from "../utils/prompt.js";

export async function init(cwd = process.cwd(), { package: isPackageInit }) {
    cwd = toAbsPath(cwd);
    const type = await safeKapType(cwd); //never throws
    if (await safeIsFile(cwd)) fatal(`[expected dir] ${cwd} is a file. Didn't initialised. Use valid path.`);

    try {
        await ensureDir(cwd);
    } catch (e) {
        fatal(e.message)
    }


    let input = {};
    if (!type) input = await ask([
        {
            name: "name",
            message: "Package Name:",
            default: basename(cwd)
        },
        {
            name: "version",
            message: "Version:",
            default: "1.0.0"
        },
    ]);

    else if (type === 'project' && !isPackageInit) return warn("[project detected] already initialised");
    else if (type === 'package') return warn("[package detected] already initialised");


    if (isPackageInit) {
        blue("Set instructions for package to make it installable");
        input.rules = [];
        while (true) {
            const { match, to, onConflict, repeat } = await askRule({}, { confirm: 'Add another rule?:'});
            let patterns = match.split(',').map(p => p.trim());

            input.rules.push({ match: patterns, to, onConflict });
            if (!repeat) break
        }
    }

    await safeMergePackageJSON(input, cwd);
    success(`Initialized project at: ${cwd}`);
}