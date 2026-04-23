import { deepMerge } from "./deep-merge.js";
import { error, fatal } from "./log.js";
import { mkdir, access, readFile, cp, writeFile, stat } from "fs/promises";
import path from 'path';

export async function ensureDir(dir) {
    await mkdir(dir, { recursive: true })
}

export async function readJSON(p) {
    let data = await readFile(p, 'utf-8');
    return JSON.parse(data);
}

export async function writeJSON(p, data, { force = false } = {}) {
    try {
        if (await exist(p) && !force) {
            const err = new Error('File already exists');
            err.code = 'EEXIST';
            throw err;

        }
        const json = JSON.stringify(data, null, 2);
        await writeFile(p, json);
    } catch (e) {
        if (e.code !== 'ENOENT') throw e;
        if (e instanceof SyntaxError) throw new Error(`Invalid JSON ${json}`)
    }
}

export async function safeMergeJSON(newData = {}, p) {
    let oldData;

    try {
        oldData = await readJSON(p);
    } catch (e) {
        oldData = await writeFile(p, JSON.stringify(newData, null, 2));
        return oldData;
    }

    try {
        const json = deepMerge(newData, oldData);
        await writeFile(p, JSON.stringify(json, null, 2));
        return json;
    } catch (e) {
        fatal(e)
    }
}


export async function exist(path) {
    try {
        await access(path);
        return true;
    } catch (e) {
        return false;
    }
}

export async function copy(source, dest) {
    try {
        await cp(source, dest, { recursive: true })
    } catch (e) {
        error(e)
    }
}

export async function safeIsFile(_path) {
    try {
        return (await stat(_path)).isFile();
    } catch (e) {
        return null;
    }
}

export async function basename(_path) {
    return path.basename(_path);
}