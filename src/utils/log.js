import process from 'process';

// ANSI color helpers (no deps, fast)
const colors = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',

    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    gray: '\x1b[90m'
};

function format(label, color, msg) {
    if (!label.length) return `${colors.bold}${color}${msg}${colors.reset}`
    return `${colors.bold}${color}${label} ${msg}${colors.reset}`;
}

// ✅ success
export function success(msg) {
    console.log(format('✔', colors.green, msg));
}

export function green(msg) {
    console.log(format('', colors.green, msg));
}

// ℹ️ info
export function info(msg) {
    console.log(format('ℹ', colors.blue, msg));
}

export function blue(msg) {
    console.log(format('', colors.blue, msg));
}


// ⚠️ warning
export function warn(msg) {
    console.log(format('⚠', colors.yellow, msg));
}

// ❌ error (non-exiting)
export function error(msg) {
    console.error(format('✖', colors.red, msg));
}

// 💥 fatal error (exits)
export function fatal(msg, options = {}) {
    const { code = 1, debug = false, err = null } = options;

    console.error(format('✖', colors.red, msg));

    if (debug && err) {
        console.error(colors.gray, err.stack || err, colors.reset);
    }

    process.exit(code);
}

export function pretty(msg){
    return JSON.stringify(msg, null, 2);
}

export function forceExit(e){
    if (e.isTtyError || e.name === 'ExitPromptError') {
        error(`[^C] kap process interrupted`)
        process.exit(130);
    }
}