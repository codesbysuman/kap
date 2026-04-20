import path from 'path'

import { PACKAGE_JSON_FILE_NAME } from './constants.js';
import { deepMerge } from './deep-merge.js';
import { readJSON } from './fs.js';
import { fatal } from './log.js';
import { package_json_path, relFromCwd } from './paths.js';
import {  writeFile } from 'fs/promises';

export async function readPackageJSON(relative_to, overwrite) {
    if (overwrite) return readJSON(path.join(relative_to, PACKAGE_JSON_FILE_NAME));
    return await readJSON(package_json_path(relative_to));
}

export async function safeUpdatePackageJSON(newData = {}, relative_to) {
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

export async function updatePackageJSON(newData = {}, relative_to) {
    try {
        const oldData = await readPackageJSON(relative_to);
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
        if (Object.hasOwn(package_json || {}, 'rules')) return 'package';
        if (Object.hasOwn(package_json || {}, 'name')) return 'project';
    } catch {
        return null
    }
}
