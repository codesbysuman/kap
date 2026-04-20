import { homedir } from "os";
import path from "path";

export const registry_json_path = path.resolve(homedir(), '.kap/local-packages/kap.registry.json')
export const registry_path = path.resolve(homedir(), '.kap/local-packages');

export function package_json_path(relative_to = '.'){
    return path.join(process.cwd(),relative_to, 'kap.package.json');
}

export function toAbsolutePath(p) {
    return p
        ? path.resolve(process.cwd(), p)
        : process.cwd();
}


export function absToCwd(p) {
    return path.resolve(process.cwd(), p);
}


export function relFromCwd(p){
    return path.relative(cwd, p);
}