import { LOCAL_PACKAGE_REGISTRY, LOCAL_PACKAGE_REGISTRY_ENTRY, PACKAGE_JSON_FILE_NAME } from "../utils/constants.js";
import { ensureDir, readJSON } from "../utils/fs.js";
import { writeJSON } from "../utils/json.js";
import { fatal, info, pretty, success, error, warn} from "../utils/log.js";
import { toAbsolutePath } from "../utils/paths.js";
import path from "path";

export async function publish(tdir, options) {
    const targetPackageDir = toAbsolutePath(tdir);
    const { local: isLocal } = options;

    info(LOCAL_PACKAGE_REGISTRY_ENTRY);

    const pkgPath = path.join(targetPackageDir, PACKAGE_JSON_FILE_NAME);
    const pkg = await readJSON(pkgPath);

    if (!pkg) fatal("kap.package.json not found. Try running kap init");

    if (isLocal) {
        await ensureDir(LOCAL_PACKAGE_REGISTRY);
        let json = await readJSON(LOCAL_PACKAGE_REGISTRY_ENTRY);
        if(!json){
            warn(`${LOCAL_PACKAGE_REGISTRY_ENTRY} not found. Creating ${LOCAL_PACKAGE_REGISTRY_ENTRY}...`);
            await writeJSON(LOCAL_PACKAGE_REGISTRY_ENTRY, {})
        }

        json = await readJSON(LOCAL_PACKAGE_REGISTRY_ENTRY);
        success(pretty(json))
    }
}