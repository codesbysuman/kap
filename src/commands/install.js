import { fatal, success, warn } from "../utils/log.js";
import { planCopyOperations, runKapCopyEngine } from "../core/engine.js";
import { build_package_dest_in_registry, findCompatibleVersion, safeReadRegistryJSON } from "../utils/registry-json.js";
import { readPackageJSON, updatePackageJSON } from "../utils/package-json.js";
import { exist } from "../utils/fs.js";
import { package_json_path } from "../utils/paths.js";

export async function install(pkg, { local, dryRun }) {
    let [name, version] = pkg.split("@");
    version = version || 'latest';

    if (!local) return warn(`[no global registry] package ${name}@${version} not installed. Try kap install ${name}@${version} --local`);

    try {
        let comaptibleVersion = await findCompatibleVersion({ name, version });
        if (!await exist(package_json_path())) throw new Error(`[kap.package.json not found] package ${name}@${version} not installed. Try kap init`)
        const package_json = await readPackageJSON();
        const installed = package_json?.installed;
        if(installed){
            if (installed?.[name] === comaptibleVersion) throw new Error(`[version exist] package ${name}@${version} not installed`);
        }
        const registry_json = await safeReadRegistryJSON();
        if (!registry_json?.[name]) throw new Error(`Package ${pkg} not found in local registry`)

        if (!comaptibleVersion) throw new Error(`[version not found] package ${name}@${version} not installed`);

        const source_package_path = build_package_dest_in_registry({ name, version: comaptibleVersion });
        
        
        const source_package_json = await readPackageJSON(source_package_path);
        const { rules } = source_package_json;

        if(!rules) throw new Error(`[invalid package] package ${name}@${version} not installed`);

        const plan = await planCopyOperations({ rules, root: source_package_path, pkg: {name, version: comaptibleVersion}});
        await runKapCopyEngine({ plan, dryRun, pkg: { name, version: comaptibleVersion }})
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