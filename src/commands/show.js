import { safeIsFile } from "../utils/fs.js";
import { blue, fatal, green, pretty, success } from "../utils/log.js";
import { readPackageJSON } from "../utils/package-json.js";
import { absPath } from "../utils/paths.js";

export async function show(cwd = process.cwd()) {
    cwd = absPath(cwd);
    if (await safeIsFile(cwd)) fatal(`[expected dir] Didn't printed preview. Try "kap init" first`)
    try{
        const package_json = await readPackageJSON(cwd);
        blue(`kap.package.json (preview):`);
        green(pretty(package_json));
    }catch(e){
        if (e.code === 'ENOENT') fatal(`[missing kap.package.json] Didn't printed preview. Try "kap init ${cwd}" first`);
        fatal(e.message);
    }
}