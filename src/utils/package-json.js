import { PACKAGE_JSON_FILE_NAME } from './constants.js';
import { deepMerge } from './deep-merge.js';
import { readJSON } from './fs.js';
import { fatal } from './log.js';
import { package_json_path } from './paths.js';
import {  writeFile } from 'fs/promises';

export async function readPackageJSON(p) {
    return await readJSON(package_json_path(p));
}

export async function safeUpdatePackageJSON(newData = {}, p) {
    let oldData;

    try {
        oldData = await readPackageJSON(p);
    } catch (e) {
        oldData = await writeFile(package_json_path(p), JSON.stringify(newData, null, 2));
        return oldData;
    }

    try {
        const package_json = deepMerge(newData, oldData);
        await writeFile(package_json_path(p), JSON.stringify(package_json, null, 2));
        return package_json;
    } catch (e) {
        fatal(e)
    }
}

export async function updatePackageJSON(newData = {}, p = '.') {
    try {
        const oldData = await readPackageJSON(p);
        const package_json = deepMerge(newData, oldData);
        await writeFile(package_json_path(p), JSON.stringify(package_json, null, 2));
        return package_json;
    } catch (e) {
        fatal(e)
    }
}


export async function kapType(p) {
    try {
        let package_json = await readPackageJSON(p);
        if (Object.hasOwn(package_json || {}, 'rules')) return 'package';
        if (Object.hasOwn(package_json || {}, 'name')) return 'project';
    } catch {
        return null
    }
}
