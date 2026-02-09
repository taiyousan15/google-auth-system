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
exports.tryCDPConnection = tryCDPConnection;
const playwright_1 = require("playwright");
const child_process_1 = require("child_process");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const logger_1 = require("../utils/logger");
const DEFAULT_CDP_PROFILE_DIR = path.join(os.homedir(), 'chrome-playwright-profile');
async function isCDPAvailable(endpoint) {
    try {
        const response = await fetch(`${endpoint}/json/version`, {
            signal: AbortSignal.timeout(3000),
        });
        return response.ok;
    }
    catch {
        return false;
    }
}
function getChromePath() {
    const paths = [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
    ];
    for (const p of paths) {
        if (fs.existsSync(p))
            return p;
    }
    throw new Error('Google Chrome not found');
}
async function launchChromeWithCDP(profileDir, port) {
    const chromePath = getChromePath();
    const absoluteProfileDir = path.resolve(profileDir);
    fs.mkdirSync(absoluteProfileDir, { recursive: true });
    const chromeProcess = (0, child_process_1.spawn)(chromePath, [
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${absoluteProfileDir}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-infobars',
        // Match Playwright's cookie encryption settings so profile cookies are readable
        '--use-mock-keychain',
        '--password-store=basic',
        '--disable-blink-features=AutomationControlled',
        '--disable-features=LockProfileCookieDatabase',
    ], {
        detached: true,
        stdio: 'ignore',
    });
    chromeProcess.unref();
    (0, logger_1.logInfo)(`Chrome launched with CDP on port ${port} (PID: ${chromeProcess.pid})`, 4);
    for (let i = 0; i < 20; i++) {
        await new Promise((r) => setTimeout(r, 500));
        const ready = await isCDPAvailable(`http://localhost:${port}`);
        if (ready)
            return;
    }
    throw new Error('Chrome CDP did not become ready within 10 seconds');
}
function isLoggedInUrl(url) {
    const loginPatterns = [
        'accounts.google.com/ServiceLogin',
        'accounts.google.com/v3/signin',
        'accounts.google.com/signin',
        'accounts.google.com/o/oauth2',
        'accounts.google.com/AccountChooser',
        'accounts.google.com/InteractiveLogin',
    ];
    if (loginPatterns.some((pattern) => url.includes(pattern)))
        return false;
    return url.includes('myaccount.google.com');
}
async function tryInjectStorageState(context, storageStatePath) {
    try {
        if (!fs.existsSync(storageStatePath))
            return false;
        const raw = fs.readFileSync(storageStatePath, 'utf-8');
        const state = JSON.parse(raw);
        const cookies = state.cookies || [];
        // Check if storageState has auth cookies (not just tracking cookies)
        const authCookieNames = ['SID', 'HSID', 'SSID', 'APISID', 'SAPISID', '__Secure-1PSID', '__Secure-3PSID', 'LSID'];
        const hasAuthCookies = cookies.some((c) => authCookieNames.includes(c.name));
        if (!hasAuthCookies) {
            (0, logger_1.logWarn)('StorageState has no auth cookies, skipping injection', 4);
            return false;
        }
        (0, logger_1.logInfo)(`Injecting ${cookies.length} cookies from storageState...`, 4);
        await context.addCookies(cookies);
        return true;
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        (0, logger_1.logWarn)(`StorageState injection failed: ${msg}`, 4);
        return false;
    }
}
async function tryCDPConnection(config) {
    const start = Date.now();
    const level = 4;
    const cdpUrl = new URL(config.cdpEndpoint);
    const port = parseInt(cdpUrl.port || '9222', 10);
    (0, logger_1.logInfo)(`Checking CDP endpoint at ${config.cdpEndpoint}...`, level);
    let available = await isCDPAvailable(config.cdpEndpoint);
    let wasAutoLaunched = false;
    if (!available) {
        (0, logger_1.logWarn)('CDP endpoint not available. Auto-launching Chrome...', level);
        try {
            const profileDir = config.profileDir || DEFAULT_CDP_PROFILE_DIR;
            await launchChromeWithCDP(profileDir, port);
            available = true;
            wasAutoLaunched = true;
            (0, logger_1.logSuccess)(`Chrome auto-launched with CDP (profile: ${path.resolve(profileDir)})`, level);
        }
        catch (launchErr) {
            const msg = launchErr instanceof Error ? launchErr.message : String(launchErr);
            (0, logger_1.logError)(`Chrome auto-launch failed: ${msg}`, level);
            const profileDir = config.profileDir || DEFAULT_CDP_PROFILE_DIR;
            (0, logger_1.logInfo)('Manual launch command:', level);
            (0, logger_1.logInfo)(`  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \\`, level);
            (0, logger_1.logInfo)(`    --remote-debugging-port=${port} \\`, level);
            (0, logger_1.logInfo)(`    --user-data-dir="${path.resolve(profileDir)}"`, level);
            return {
                success: false,
                level,
                levelName: 'CDP Connection',
                context: null,
                page: null,
                error: 'CDP endpoint not reachable and auto-launch failed',
                duration: Date.now() - start,
            };
        }
    }
    try {
        const browser = await playwright_1.chromium.connectOverCDP(config.cdpEndpoint);
        const contexts = browser.contexts();
        if (contexts.length === 0) {
            (0, logger_1.logError)('No browser contexts found via CDP', level);
            return {
                success: false,
                level,
                levelName: 'CDP Connection',
                context: null,
                page: null,
                error: 'No contexts available',
                duration: Date.now() - start,
            };
        }
        const context = contexts[0];
        let page = context.pages()[0];
        if (!page) {
            page = await context.newPage();
        }
        // Try injecting cookies from storageState if auto-launched (profile may lack session cookies)
        if (wasAutoLaunched) {
            await tryInjectStorageState(context, config.storageStatePath);
        }
        await page.goto('https://myaccount.google.com', {
            waitUntil: 'domcontentloaded',
            timeout: config.timeout,
        });
        // Wait for potential redirects to complete
        await page.waitForTimeout(2000);
        const currentUrl = page.url();
        const loggedIn = isLoggedInUrl(currentUrl);
        if (loggedIn) {
            (0, logger_1.logSuccess)('Connected to existing Chrome session via CDP', level);
            try {
                await context.storageState({ path: config.storageStatePath });
                (0, logger_1.logInfo)('StorageState saved for Level 1 cache', level);
            }
            catch {
                (0, logger_1.logWarn)('Could not save storageState from CDP context', level);
            }
            return {
                success: true,
                level,
                levelName: 'CDP Connection',
                context,
                page,
                duration: Date.now() - start,
            };
        }
        (0, logger_1.logWarn)(`Connected via CDP but not logged in (URL: ${currentUrl.slice(0, 80)})`, level);
        return {
            success: false,
            level,
            levelName: 'CDP Connection',
            context,
            page,
            error: 'Chrome is not logged into Google',
            duration: Date.now() - start,
        };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        (0, logger_1.logError)(`CDP connection failed: ${message}`, level);
        return {
            success: false,
            level,
            levelName: 'CDP Connection',
            context: null,
            page: null,
            error: message,
            duration: Date.now() - start,
        };
    }
}
//# sourceMappingURL=level4-cdp-connection.js.map