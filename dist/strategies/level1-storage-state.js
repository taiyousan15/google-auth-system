"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tryStorageState = tryStorageState;
const playwright_1 = require("playwright");
const session_1 = require("../utils/session");
const logger_1 = require("../utils/logger");
async function tryStorageState(config) {
    const start = Date.now();
    const level = 1;
    (0, logger_1.logInfo)('Checking saved storageState...', level);
    if (!(0, session_1.isStorageStateValid)(config.storageStatePath)) {
        (0, logger_1.logError)('StorageState file is missing or expired', level);
        return {
            success: false,
            level,
            levelName: 'StorageState',
            context: null,
            page: null,
            error: 'StorageState not found or expired',
            duration: Date.now() - start,
        };
    }
    let context = null;
    try {
        const browser = await playwright_1.chromium.launch({
            headless: config.headless,
            channel: 'chrome',
            args: [
                '--disable-blink-features=AutomationControlled',
                '--no-first-run',
                '--no-default-browser-check',
            ],
        });
        context = await browser.newContext({
            storageState: config.storageStatePath,
            viewport: config.viewport,
            locale: config.locale,
            timezoneId: config.timezoneId,
            userAgent: config.userAgent,
        });
        const page = await context.newPage();
        await page.goto('https://myaccount.google.com', {
            waitUntil: 'domcontentloaded',
            timeout: config.timeout,
        });
        const isLoggedIn = await page.evaluate(() => {
            return !document.querySelector('a[href*="accounts.google.com/ServiceLogin"]');
        });
        if (!isLoggedIn) {
            (0, logger_1.logError)('StorageState session has expired', level);
            await context.close();
            await browser.close();
            return {
                success: false,
                level,
                levelName: 'StorageState',
                context: null,
                page: null,
                error: 'Session expired - login required',
                duration: Date.now() - start,
            };
        }
        (0, logger_1.logSuccess)('Successfully restored session from storageState', level);
        return {
            success: true,
            level,
            levelName: 'StorageState',
            context,
            page,
            duration: Date.now() - start,
        };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        (0, logger_1.logError)(`StorageState failed: ${message}`, level);
        if (context) {
            try {
                await context.close();
            }
            catch { /* ignore */ }
        }
        return {
            success: false,
            level,
            levelName: 'StorageState',
            context: null,
            page: null,
            error: message,
            duration: Date.now() - start,
        };
    }
}
//# sourceMappingURL=level1-storage-state.js.map