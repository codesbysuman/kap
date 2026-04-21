import { rename, unlink } from "fs/promises";
import { CHANGES_FILE_NAME, PACKAGE_JSON_FILE_NAME } from "../utils/constants.js";
import { readJSON, writeJSON } from "../utils/fs.js";
import { fatal, info, success, warn } from "../utils/log.js";
import path from 'path';
import { findCompatibleVersion } from "../utils/registry-json.js";
export async function uninstall(pkg) {
    warn('not implemented yet');
    let dryRun;

    if (!pkg) return warn('global registry not implemented yet');
    let [name, version] = pkg.split("@");
    version = await findCompatibleVersion(version || 'latest');


    try {
        const pkgJson = await readJSON(path.join(process.cwd(), PACKAGE_JSON_FILE_NAME))
        if (!pkgJson) fatal(`[${PACKAGE_JSON_FILE_NAME} not found] package ${name}@${version} not uninstalled. Try kap init`);
        if (!pkgJson.installed) return info(`[none installed] package ${name}@${version} not uninstalled`);

        if (!pkgJson.installed[name]) return info(`[not installed] package ${name}@${version} not uninstalled`);
        const changes = await readJSON(CHANGES_FILE_NAME);
        if (!changes) return fatal(`[${CHANGES_FILE_NAME} not found] package ${name}@${version} not uninstalled`);
        if (!changes?.[`${name}@${version}`]) return fatal(`[instruction not found] package ${name}@${version} not uninstalled`);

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
        success(`package ${name}@${version} uninstalled`)
    } catch (e) {
        fatal(e)
    }

}