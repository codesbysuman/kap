import path from "path";

export function toAbsolutePath(p) {
    return p
        ? path.resolve(process.cwd(), p)
        : process.cwd();
}