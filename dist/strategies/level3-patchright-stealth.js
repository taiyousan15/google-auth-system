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
exports.tryPatchrightStealth = tryPatchrightStealth;
const fs = __importStar(require("fs"));
const logger_1 = require("../utils/logger");
async function tryPatchrightStealth(config) {
    const start = Date.now();
    const level = 3;
    (0, logger_1.logInfo)('Launching Patchright stealth browser (channel=chrome, no custom UA)...', level);
    // Share the same profile as Level 2 - Patchright adds stealth (Runtime.enable fix)
    // while reusing the existing Google session from Level 2's profile
    fs.mkdirSync(config.profileDir, { recursive: true });
    try {
        const patchright = await Promise.resolve().then(() => __importStar(require('patchright')));
        // Key settings from deep research:
        // 1. channel='chrome' - Use real Chrome, not bundled Chromium (critical for Google)
        // 2. viewport=null (no_viewport) - Avoid default viewport detection
        // 3. NO custom userAgent - Causes Client Hints inconsistency that Google detects
        // 4. NO fingerprint-injector - Real Chrome has legitimate fingerprint already
        // 5. Same profile dir as Level 2 - reuse existing session
        const context = await patchright.chromium.launchPersistentContext(config.profileDir, {
            channel: 'chrome',
            headless: false,
            viewport: null,
            locale: config.locale,
            timezoneId: config.timezoneId,
            ignoreDefaultArgs: ['--enable-automation'],
            args: [
                '--disable-blink-features=AutomationControlled',
                '--no-first-run',
                '--no-default-browser-check',
                '--disable-infobars',
            ],
        });
        const page = context.pages()[0] || await context.newPage();
        await page.goto('https://myaccount.google.com', {
            waitUntil: 'domcontentloaded',
            timeout: config.timeout,
        });
        const webdriverCheck = await page.evaluate(() => {
            return {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                webdriver: navigator.webdriver,
                plugins: navigator.plugins.length,
                languages: [...navigator.languages],
            };
        });
        (0, logger_1.logInfo)(`Stealth check - webdriver: ${webdriverCheck.webdriver}, plugins: ${webdriverCheck.plugins}`, level);
        const currentUrl = page.url();
        const isLoggedIn = !currentUrl.includes('accounts.google.com/ServiceLogin') &&
            !currentUrl.includes('accounts.google.com/v3/signin') &&
            !currentUrl.includes('accounts.google.com/signin') &&
            currentUrl.includes('myaccount.google.com');
        if (isLoggedIn) {
            (0, logger_1.logSuccess)('Logged in via Patchright stealth browser (Real Chrome)', level);
            try {
                const playwrightModule = await Promise.resolve().then(() => __importStar(require('playwright')));
                const tempBrowser = await playwrightModule.chromium.launch({ headless: true });
                const tempContext = await tempBrowser.newContext();
                const cookies = await context.cookies();
                await tempContext.addCookies(cookies);
                await tempContext.storageState({ path: config.storageStatePath });
                await tempContext.close();
                await tempBrowser.close();
                (0, logger_1.logInfo)('StorageState saved for Level 1 cache', level);
            }
            catch {
                (0, logger_1.logWarn)('Could not save storageState from Patchright context', level);
            }
            return {
                success: true,
                level,
                levelName: 'Patchright+Stealth',
                context: context,
                page: page,
                duration: Date.now() - start,
            };
        }
        (0, logger_1.logWarn)('Patchright browser launched but not logged in', level);
        return {
            success: false,
            level,
            levelName: 'Patchright+Stealth',
            context: context,
            page: page,
            error: 'Not logged in via Patchright',
            duration: Date.now() - start,
        };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        (0, logger_1.logError)(`Patchright stealth failed: ${message}`, level);
        return {
            success: false,
            level,
            levelName: 'Patchright+Stealth',
            context: null,
            page: null,
            error: message,
            duration: Date.now() - start,
        };
    }
}
//# sourceMappingURL=level3-patchright-stealth.js.map