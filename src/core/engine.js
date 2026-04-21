// lib/copy-engine.js
import fs from 'fs/promises';
import path from 'path';
import fg from 'fast-glob';
import { blue, green, info, success, warn } from '../utils/log.js';
import { LOCAL_PACKAGE_REGISTRY } from '../utils/constants.js';
import { writeChanges } from '../utils/changes.js';
import { registry_path } from '../utils/paths.js';
import { build_package_dest_in_registry } from '../utils/registry-json.js';

/**
 * @typedef {Object} Rule
 * @property {string|string[]} match - Glob pattern(s)
 * @property {string} to - Destination directory or file
 * @property {'overwrite'|'skip'|'error'|'backup'} [onConflict='overwrite']
 */

/**
 * Plan copy operations (PURE: no filesystem writes)
 * @returns {Promise<{operations: Array, conflicts: Array}>}
 */
export async function planCopyOperations({ rules, root = process.cwd(), pkg = {} }) {
    const operations = [];
    const conflicts = [];

    for (const rule of rules) {
        // 1. Identify the static base of the glob to preserve sub-directory structures
        const basePattern = Array.isArray(rule.match)
            ? rule.match.find(m => !m.startsWith('!'))
            : rule.match;

        const globBase = getBase(basePattern);

        const files = await fg(rule.match, {
            cwd: root,
            dot: true,
            absolute: true,
        });

        if (files.length === 0) {
            warn(`[no match] No files matched pattern: ${rule.match}`);
            continue;
        }

        // 2. Validate if destination is a file vs directory
        const destIsFile = path.extname(rule.to) !== '' && !rule.to.endsWith(path.sep);
        if (files.length > 1 && destIsFile) {
            throw new Error(
                `[invalid operation] Rule "${rule.match}" → "${rule.to}": Multiple files matched but destination is a single file.`
            );
        }

        for (const src of files) {
            // 3. Calculate destination path
            // We find the relative path from the glob's base to the actual file found
            const relativeToGlobBase = path.relative(path.join(root, globBase), src);
            const dest = destIsFile
                ? path.resolve(process.cwd(), rule.to)
                : path.resolve(process.cwd(), rule.to, relativeToGlobBase);

            const exists = await fileExists(dest);
            const action = determineAction(rule, exists);

            const operation = {
                src,
                dest,
                exists,
                action,
                pkgName: pkg.name,
                pkgVersion: pkg.version
            };

            operations.push(operation);
            if (exists && action !== 'skip') {
                conflicts.push(operation);
            }
        }
    }

    return { operations, conflicts, total: operations.length };
}

/**
 * Execute copy operations (Side-effects)
 */
export async function runKapCopyEngine({ plan, dryRun = false, pkg }) {
    if (dryRun) {
        green('🧪 DRY RUN – no files will be changed.\n');
        
        for (const op of plan.operations) {
            const status = op.exists ? `[${op.action.toUpperCase()}]` : '[NEW]';
            info(`   ....${path.relative(build_package_dest_in_registry(pkg), op.src)} → ${op.dest} ${status}`);
        }
        blue(`\n📋 Total planned: ${plan.operations.length} file(s)`);
        return plan;
    }

    for (const op of plan.operations) {
        await executeOperation(op, pkg);
    }

    success(`Successfully processed ${plan.operations.length} file(s)`);
    return plan;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

/**
 * Extracts the non-magic part of a glob pattern
 */
function getBase(pattern = "") {
    const parts = pattern.split(/[\\/]/);
    const baseParts = [];
    for (const part of parts) {
        if (part.includes('*') || part.includes("?") || part.includes("(")) break;
        baseParts.push(part);
    }
    return baseParts.join(path.sep);
}

function determineAction(rule, exists) {
    if (!exists) return 'copy';
    return rule.onConflict || 'overwrite';
}

async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

async function executeOperation(op, pkg) {
    const { src, dest, action } = op;

    if (action === 'skip') {
        info(`⏭️  Skipped: ${dest}`);
        return;
    }

    if (action === 'error') {
        throw new Error(`[conflict error] ${dest} already exists and onConflict is set to 'error'`);
    }

    // Ensure directory exists
    await fs.mkdir(path.dirname(dest), { recursive: true });

    if (action === 'backup') {
        const backupPath = `${dest}.kap.backup`;
        await fs.rename(dest, backupPath);
        await writeChanges({
            renamed: { old: dest, new: backupPath },
            pkg
        });
        blue(`📦 Backed up existing file to ${path.basename(backupPath)}`);
    }

    // Perform Copy
    await fs.copyFile(src, dest);

    // Log change
    await writeChanges({
        added: dest,
        pkg
    });

    success(`${path.relative(process.cwd(), dest)}`);
}