import { writeFile } from "fs/promises";
import { ensureDir, readJSON } from "./fs.js";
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
        const json = await readJSON(registry_json_path);
        return json;
    } catch {
        await ensureRegistryJSON();
        await safeReadRegistryJSON();
    }
}

async function ensureRegistryJSON() {
    await ensureDir(registry_path);
    await writeFile(registry_json_path, {})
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

        console.log(version);
        

        if(!semver.valid(version)) return kap_package?.[version] || null;
        else return semver.maxSatisfying(versions, version);
    } catch(e) {
        fatal(e)
    }
}

export function build_package_dest_in_registry({ name, version }) {
    return path.join(registry_path, name, version);
}