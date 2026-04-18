import {
    LOCAL_PACKAGE_REGISTRY,
    LOCAL_PACKAGE_REGISTRY_ENTRY,
    PACKAGE_JSON_FILE_NAME
} from "../utils/constants.js";

import { copy, ensureDir, exist, readJSON } from "../utils/fs.js";
import { writeJSON } from "../utils/json.js";
import { fatal, success, warn } from "../utils/log.js";
import { toAbsolutePath } from "../utils/paths.js";
import path from "path";

export async function publish(tdir, options) {
    const targetPackageDir = toAbsolutePath(tdir);
    const { local: isLocal } = options;

    const pkgPath = path.join(targetPackageDir, PACKAGE_JSON_FILE_NAME);
    const pkg = await readJSON(pkgPath);

    if (!pkg) fatal("kap.package.json not found. Try running kap init");

    if (isLocal) {
        // Ensure registry folder exists
        if (!(await exist(LOCAL_PACKAGE_REGISTRY))) {
            await ensureDir(LOCAL_PACKAGE_REGISTRY);
        }

        // Ensure registry file exists
        let registry;
        try {
            registry = await readJSON(LOCAL_PACKAGE_REGISTRY_ENTRY);
        } catch (e) {
            fatal(e)
        }

        if (!registry) {
            warn(`${LOCAL_PACKAGE_REGISTRY_ENTRY} not found. Creating it...`);
            registry = {};
            await writeJSON(LOCAL_PACKAGE_REGISTRY_ENTRY, registry);
        }

        const existing = registry[pkg.name];

        if (existing) {
            if (!Array.isArray(existing.versions)) {
                existing.versions = [];
            }

            // FIX: use pkg.version (not pkg.versions)
            if (existing.versions.includes(pkg.version)) {
                fatal("Version already exists in the local registry.");
            }

            existing.versions.push(pkg.version);
        } else {
            registry[pkg.name] = {
                versions: [pkg.version],
            };
        }

        await writeJSON(LOCAL_PACKAGE_REGISTRY_ENTRY, registry);
        const dest = path.join(LOCAL_PACKAGE_REGISTRY, pkg.name, pkg.version);

        try {
            await ensureDir(dest);
            await copy(targetPackageDir, dest);
            success("Package published successfully!")
        } catch (e) {
            fatal("Package published faild!")
        }
    }
}