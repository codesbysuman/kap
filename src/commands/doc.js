import { readChangesJSON } from "../utils/changes.js";
import { readJSON } from "../utils/fs.js";
import { warn } from "../utils/log.js";
import { readPackageJSON } from "../utils/package-json.js";
import { absPath, changes_json_path } from "../utils/paths.js";

export async function doc(cwd = process.cwd()) {
    cwd = absPath(cwd);

    let package_json, changes_json;
    try{
        package_json = await readPackageJSON(cwd);
    }catch (e){
        const is_syntax_error = e instanceof SyntaxError;
        if(is_syntax_error) warn(`[invalid] kap.package.json is inavlid`);

    }

    try {
        changes_json = await readChangesJSON(cwd);
    } catch (e) {
        const is_syntax_error = e instanceof SyntaxError;
        if (is_syntax_error) warn(`[invalid] kap.changes.json is inavlid`);
    }


}