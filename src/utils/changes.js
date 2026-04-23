import { readJSON, safeMergeJSON } from "./fs.js";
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
    await safeMergeChangesJSON(obj)
}

export async function safeMergeChangesJSON(newData = {}, p) {
    return await safeMergeJSON(newData, changes_json_path(p));
}

export async function readChangesJSON(cwd = process.cwd()) {
    return await readJSON(changes_json_path(cwd));
}