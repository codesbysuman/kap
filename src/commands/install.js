import { fatal, success, warn } from "../utils/log.js";
import { runKapCopyEngine } from "../core/engine.js";
import { build_package_dest_in_registry, findCompatibleVersion, safeReadRegistryJSON } from "../utils/registry-json.js";
import { readPackageJSON, updatePackageJSON } from "../utils/package-json.js";

export async function install(pkg, { local, dryRun }) {
    if (!local) return warn(`[no global registry] package ${pkg} not installed`);
    let [name, version] = pkg.split("@");
    version = version || 'latest';
    
    const registry_json = await safeReadRegistryJSON();
    let comaptibleVersion = await findCompatibleVersion({ name, version });

    try {
        if (!registry_json?.[name]) throw new Error(`Package ${pkg} not found in local registry`)

        if (!comaptibleVersion) throw new Error(`[version not found] package ${name}@${version} not installed`);

        const source_package_path = build_package_dest_in_registry({ name, version: comaptibleVersion });
        
        
        const source_package_json = await readPackageJSON(source_package_path);
        const { rules } = source_package_json;

        if(!rules) throw new Error(`[invalid package] package ${name}@${version} not installed`);

        await runKapCopyEngine({ rules, root: source_package_path, dryRun, pkg: {name, version: comaptibleVersion} });
        if(dryRun) return;
        await updatePackageJSON({
            installed: {
                [name]: comaptibleVersion
            }
        })
        success(`package ${name}@${version} installed`)
    } catch (e) {
        fatal(e)
        
    }
}