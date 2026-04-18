import { runKapCopyEngine } from "../core/engine.js";
import { LOCAL_PACKAGE_REGISTRY, PACKAGE_JSON_FILE_NAME } from "../utils/constants.js";
import { readJSON } from "../utils/fs.js";
import { updateJSON } from "../utils/json.js";
import { fatal, info, success, warn } from "../utils/log.js";
import path from 'path';
export async function uninstall(pkg) {
    warn('not implemented yet');
    let dryRun;

    if (!pkg) return warn('global registry not implemented yet');
    const [name, version] = pkg.split("@");

    try {
        const pkgJson = await readJSON(path.join(process.cwd(), PACKAGE_JSON_FILE_NAME))
        if (!pkgJson) fatal(`${PACKAGE_JSON_FILE_NAME} not found. Try kap init`);
        if (!pkgJson.installed) return info('No packages installed yet.');

        if (!pkgJson.installed[name]) return info(`${pkg} is not installed yet.`);

        const sourceDir = path.join(LOCAL_PACKAGE_REGISTRY, name, pkgJson.installed[name]);
        const sourcePkgJson = await readJSON(path.join(sourceDir, PACKAGE_JSON_FILE_NAME));

        if (!sourcePkgJson.rules) throw new Error("Package missing rules!");

        runKapCopyEngine({ rules: sourcePkgJson.rules, root: sourceDir, dryRun,uninstall: true });
        if (dryRun) return;

        if (!Object.hasOwn(pkgJson, "installed")) pkgJson.installed = {};
        delete pkgJson.installed[name]
        await updateJSON(path.join(process.cwd(), PACKAGE_JSON_FILE_NAME), pkgJson);
        success(`${pkg} uninstalled!`)
    } catch (e) {
        fatal(e)
    }

}