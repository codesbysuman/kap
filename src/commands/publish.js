import inquirer from "inquirer";
import { copy, ensureDir, exist } from "../utils/fs.js";
import { fatal, forceExit, success, warn } from "../utils/log.js";
import { safeKapType, readPackageJSON } from "../utils/package-json.js";
import { absPath } from "../utils/paths.js";
import { build_package_dest_in_registry, safeReadRegistryJSON, updateRegistryJSON } from "../utils/registry-json.js";
import semver from "semver";

export async function publish(tdir = '.', { local: isLocal }) {
    let package_json;
    try {
        package_json = await readPackageJSON(tdir);
    } catch (e) {
        if (e.code === 'ENOENT') fatal(`[kap.package.json not found] package not published. Try kap init`);
    }
    const { name, version } = package_json;
    const type = await safeKapType(tdir);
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
        try {

            let { version_tags } = await inquirer.prompt([{
                name: 'version_tags',
                type: 'input',
                message: 'Enter version tag(s)',
                default: 'alpha, beta'
            }]);

            version_tags = version_tags.split(',').map(t => t.trim())

            if (Array.isArray(version_tags)) {
                version_tags.forEach(t => {
                    if (!semver.valid(t)) kap_package[t] = version;
                    else warn(`[tag is semver] ${t} is skipped`)
                })
            }

            const dest = build_package_dest_in_registry({ name, version })
            if (!await exist(dest)) await ensureDir(dest);
            await copy(absPath(tdir), dest);

            await updateRegistryJSON(registry_json);

            success(`package ${name}@${version} published`);
        } catch (e) {
            fatal(`[${e}] package ${name}@${version} not published`);
            forceExit(e);
        }
    } else {
        warn(`[no global registry] package ${name}@${version} not published. Use --local or -l`);
    }
}