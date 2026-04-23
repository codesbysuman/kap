import semver from "semver";
import { copy, ensureDir } from "../utils/fs.js";
import { fatal, success, warn } from "../utils/log.js";
import { safeKapType, readPackageJSON } from "../utils/package-json.js";
import { absPath } from "../utils/paths.js";
import { build_package_dest_in_registry, safeReadRegistryJSON, updateRegistryJSON } from "../utils/registry-json.js";
import { ask } from "../utils/prompt.js";

export async function publish(cwd = process.cwd(), { local: isLocal }) {
    cwd = absPath(cwd);
    let package_json;
    try {
        package_json = await readPackageJSON(cwd);
    } catch (e) {
        if (e.code === 'ENOENT') fatal(`[kap.package.json not found] package not published. Try kap init`);
    }
    const { name, version } = package_json;
    const type = await safeKapType(cwd);
    if (type !== 'package') fatal(`[package not detected] package ${name}@${version} not published. Try kap init --package`)
    const registry_json = await safeReadRegistryJSON();

    if (isLocal) {
        registry_json[name] = registry_json?.[name] || { versions: [] };
        const kap_package = registry_json[name];

        kap_package.versions = kap_package?.versions || [];
        if (kap_package.versions.includes(version)) {
            fatal(`[version exist] package ${name}@${version} not published`);
        }
        kap_package.versions.push(version);

        let { version_tags } = await ask([{
            name: 'version_tags',
            type: 'input',
            message: 'Enter version tag(s)',
            default: 'latest'
        }]);

        version_tags = version_tags.split(',').map(t => t.trim())

        if (Array.isArray(version_tags)) {
            version_tags.forEach(t => {
                if (!semver.valid(t)) kap_package[t] = version;
                else warn(`[tag is semver] ${t} is skipped`)
            })
        }
        const dest = build_package_dest_in_registry({ name, version })

        try {
            await ensureDir(dest);
            await copy(absPath(cwd), dest);
            await updateRegistryJSON(registry_json);

            success(`package ${name}@${version} published`);
        } catch (e) {
            fatal(`[${e.message}] package ${name}@${version} not published`);
        }
    } else {
        warn(`[no global registry] package ${name}@${version} not published. Use --local or -l`);
    }
}