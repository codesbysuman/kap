// lib/copy-engine.js
import fs from 'fs/promises';
import path from 'path';
import { glob } from 'fast-glob';

/**
* @typedef {Object} Rule
* @property {string} match       - glob pattern relative to `root`
* @property {string} to          - destination path (resolved relative to cwd)
* @property {'copy'} [strategy='copy']
* @property {'overwrite'|'skip'|'error'|'backup'} [onConflict='overwrite']
*/

/**
* @typedef {Object} CopyOperation
* @property {string} src         - absolute source path
* @property {string} dest        - absolute destination path
* @property {boolean} exists     - whether dest already exists
* @property {string} action      - 'copy' | 'skip' | 'overwrite' | 'backup' | 'error'
*/

/**
* Plan copy operations.
* @param {Object} options
* @param {Rule[]} options.rules
* @param {string} [options.root]    - root directory for glob matching (default: cwd)
* @param {string} [options.cwd=process.cwd()] - working directory for destination resolution
* @returns {Promise<{operations: CopyOperation[], conflicts: CopyOperation[], total: number}>}
*/
export async function planCopyOperations({ rules, root, cwd = process.cwd() }) {
    const matchRoot = root ? path.resolve(cwd, root) : cwd;
    const operations = [];
    const conflicts = [];

    for (const rule of rules) {
        // Glob pattern is relative to matchRoot
        const files = await glob(rule.match, {
            cwd: matchRoot,
            dot: true,
            absolute: true,
        });

        // Guard: multiple sources → single file destination
        const destIsFile = path.extname(rule.to) !== '' && !rule.to.endsWith(path.sep);
        if (files.length > 1 && destIsFile) {
            throw new Error(
                `Rule "${rule.match}" → "${rule.to}": multiple files matched but destination is a single file.`
            );
        }

        for (const src of files) {
            const dest = resolveDestination(src, rule, matchRoot, cwd);
            const exists = await fileExists(dest);

            const operation = {
                src,
                dest,
                exists,
                action: determineAction(rule, exists),
            };

            operations.push(operation);
            if (exists && operation.action !== 'skip') {
                conflicts.push(operation);
            }
        }
    }

    return { operations, conflicts, total: operations.length };
}

/**
* Execute copy operations.
* @param {Object} options
* @param {Rule[]} options.rules
* @param {CopyOperation[]} [options.plan]  - precomputed plan (skips planning)
* @param {boolean} [options.dryRun=false]
* @param {string} [options.root]           - root for glob matching
* @param {string} [options.cwd=process.cwd()]
* @returns {Promise<CopyOperation[]>}
*/
export async function runKapCopyEngine({ rules, plan, dryRun = false, root, cwd = process.cwd() }) {
    let operations = plan;
    if (!operations) {
        const planResult = await planCopyOperations({ rules, root, cwd });
        operations = planResult.operations;
    }

    if (dryRun) {
        console.log('🧪 DRY RUN – no files will be changed.\n');
        for (const op of operations) {
            const status = op.exists ? `(${op.action})` : '(new)';
            console.log(`   ${op.src} → ${op.dest} ${status}`);
        }
        console.log(`\n📋 Total: ${operations.length} file(s)`);
        return operations;
    }

    for (const op of operations) {
        await executeOperation(op);
    }

    console.log(`✅ Copied ${operations.length} file(s)`);
    return operations;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function resolveDestination(srcAbs, rule, matchRoot, cwd) {
    // Compute path relative to the match root
    const relativeToRoot = path.relative(matchRoot, srcAbs);

    const destPath = path.resolve(cwd, rule.to);

    // If destination looks like a file and not a directory
    const destIsFile = path.extname(rule.to) !== '' && !rule.to.endsWith(path.sep);

    if (destIsFile) {
        return destPath;
    }

    // Directory mode: preserve structure relative to matchRoot
    return path.join(destPath, relativeToRoot);
}

function determineAction(rule, exists) {
    if (!exists) return 'copy';
    const onConflict = rule.onConflict || 'overwrite';
    switch (onConflict) {
        case 'skip': return 'skip';
        case 'error': return 'error';
        case 'backup': return 'backup';
        default: return 'overwrite';
    }
}

async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

async function executeOperation({ src, dest, action }) {
    await fs.mkdir(path.dirname(dest), { recursive: true });

    switch (action) {
        case 'skip':
            console.log(`⏭️  Skipped ${dest} (already exists)`);
            return;

        case 'error':
            throw new Error(`Conflict: ${dest} already exists`);

        case 'backup': {
            const backupPath = dest + '.kap.backup';
            await fs.rename(dest, backupPath);
            console.log(`💾 Backed up ${dest} → ${backupPath}`);
            break;
        }

        case 'overwrite':
        case 'copy':
            break;

        default:
            throw new Error(`Unknown action: ${action}`);
    }

    await fs.copyFile(src, dest);
    console.log(`✔  ${src} → ${dest}`);
}