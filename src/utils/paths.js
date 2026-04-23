import { homedir } from "os";
import path from "path";

export const registry_json_path = path.resolve(homedir(), '.kap/local-packages/kap.registry.json')
export const registry_path = path.resolve(homedir(), '.kap/local-packages');
export function package_json_path(cwd = process.cwd()) {
    return path.resolve(cwd, 'kap.package.json');
}

export function changes_json_path(p = process.cwd()) {
    return path.resolve(p, 'kap.changes.json');
}


export function absPath(p) {
    return path.resolve(p)
}