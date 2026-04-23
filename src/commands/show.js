import { safeIsFile } from "../utils/fs.js";
import { fatal, pretty, success } from "../utils/log.js";
import { readPackageJSON } from "../utils/package-json.js";

export async function show(cwd = process.cwd()) {
    if (await safeIsFile(cwd)) fatal(`[expected dir] Didn't printed preview. Try "kap init" first`)
    try{
        const package_json = await readPackageJSON(cwd);
        success(pretty(package_json));
    }catch(e){
        if(e.code === 'ENOENT') fatal(`[no kap.package.json] Didn't printed preview. Try "kap init" first`)
    }
}