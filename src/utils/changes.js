import { CHANGES_FILE_NAME } from "./constants.js";
import { readJSON } from "./fs.js";
import { writeJSON } from "./json.js";
import { fatal } from "./log.js";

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

    let json = {};

    // Load existing file safely
    try {
        json = await readJSON(CHANGES_FILE_NAME);
    } catch (e) {
        // File might not exist → initialize fresh
        
    }

    if(!json) json = {}

    // Ensure package bucket exists
    if (!json[key]) {
        json[key] = {
            added: [],
            renamed: [],
            deleted: []
        };
    }

    const bucket = json[key];

    // Push safely (only if value exists)
    if (added) bucket.added.push(added);
    if (renamed) bucket.renamed.push(renamed);
    if (deleted) bucket.deleted.push(deleted);

    // Write back
    try {
        await writeJSON(CHANGES_FILE_NAME, json);
    } catch (e) {
        fatal(e);
    }
}