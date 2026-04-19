import { error, fatal } from "./log.js";
import { mkdir, access, readFile, cp, writeFile } from "fs/promises";
export async function ensureDir(dir) {
    await mkdir(dir, { recursive: true })
}

export async function readJSON(path) {
    try{
        const content = await readFile(path, "utf-8");
        return JSON.parse(content);
    }catch(err){
        if(err.code === "ENOENT") return null;
        throw new Error(err)
    }
}

export async function exist(path) {
    try{
        await access(path);
        return true;
    }catch(e){
        return false;
    }
}

export async function copy(source, dest){
    try{
        await cp(source, dest, { recursive: true })
    }catch(e){
        error(e)
    }
}