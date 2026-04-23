import { deepMerge } from './deep-merge.js';
import { exist, readJSON, safeMergeJSON } from './fs.js';
import { fatal } from './log.js';
import { package_json_path } from './paths.js';
import { writeFile } from 'fs/promises';

export async function packageJSONExist(cwd = process.cwd()) {
    try {
        return await exist(package_json_path(cwd))
    } catch (e) {
        return null
    }

}

export async function readPackageJSON(p) {
    return await readJSON(package_json_path(p));
}

export async function safeMergePackageJSON(newData = {}, p) {
    return await safeMergeJSON(newData, package_json_path(p))
}

export async function updatePackageJSON(newData = {}, p = process.cwd()) {
    try {
        const oldData = await readPackageJSON(p);
        const package_json = deepMerge(oldData, newData);

        await writeFile(package_json_path(p), JSON.stringify(package_json, null, 2));
        return package_json;
    } catch (e) {
        fatal(e)
    }
}


export async function safeKapType(p) {
    try {
        let package_json = await readPackageJSON(p);
        if (Object.hasOwn(package_json || {}, 'rules')) return 'package';
        if (Object.hasOwn(package_json || {}, 'name')) return 'project';
    } catch {
        return null
    }
}
