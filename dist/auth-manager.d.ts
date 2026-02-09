import type { AuthConfig, AuthResult, AuthLevel } from './types';
import type { ClearSessionOptions, ClearSessionResult } from './utils/session';
export declare class GoogleAuthManager {
    private config;
    private lastResult;
    constructor(config?: Partial<AuthConfig>);
    authenticate(): Promise<AuthResult>;
    authenticateAtLevel(level: AuthLevel): Promise<AuthResult>;
    verifySession(result: AuthResult): Promise<boolean>;
    navigateAuthenticated(result: AuthResult, targetUrl: string): Promise<boolean>;
    cleanup(): Promise<void>;
    getLastResult(): AuthResult | null;
    clearSession(options?: ClearSessionOptions): Promise<ClearSessionResult>;
    getConfig(): AuthConfig;
}
//# sourceMappingURL=auth-manager.d.ts.map