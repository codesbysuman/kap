import { safeUpdateJSON } from "./fs.js";
import { changes_json_path } from "./paths.js";

/**
 * Structure:
 * kap.changes.json
 * {
 *   "pkg@version": {
 *      added: [],
 *      renamed: [],
 *      deleted: []
 *   }
 * }
 */
export async function writeChanges({
    pkg,          // { name, version }
    added,
    renamed,
    deleted
}) {
    const key = `${pkg.name}@${pkg.version}`;
    const obj = {};
    obj[key] = {
        added: [],
        renamed: [],
        deleted: []
    }
    const bucket = obj[key];

    // Push safely (only if value exists)
    if (added) bucket.added.push(added);
    if (renamed) bucket.renamed.push(renamed);
    if (deleted) bucket.deleted.push(deleted);
    await safeUpdateChangesJSON(obj)
}

export async function safeUpdateChangesJSON(newData = {}, p) {
    return await safeUpdateJSON(newData, changes_json_path(p));
}