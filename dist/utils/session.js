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
exports.getSessionMetaPath = getSessionMetaPath;
exports.saveSessionMeta = saveSessionMeta;
exports.loadSessionMeta = loadSessionMeta;
exports.isStorageStateValid = isStorageStateValid;
exports.isProfileValid = isProfileValid;
exports.checkSessionHealth = checkSessionHealth;
exports.clearSession = clearSession;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const SESSION_META_FILE = '.session-meta.json';
function getSessionMetaPath(baseDir) {
    return path.join(baseDir, SESSION_META_FILE);
}
function saveSessionMeta(baseDir, meta) {
    const metaPath = getSessionMetaPath(baseDir);
    fs.mkdirSync(path.dirname(metaPath), { recursive: true });
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
}
function loadSessionMeta(baseDir) {
    const metaPath = getSessionMetaPath(baseDir);
    if (!fs.existsSync(metaPath))
        return null;
    try {
        const content = fs.readFileSync(metaPath, 'utf-8');
        return JSON.parse(content);
    }
    catch {
        return null;
    }
}
function isStorageStateValid(filePath) {
    if (!fs.existsSync(filePath))
        return false;
    try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const state = JSON.parse(content);
        if (!state.cookies || !Array.isArray(state.cookies))
            return false;
        const googleCookies = state.cookies.filter((c) => c.domain.includes('google.com'));
        if (googleCookies.length === 0)
            return false;
        const now = Date.now() / 1000;
        const hasValidCookie = googleCookies.some((c) => c.expires === -1 || c.expires > now);
        return hasValidCookie;
    }
    catch {
        return false;
    }
}
function isProfileValid(profileDir) {
    if (!fs.existsSync(profileDir))
        return false;
    const cookiesPath = path.join(profileDir, 'Default', 'Cookies');
    const localStatePath = path.join(profileDir, 'Local State');
    return fs.existsSync(cookiesPath) || fs.existsSync(localStatePath);
}
function checkSessionHealth(storageStatePath, profileDir, level) {
    const storageValid = isStorageStateValid(storageStatePath);
    const profileValid = isProfileValid(profileDir);
    return {
        valid: storageValid || profileValid,
        lastChecked: new Date(),
        level,
    };
}
function clearSession(storageStatePath, profileDir, baseDir, options = {}) {
    const clearAll = !options.storageState && !options.profile && !options.sessionMeta;
    const shouldClearStorage = clearAll || options.storageState === true;
    const shouldClearProfile = clearAll || options.profile === true;
    const shouldClearMeta = clearAll || options.sessionMeta === true;
    const result = {
        storageStateCleared: false,
        profileCleared: false,
        sessionMetaCleared: false,
        errors: [],
    };
    if (shouldClearStorage) {
        try {
            if (fs.existsSync(storageStatePath)) {
                fs.unlinkSync(storageStatePath);
                result.storageStateCleared = true;
            }
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            result.errors.push(`StorageState削除失敗: ${msg}`);
        }
    }
    if (shouldClearProfile) {
        try {
            if (fs.existsSync(profileDir)) {
                fs.rmSync(profileDir, { recursive: true, force: true });
                result.profileCleared = true;
            }
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            result.errors.push(`プロファイル削除失敗: ${msg}`);
        }
    }
    if (shouldClearMeta) {
        try {
            const metaPath = getSessionMetaPath(baseDir);
            if (fs.existsSync(metaPath)) {
                fs.unlinkSync(metaPath);
                result.sessionMetaCleared = true;
            }
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            result.errors.push(`セッションメタ削除失敗: ${msg}`);
        }
    }
    return result;
}
//# sourceMappingURL=session.js.map