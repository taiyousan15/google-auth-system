import type { SessionHealth, AuthLevel } from '../types';
interface SessionMeta {
    level: AuthLevel;
    createdAt: string;
    lastVerified: string;
    storageStatePath?: string;
    profileDir?: string;
}
export declare function getSessionMetaPath(baseDir: string): string;
export declare function saveSessionMeta(baseDir: string, meta: SessionMeta): void;
export declare function loadSessionMeta(baseDir: string): SessionMeta | null;
export declare function isStorageStateValid(filePath: string): boolean;
export declare function isProfileValid(profileDir: string): boolean;
export declare function checkSessionHealth(storageStatePath: string, profileDir: string, level: AuthLevel): SessionHealth;
export interface ClearSessionOptions {
    storageState?: boolean;
    profile?: boolean;
    sessionMeta?: boolean;
}
export interface ClearSessionResult {
    storageStateCleared: boolean;
    profileCleared: boolean;
    sessionMetaCleared: boolean;
    errors: string[];
}
export declare function clearSession(storageStatePath: string, profileDir: string, baseDir: string, options?: ClearSessionOptions): ClearSessionResult;
export {};
//# sourceMappingURL=session.d.ts.map