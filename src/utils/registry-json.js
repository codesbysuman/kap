import { writeFile } from "fs/promises";
import { ensureDir, exist, readJSON, writeJSON } from "./fs.js";
import { registry_json_path, registry_path } from "./paths.js";
import path from 'path';
import { fatal } from "./log.js";
import { deepMerge } from "./deep-merge.js";
import semver from "semver";

export async function readRegistryJSON() {
    return await readJSON(registry_json_path);
}

export async function safeReadRegistryJSON() {
    try {
        if (!await exist(registry_json_path)) await ensureRegistryJSON();
        const json = await readJSON(registry_json_path);
        return json;
    } catch(e) {
        fatal(e)
    }
}

async function ensureRegistryJSON() {
    await ensureDir(registry_path);
    await writeJSON(registry_json_path, {})
}

export async function updateRegistryJSON(newData = {}) {
    try {
        const oldData = await safeReadRegistryJSON();
        const registry_json = deepMerge(oldData || {}, newData);
        await writeFile(registry_json_path, JSON.stringify(registry_json, null, 2));
        return registry_json;
    } catch (e) {
        fatal(e);


    }
}

export async function findCompatibleVersion({ name, version }) {
    try {
        const registry_json = await safeReadRegistryJSON();
        const kap_package = registry_json?.[name];
        if(!kap_package) return null;
        const versions = kap_package?.versions;
        if(!versions) return null;

        if(!semver.valid(version)) return kap_package?.[version] || null;
        else return semver.maxSatisfying(versions, version);
    } catch(e) {
        fatal(e)
    }
}

export function build_package_dest_in_registry({ name, version }) {
    return path.resolve(registry_path, name, version);
}