import { deepMerge } from './deep-merge.js';
import { fatal } from './log.js';
import { package_json_path } from './paths.js';
import { readFile, writeFile } from 'fs/promises';

export async function readPackageJSON(relative_to) {
    return JSON.parse(await readFile(package_json_path(relative_to), 'utf-8'));
}

export async function updatePackageJSON(newData = {}, relative_to) {
    let oldData;

    try {
        oldData = await readPackageJSON(relative_to);
    } catch (e) {
        oldData = await writeFile(package_json_path(relative_to), JSON.stringify(newData, null, 2));
        return oldData;
    }

    try {
        const package_json = deepMerge(newData, oldData);
        await writeFile(package_json_path(relative_to), JSON.stringify(package_json, null, 2));
        return package_json;
    } catch (e) {
        fatal(e)
    }
}


export async function kapType(relative_to) {
    try {
        let package_json = await readPackageJSON(relative_to);
        if(Object.hasOwn(package_json || {}, 'rules')) return 'package';
        if (Object.hasOwn(package_json || {}, 'name')) return 'project';
    } catch {
        return null
    }
}
