"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.tryManualLogin = tryManualLogin;
const playwright_1 = require("playwright");
const fs = __importStar(require("fs"));
const logger_1 = require("../utils/logger");
async function tryManualLogin(config) {
    const start = Date.now();
    const level = 5;
    (0, logger_1.logInfo)('=== MANUAL LOGIN REQUIRED ===', level);
    (0, logger_1.logInfo)('Opening Chrome for manual Google login...', level);
    (0, logger_1.logInfo)('Please log in manually within 120 seconds', level);
    if (config.onManualLoginRequired) {
        config.onManualLoginRequired();
    }
    try {
        fs.mkdirSync(config.profileDir, { recursive: true });
        const context = await playwright_1.chromium.launchPersistentContext(config.profileDir, {
            headless: false,
            channel: 'chrome',
            ignoreDefaultArgs: ['--enable-automation'],
            args: [
                '--disable-blink-features=AutomationControlled',
                '--no-first-run',
                '--no-default-browser-check',
                '--disable-infobars',
            ],
            viewport: config.viewport,
            locale: config.locale,
            timezoneId: config.timezoneId,
        });
        const page = context.pages()[0] || await context.newPage();
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
        });
        await page.goto('https://accounts.google.com/signin', {
            waitUntil: 'domcontentloaded',
            timeout: config.timeout,
        });
        (0, logger_1.logInfo)('Waiting for manual login (checking every 3 seconds)...', level);
        const maxWait = 120000;
        const checkInterval = 3000;
        let elapsed = 0;
        let loggedIn = false;
        while (elapsed < maxWait) {
            await page.waitForTimeout(checkInterval);
            elapsed += checkInterval;
            const currentUrl = page.url();
            const isOnAccountPage = currentUrl.includes('myaccount.google.com') ||
                currentUrl.includes('accounts.google.com/b/') ||
                currentUrl.includes('mail.google.com') ||
                currentUrl.includes('drive.google.com');
            const isNotOnLogin = !currentUrl.includes('ServiceLogin') &&
                !currentUrl.includes('/v3/signin') &&
                !currentUrl.includes('/o/oauth2');
            if (isOnAccountPage || (isNotOnLogin && currentUrl.includes('google.com'))) {
                const hasProfile = await page.evaluate(() => {
                    const profileImg = document.querySelector('img[data-profile-identifier]') ||
                        document.querySelector('a[aria-label*="Google Account"]') ||
                        document.querySelector('img.gb_q');
                    return !!profileImg;
                });
                if (hasProfile || isOnAccountPage) {
                    loggedIn = true;
                    break;
                }
            }
            const remaining = Math.round((maxWait - elapsed) / 1000);
            if (elapsed % 15000 === 0) {
                (0, logger_1.logInfo)(`Still waiting... ${remaining}s remaining`, level);
            }
        }
        if (!loggedIn) {
            (0, logger_1.logError)('Manual login timeout (120s). Please try again.', level);
            await context.close();
            return {
                success: false,
                level,
                levelName: 'Manual Login',
                context: null,
                page: null,
                error: 'Manual login timeout',
                duration: Date.now() - start,
            };
        }
        (0, logger_1.logSuccess)('Manual login detected!', level);
        try {
            fs.mkdirSync(fs.realpathSync(config.storageStatePath + '/..'), { recursive: true });
        }
        catch {
            const dir = config.storageStatePath.replace(/\/[^/]+$/, '');
            fs.mkdirSync(dir, { recursive: true });
        }
        await context.storageState({ path: config.storageStatePath });
        (0, logger_1.logInfo)('StorageState saved for future sessions', level);
        return {
            success: true,
            level,
            levelName: 'Manual Login',
            context,
            page,
            duration: Date.now() - start,
        };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        (0, logger_1.logError)(`Manual login failed: ${message}`, level);
        return {
            success: false,
            level,
            levelName: 'Manual Login',
            context: null,
            page: null,
            error: message,
            duration: Date.now() - start,
        };
    }
}
//# sourceMappingURL=level5-manual-login.js.map