import { rename, unlink } from "fs/promises";
import { CHANGES_FILE_NAME, LOCAL_PACKAGE_REGISTRY, PACKAGE_JSON_FILE_NAME } from "../utils/constants.js";
import { readJSON } from "../utils/fs.js";
import { writeJSON } from "../utils/json.js";
import { error, fatal, info, success, warn } from "../utils/log.js";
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
        const changes = await readJSON(CHANGES_FILE_NAME);
        if(!changes) return fatal(`Uninstallation unsuccessful as no ${CHANGES_FILE_NAME} found.`);
        if (!changes?.[pkg]) return fatal(`Uninstallation unsuccessful as no instruction found for ${pkg}.`);

        const instruction = changes[pkg];
        if (Array.isArray(instruction.added)){
            
           for(const file of instruction.added){
            await unlink(file)
           }
        }
        //instruction.deleted.forEach(async f => await rm(f));
        if(Array.isArray(instruction.renamed)) await instruction.renamed.forEach(async obj => await rename(obj.new, obj.old));

        if (!Object.hasOwn(pkgJson, "installed")) pkgJson.installed = {};
        delete pkgJson.installed[name]
        await writeJSON(path.join(process.cwd(), PACKAGE_JSON_FILE_NAME), pkgJson);
        delete changes[pkg];
        await writeJSON(CHANGES_FILE_NAME, changes)
        success(`${pkg} uninstalled!`)
    } catch (e) {
        fatal(e)
    }

}