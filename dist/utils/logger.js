"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLevelName = getLevelName;
exports.log = log;
exports.logSuccess = logSuccess;
exports.logError = logError;
exports.logWarn = logWarn;
exports.logInfo = logInfo;
exports.logDivider = logDivider;
exports.logBanner = logBanner;
const LEVEL_NAMES = {
    1: 'StorageState',
    2: 'PersistentContext',
    3: 'Patchright+Fingerprint',
    4: 'CDP Connection',
    5: 'Manual Login',
};
const COLORS = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    gray: '\x1b[90m',
};
function getLevelName(level) {
    return LEVEL_NAMES[level];
}
function log(message, level) {
    const timestamp = new Date().toISOString().slice(11, 23);
    const prefix = level
        ? `${COLORS.cyan}[${timestamp}]${COLORS.reset} ${COLORS.magenta}[L${level}:${LEVEL_NAMES[level]}]${COLORS.reset}`
        : `${COLORS.cyan}[${timestamp}]${COLORS.reset}`;
    process.stderr.write(`${prefix} ${message}\n`);
}
function logSuccess(message, level) {
    log(`${COLORS.green}✓ ${message}${COLORS.reset}`, level);
}
function logError(message, level) {
    log(`${COLORS.red}✗ ${message}${COLORS.reset}`, level);
}
function logWarn(message, level) {
    log(`${COLORS.yellow}⚠ ${message}${COLORS.reset}`, level);
}
function logInfo(message, level) {
    log(`${COLORS.blue}ℹ ${message}${COLORS.reset}`, level);
}
function logDivider() {
    process.stderr.write(`${COLORS.gray}${'─'.repeat(60)}${COLORS.reset}\n`);
}
function logBanner(title) {
    process.stderr.write('\n');
    process.stderr.write(`${COLORS.cyan}┌${'─'.repeat(58)}┐${COLORS.reset}\n`);
    process.stderr.write(`${COLORS.cyan}│${COLORS.reset} ${title.padEnd(57)}${COLORS.cyan}│${COLORS.reset}\n`);
    process.stderr.write(`${COLORS.cyan}└${'─'.repeat(58)}┘${COLORS.reset}\n`);
    process.stderr.write('\n');
}
//# sourceMappingURL=logger.js.map