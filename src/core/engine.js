// lib/copy-engine.js
import fs from 'fs/promises';
import path from 'path';
import fg from 'fast-glob';
import { blue, green, info, success, warn } from '../utils/log.js';
import { LOCAL_PACKAGE_REGISTRY } from '../utils/constants.js';
import { writeChanges } from '../utils/changes.js';

/**
 * @typedef {Object} Rule
 * @property {string} match
 * @property {string} to
 * @property {'copy'} [strategy='copy']
 * @property {'overwrite'|'skip'|'error'|'backup'} [onConflict='overwrite']
 */

/**
 * @typedef {Object} CopyOperation
 * @property {string} src
 * @property {string} dest
 * @property {boolean} exists
 * @property {'copy'|'skip'|'overwrite'|'backup'|'error'} action
 */

/**
 * rules =[
 * {
 * match: [patterns...],
 * to: pathString,
 * onConflict: one of 'overwrite', 'skip', 'backup', 'error'
 * }
 * ]
 */

/**
 * Plan copy operations (PURE: no filesystem writes)
 */
export async function planCopyOperations({ rules, root = process.cwd(), pkg = {} }) {
    const matchRoot = root;
    const operations = [];
    const conflicts = [];

    for (const rule of rules) {
        const baseM = getBase(rule.match);
        const files = await fg(rule.match, {
            cwd: matchRoot,
            dot: true,
            absolute: true,
        });

        if (files.length === 0) {
            warn(`No files matched pattern: ${rule.match}`);
            continue;
        }

        const destIsFile =
            path.extname(rule.to) !== '' && !rule.to.endsWith(path.sep);

        if (files.length > 1 && destIsFile) {
            throw new Error(
                `Rule "${rule.match}" → "${rule.to}": multiple files matched but destination is a single file.`
            );
        }

        for (const src of files) {
            const base = path.join(LOCAL_PACKAGE_REGISTRY, pkg.name, pkg.version, baseM);
            const dest = path.join(process.cwd(), rule.to, path.relative(base, src))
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
 * Execute copy operations
 */
export async function runKapCopyEngine({
    rules,
    plan,
    dryRun = false,
    root = process.cwd(),
    uninstall = false,
    pkg
}) {
    let operations = plan;

    if (!operations) {
        const planResult = await planCopyOperations({ rules, root, pkg });
        operations = planResult.operations;
    }

    if (dryRun) {
        green('🧪 DRY RUN – no files will be changed.\n');
        for (const op of operations) {
            const status = op.exists ? `(${op.action})` : '(new)';
            info(`   ${op.src} → ${op.dest} ${status}`);
        }
        blue(`\n📋 Total: ${operations.length} file(s)`);
        return operations;
    }

    for (const op of operations) {
        await executeOperation({
            ...op, uninstall, pkg});
    }

    success(`Copied ${operations.length} file(s)`);
    return operations;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------


function getBase(pattern){
    if(Array.isArray(pattern)){
        for(let i = 0; i < pattern.length; i++){
            if(!pattern[i].includes('!')){
                return getBase(pattern[i])
            }
        }
        return "";
    }

    const parts = pattern.split(/[\\/]/);
    const baseParts = [];
    for(const part of parts){
        if (part.includes('*') || part.includes("?") || part.includes("(")) break;
        baseParts.push(part);
    }

    return baseParts.join(path.sep)

}

function determineAction(rule, exists) {
    if (!exists) return 'copy';

    const onConflict = rule.onConflict || 'overwrite';

    switch (onConflict) {
        case 'skip':
            return 'skip';
        case 'error':
            return 'error';
        case 'backup':
            return 'backup';
        default:
            return 'overwrite';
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

async function executeOperation({ src, dest, action, uninstall, pkg }) {
    // Ensure destination directory exists
    await fs.mkdir(path.dirname(dest), { recursive: true });

    switch (action) {
        case 'skip':
            console.log(`⏭️  Skipped ${dest} (already exists)`);
            return;

        case 'error':
            throw new Error(`Conflict: ${dest} already exists`);

        case 'backup': {
            if(uninstall){
                const backupPath = dest + '.kap.backup';
                await fs.rename(backupPath, dest);
                blue(`Reverted Backed up ${backupPath} → ${dest}`);
                break;
            }
            const backupPath = dest + '.kap.backup';
            await fs.rename(dest, backupPath);
            await writeChanges({
                renamed: {
                    old: dest, new: backupPath
                },
                pkg
            })
            blue(`Backed up ${dest} → ${backupPath}`);
            break;
        }

        case 'overwrite':
        case 'copy':
            break;

        default:
            throw new Error(`Unknown action: ${action}`);
    }

    if(uninstall){
        await fs.rm(dest);
        success(`Removed ${dest}`);
        return;
    }
    await fs.copyFile(src, dest);
    await writeChanges({
        added: dest,
        pkg
    })
    success(`${src} → ${dest}`);
}