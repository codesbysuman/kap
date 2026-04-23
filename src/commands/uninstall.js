// lib/commands/uninstall.js
import { unlink, rename, rm } from "fs/promises";
import { fatal, info, success, warn } from "../utils/log.js";
import { readJSON, exist, safeMergeJSON, writeJSON } from "../utils/fs.js";
import { readPackageJSON, updatePackageJSON } from "../utils/package-json.js";
import { findCompatibleVersion } from "../utils/registry-json.js";
import { changes_json_path, package_json_path } from "../utils/paths.js";
/**
 * Uninstalls a package by reverting recorded changes.
 * @param {string} pkg - The package name or name@version
 * @param {Object} options - Command options (e.g., dryRun)
 */
export async function uninstall(pkg, { dryRun = false } = {}) {
    let [name, version] = pkg.split("@");

    try {
        // 1. Validate Project State (Standard check from install.js)
        if (!await exist(package_json_path())) {
            throw new Error(`[kap.package.json not found] Cannot uninstall. Try "kap init"`);
        }

        const package_json = await readPackageJSON();
        const installed = package_json?.installed;

        // 2. Resolve the actual installed version
        // If the user didn't provide a version, we look at what's currently installed.
        const activeVersion = installed?.[name];

        if (!activeVersion) {
            return warn(`[not installed] Package "${name}" is not in your installed list.`);
        }

        // Verify version compatibility if the user explicitly provided a version string
        const compatibleVersion = await findCompatibleVersion({
            name,
            version: version || activeVersion
        });

        if (version && compatibleVersion !== activeVersion) {
            throw new Error(`[version mismatch] You asked to uninstall ${name}@${version}, but version ${activeVersion} is currently installed.`);
        }

        // 3. Load the Changes Manifest
        const allChanges = await readJSON(changes_json_path()) || {};
        const changeKey = `${name}@${compatibleVersion}`;
        const instruction = allChanges[changeKey];

        if (!instruction) {
            throw new Error(`[no logs] No installation records found for ${changeKey}. Manual cleanup required.`);
        }

        // 4. Handle Dry Run
        if (dryRun) {
            info(`🧪 DRY RUN – Reverting ${changeKey}:`);
            instruction.added?.forEach(f => info(`   - Delete: ${f}`));
            instruction.renamed?.forEach(r => info(`   - Restore: ${r.old}`));
            if (instruction.added?.length) info(`Total delete: ${instruction.added?.length}`)
            if (instruction.renamed?.length) info(`Total restore: ${instruction.renamed?.length}`)
            return;
        }

        // 5. Execution Phase (Reverting the Engine's work)

        // Revert Backups (Renamed files)
        if (Array.isArray(instruction.renamed)) {
            for (const entry of instruction.renamed) {
                if (await exist(entry.new)) {
                    await rename(entry.new, entry.old);
                    info(`Reverted: ${entry.old}`);
                }
            }
        }

        // Delete Added Files
        if (Array.isArray(instruction.added)) {
            for (const file of instruction.added) {
                if (await exist(file)) {
                    await unlink(file);
                    success(`delelted ${file}`)
                }
            }
        }

        // 6. Update State (using the same updatePackageJSON utility)
        const newInstalledList = { ...installed };
        delete newInstalledList[name];
        await writeJSON(package_json_path(), { ...package_json, installed: newInstalledList }, { force: true })

        // Clean up the changes file
        delete allChanges[changeKey];
        await writeJSON(changes_json_path(), allChanges, { force: true });
        success(`Package ${changeKey} uninstalled successfully.`);

    } catch (e) {
        console.log(e);

        fatal(e.message || e);
    }
}