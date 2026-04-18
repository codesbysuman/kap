import { PACKAGE_JSON_FILE_NAME } from "../utils/constants.js";
import { readJSON } from "../utils/fs.js";
import path from "path";
import { fatal, info, success, blue, green } from "../utils/log.js";

export async function list(pkg){
   try{
    const pkgJson = await readJSON(path.join(process.cwd(), PACKAGE_JSON_FILE_NAME));
    if (!pkgJson) fatal(`${PACKAGE_JSON_FILE_NAME} not found. Try kap init`);
    if(!pkgJson.installed) return info('No packages installed yet.');
    green('Installed packages list')
    blue(Object.entries(pkgJson.installed).map(p=> p.join('@')).join('\n'));
   }catch(e){
    fatal(e)
   }
}