import path from "path";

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
