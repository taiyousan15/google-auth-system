"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GoogleAuthManager = void 0;
const types_1 = require("./types");
const level1_storage_state_1 = require("./strategies/level1-storage-state");
const level2_persistent_context_1 = require("./strategies/level2-persistent-context");
const level3_patchright_stealth_1 = require("./strategies/level3-patchright-stealth");
const level4_cdp_connection_1 = require("./strategies/level4-cdp-connection");
const level5_manual_login_1 = require("./strategies/level5-manual-login");
const session_1 = require("./utils/session");
const logger_1 = require("./utils/logger");
const STRATEGIES = {
    1: level1_storage_state_1.tryStorageState,
    2: level2_persistent_context_1.tryPersistentContext,
    3: level3_patchright_stealth_1.tryPatchrightStealth,
    4: level4_cdp_connection_1.tryCDPConnection,
    5: level5_manual_login_1.tryManualLogin,
};
class GoogleAuthManager {
    config;
    lastResult = null;
    constructor(config = {}) {
        this.config = { ...types_1.DEFAULT_CONFIG, ...config };
    }
    async authenticate() {
        (0, logger_1.logBanner)('Google Auth Manager - 5-Layer Fallback System');
        const enabledLevels = this.config.enableLevels.sort((a, b) => a - b);
        for (const level of enabledLevels) {
            (0, logger_1.logDivider)();
            (0, logger_1.logInfo)(`Trying Level ${level}: ${(0, logger_1.getLevelName)(level)}`, level);
            const strategy = STRATEGIES[level];
            const result = await strategy(this.config);
            if (result.success) {
                (0, logger_1.logDivider)();
                (0, logger_1.logSuccess)(`Authentication successful at Level ${level}: ${result.levelName}`, level);
                (0, logger_1.logInfo)(`Total duration: ${result.duration}ms`, level);
                (0, session_1.saveSessionMeta)('./auth-state', {
                    level,
                    createdAt: new Date().toISOString(),
                    lastVerified: new Date().toISOString(),
                    storageStatePath: this.config.storageStatePath,
                    profileDir: this.config.profileDir,
                });
                this.lastResult = result;
                return result;
            }
            (0, logger_1.logError)(`Level ${level} failed: ${result.error}`, level);
        }
        (0, logger_1.logDivider)();
        (0, logger_1.logError)('All authentication levels exhausted', 5);
        const failResult = {
            success: false,
            level: 5,
            levelName: 'All Levels Failed',
            context: null,
            page: null,
            error: 'All authentication strategies failed',
            duration: 0,
        };
        this.lastResult = failResult;
        return failResult;
    }
    async authenticateAtLevel(level) {
        (0, logger_1.logBanner)(`Google Auth - Direct Level ${level}: ${(0, logger_1.getLevelName)(level)}`);
        const strategy = STRATEGIES[level];
        const result = await strategy(this.config);
        if (result.success) {
            (0, session_1.saveSessionMeta)('./auth-state', {
                level,
                createdAt: new Date().toISOString(),
                lastVerified: new Date().toISOString(),
                storageStatePath: this.config.storageStatePath,
                profileDir: this.config.profileDir,
            });
        }
        this.lastResult = result;
        return result;
    }
    async verifySession(result) {
        if (!result.success || !result.page)
            return false;
        try {
            await result.page.goto('https://myaccount.google.com', {
                waitUntil: 'domcontentloaded',
                timeout: this.config.timeout,
            });
            const url = result.page.url();
            return !url.includes('ServiceLogin') && !url.includes('/v3/signin');
        }
        catch {
            return false;
        }
    }
    async navigateAuthenticated(result, targetUrl) {
        if (!result.success || !result.page)
            return false;
        try {
            await result.page.goto(targetUrl, {
                waitUntil: 'domcontentloaded',
                timeout: this.config.timeout,
            });
            return true;
        }
        catch {
            return false;
        }
    }
    async cleanup() {
        if (this.lastResult?.context) {
            try {
                await this.lastResult.context.close();
            }
            catch {
                /* ignore cleanup errors */
            }
        }
    }
    getLastResult() {
        return this.lastResult;
    }
    async clearSession(options = {}) {
        (0, logger_1.logBanner)('Google Auth - Session Clear');
        // ブラウザコンテキストが開いていれば先に閉じる
        await this.cleanup();
        const result = (0, session_1.clearSession)(this.config.storageStatePath, this.config.profileDir, './auth-state', options);
        if (result.storageStateCleared) {
            (0, logger_1.logSuccess)('StorageState (Cookie JSON) を削除しました', 1);
        }
        if (result.profileCleared) {
            (0, logger_1.logSuccess)('Chrome プロファイルを削除しました', 2);
        }
        if (result.sessionMetaCleared) {
            (0, logger_1.logSuccess)('セッションメタデータを削除しました', 1);
        }
        for (const err of result.errors) {
            (0, logger_1.logWarn)(err, 1);
        }
        if (result.errors.length === 0) {
            (0, logger_1.logSuccess)('セッションクリア完了 - 次回認証時にゼロから開始します', 1);
        }
        return result;
    }
    getConfig() {
        return { ...this.config };
    }
}
exports.GoogleAuthManager = GoogleAuthManager;
//# sourceMappingURL=auth-manager.js.map