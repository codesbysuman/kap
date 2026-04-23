import { fatal, blue, green } from "../utils/log.js";
import { readPackageJSON } from "../utils/package-json.js";
import { absPath } from "../utils/paths.js";

export async function list(cwd = process.cwd()) {
    cwd = absPath(cwd);
   try {
      const package_json = await readPackageJSON(cwd);
      if (!package_json.installed) return blue('[empty] No packages installed yet.');
      green('Installed packages list')
      blue(Object.entries(package_json.installed).map(p => p.join('@')).join('\n'));
   } catch (e) {
      if (e.code === 'ENOENT') fatal(`[missing kap.package.json] not listed packages. Try "kap init ${cwd} --package" first`);
      fatal(e.message);
   }
}