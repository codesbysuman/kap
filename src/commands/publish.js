import { copy, ensureDir } from "../utils/fs.js";
import { error, fatal, success } from "../utils/log.js";
import { readPackageJSON } from "../utils/package-json.js";
import { absToCwd } from "../utils/paths.js";
import { build_package_dest_in_registry, safeReadRegistryJSON, updateRegistryJSON } from "../utils/registry-json.js";

export async function publish(tdir = '.', { local: isLocal }) {
    const { name, version } = await readPackageJSON(tdir);
    const registry_json = await safeReadRegistryJSON();

    if (isLocal) {
        registry_json[name] = registry_json?.[name] || { versions: []};
        const kap_package = registry_json[name];

        kap_package.versions = kap_package?.versions || [];
        if (kap_package.versions.includes(version)) {
            fatal(`[version exist] package ${name}@${version} not published`);
        }
        kap_package.versions.push(version);
        try {
            const dest = build_package_dest_in_registry({ name, version })
            await ensureDir(dest);
            await copy(absToCwd(tdir), dest);

            await updateRegistryJSON(registry_json);
            
            success(`package ${name}@${version} published`);
        } catch (e) {
            console.log(e);
            error(`[${e}] package ${name}@${version} not published`);
        }
    }
}