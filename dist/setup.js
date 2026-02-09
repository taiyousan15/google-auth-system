"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_manager_1 = require("./auth-manager");
const logger_1 = require("./utils/logger");
async function setup() {
    (0, logger_1.logBanner)('Google Auth System - Initial Setup');
    (0, logger_1.logInfo)('This will open Chrome for you to log in manually.');
    (0, logger_1.logInfo)('After login, the session will be saved for future automated use.');
    (0, logger_1.logInfo)('');
    const manager = new auth_manager_1.GoogleAuthManager({
        headless: false,
        enableLevels: [5],
    });
    const result = await manager.authenticateAtLevel(5);
    if (result.success) {
        (0, logger_1.logSuccess)('Setup complete! Session saved.', 5);
        (0, logger_1.logInfo)('You can now use the auth system in automated mode.', 5);
        (0, logger_1.logInfo)('Run: npm test to verify all levels', 5);
    }
    else {
        process.stderr.write('Setup failed. Please try again.\n');
    }
    await manager.cleanup();
    process.exit(result.success ? 0 : 1);
}
setup().catch((err) => {
    process.stderr.write(`Setup error: ${err}\n`);
    process.exit(1);
});
//# sourceMappingURL=setup.js.map