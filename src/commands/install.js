import semver from "semver";
import { fatal, success, warn } from "../utils/log.js";
import { readJSON } from "../utils/fs.js";
import { LOCAL_PACKAGE_REGISTRY, LOCAL_PACKAGE_REGISTRY_ENTRY, PACKAGE_JSON_FILE_NAME } from "../utils/constants.js";
import { runKapCopyEngine } from "../core/engine.js";
import path from 'path';
import { updateJSON, writeJSON } from "../utils/json.js";

export async function install(pkg, option) {
    const { local, dryRun } = option;
    
    if (!pkg || !local) return warn('global registry not implemented yet');
    const [name, version] = pkg.split("@");
    let comaptibleVersion;

    try {
        const registry = await readJSON(LOCAL_PACKAGE_REGISTRY_ENTRY);
        if (!Object.hasOwn(registry, name)) throw new Error(`Package ${pkg} not found in local registry`)
        const versions = registry[name].versions;

        for (let i = 0; i < versions.length; i++) {
            let res = semver.satisfies(versions[i], version);
            if (res) {
                comaptibleVersion = versions[i];
                break;
            }
        }

        if (!comaptibleVersion) throw new Error(`No compatible version found in local registry for ${pkg}`);

        const sourceDir = path.join(LOCAL_PACKAGE_REGISTRY, name, comaptibleVersion);
        const sourcePkgJson = await readJSON(path.join(sourceDir, PACKAGE_JSON_FILE_NAME));

        if(!sourcePkgJson.rules) throw new Error("Package missing rules!");

        runKapCopyEngine({ rules: sourcePkgJson.rules, root: sourceDir, dryRun, pkg: {name, version} });
        if(dryRun) return;
        const pkgJson = await readJSON(path.join(process.cwd(), PACKAGE_JSON_FILE_NAME));
        if(!Object.hasOwn(pkgJson, "installed")) pkgJson.installed = {};
        pkgJson.installed = {
            ...pkgJson.installed,
            [name]: comaptibleVersion
        }

        await writeJSON(path.join(process.cwd(), PACKAGE_JSON_FILE_NAME), pkgJson);
        success(`Succesfully Intsalled ${pkg}!`)
    } catch (e) {
        fatal(e)
    }
}