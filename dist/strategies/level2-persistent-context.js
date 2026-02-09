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
exports.tryPersistentContext = tryPersistentContext;
const playwright_1 = require("playwright");
const fs = __importStar(require("fs"));
const session_1 = require("../utils/session");
const logger_1 = require("../utils/logger");
async function tryPersistentContext(config) {
    const start = Date.now();
    const level = 2;
    (0, logger_1.logInfo)('Launching Persistent Context with Real Chrome...', level);
    fs.mkdirSync(config.profileDir, { recursive: true });
    const hasExistingProfile = (0, session_1.isProfileValid)(config.profileDir);
    if (hasExistingProfile) {
        (0, logger_1.logInfo)('Existing profile found, attempting session reuse', level);
    }
    else {
        (0, logger_1.logWarn)('No existing profile, fresh launch', level);
    }
    try {
        const context = await playwright_1.chromium.launchPersistentContext(config.profileDir, {
            headless: false,
            channel: 'chrome',
            ignoreDefaultArgs: ['--enable-automation'],
            args: [
                '--disable-blink-features=AutomationControlled',
                '--no-first-run',
                '--no-default-browser-check',
                '--disable-infobars',
                '--disable-extensions',
                '--disable-popup-blocking',
            ],
            viewport: config.viewport,
            locale: config.locale,
            timezoneId: config.timezoneId,
            userAgent: config.userAgent,
            bypassCSP: true,
        });
        const page = context.pages()[0] || await context.newPage();
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
            Object.defineProperty(navigator, 'plugins', {
                get: () => [1, 2, 3, 4, 5],
            });
            Object.defineProperty(navigator, 'languages', {
                get: () => ['ja-JP', 'ja', 'en-US', 'en'],
            });
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            window.chrome = { runtime: {} };
        });
        await page.goto('https://myaccount.google.com', {
            waitUntil: 'domcontentloaded',
            timeout: config.timeout,
        });
        // Wait for potential redirects to complete
        await page.waitForTimeout(2000);
        const currentUrl = page.url();
        const loginPatterns = [
            'accounts.google.com/ServiceLogin',
            'accounts.google.com/v3/signin',
            'accounts.google.com/signin',
            'accounts.google.com/o/oauth2',
            'accounts.google.com/AccountChooser',
            'accounts.google.com/InteractiveLogin',
        ];
        const isOnLoginPage = loginPatterns.some((p) => currentUrl.includes(p));
        const isOnMyAccount = currentUrl.includes('myaccount.google.com');
        const isLoggedIn = !isOnLoginPage && isOnMyAccount;
        if (isLoggedIn) {
            (0, logger_1.logSuccess)('Already logged in via persistent profile', level);
            await context.storageState({ path: config.storageStatePath });
            (0, logger_1.logInfo)('StorageState saved for Level 1 cache', level);
            return {
                success: true,
                level,
                levelName: 'PersistentContext',
                context,
                page,
                duration: Date.now() - start,
            };
        }
        (0, logger_1.logWarn)('Not logged in - profile exists but session expired', level);
        (0, logger_1.logInfo)('Persistent Context is ready for manual or automated login', level);
        return {
            success: false,
            level,
            levelName: 'PersistentContext',
            context,
            page,
            error: 'Not logged in - session expired or first run',
            duration: Date.now() - start,
        };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        (0, logger_1.logError)(`Persistent Context failed: ${message}`, level);
        return {
            success: false,
            level,
            levelName: 'PersistentContext',
            context: null,
            page: null,
            error: message,
            duration: Date.now() - start,
        };
    }
}
//# sourceMappingURL=level2-persistent-context.js.map