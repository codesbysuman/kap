import { error, fatal, pretty } from "./log.js";
import { mkdir, access, readFile, cp, writeFile } from "fs/promises";
import { relFromCwd } from "./paths.js";
export async function ensureDir(dir) {
    await mkdir(dir, { recursive: true })
}

export async function readJSON(p) {
    try {
        let data = await readFile(p, 'utf-8');
        return JSON.parse(data);
    } catch (e) {
        if (e.code === 'ENOENT') {
            const err = new Error(`${relFromCwd(p)}`);
            err.code = e.code;
            throw err;
        }
        if (e instanceof SyntaxError) throw new Error(`Invalid JSON in ${relFromCwd(p)}`);
    }
}

export async function writeJSON(p, data, { force = false} = {}) {
    try {
        if(await exist(p) && !force){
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