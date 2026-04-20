import { copy, ensureDir } from "../utils/fs.js";
import { fatal, success, warn } from "../utils/log.js";
import { readPackageJSON } from "../utils/package-json.js";
import { absToCwd } from "../utils/paths.js";
import { build_package_dest_in_registry, safeReadRegistryJSON, updateRegistryJSON } from "../utils/registry-json.js";

export async function publish(tdir = '.', { local: isLocal }) {
    let package_json;
    try {
        package_json = await readPackageJSON(tdir);
    } catch (e) {
        if (e.code === 'ENOENT') fatal(`[kap.package.json not found] package not published. Try kap init`);
    }
    const { name, version } = package_json;
    const registry_json = await safeReadRegistryJSON();

    if (isLocal) {
        registry_json[name] = registry_json?.[name] || { versions: [] };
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
            fatal(`[${e}] package ${name}@${version} not published`);
        }
    } else {
        warn(`[no global registry] package ${name}@${version} not published. Use --local or -l`);
    }
}