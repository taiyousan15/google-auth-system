"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_manager_1 = require("./auth-manager");
const logger_1 = require("./utils/logger");
async function clear() {
    (0, logger_1.logBanner)('Google Auth System - Session Clear');
    const args = process.argv.slice(2);
    const options = {};
    if (args.includes('--storage-state'))
        options.storageState = true;
    if (args.includes('--profile'))
        options.profile = true;
    if (args.includes('--meta'))
        options.sessionMeta = true;
    const hasSpecific = options.storageState || options.profile || options.sessionMeta;
    if (!hasSpecific) {
        (0, logger_1.logInfo)('Clearing ALL session data...');
    }
    const manager = new auth_manager_1.GoogleAuthManager();
    const result = await manager.clearSession(hasSpecific ? options : {});
    if (result.errors.length > 0) {
        process.exit(1);
    }
}
clear().catch((err) => {
    process.stderr.write(`Clear error: ${err}\n`);
    process.exit(1);
});
//# sourceMappingURL=clear.js.map