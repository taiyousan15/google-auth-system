import type { AuthLevel } from '../types';
export declare function getLevelName(level: AuthLevel): string;
export declare function log(message: string, level?: AuthLevel): void;
export declare function logSuccess(message: string, level: AuthLevel): void;
export declare function logError(message: string, level: AuthLevel): void;
export declare function logWarn(message: string, level?: AuthLevel): void;
export declare function logInfo(message: string, level?: AuthLevel): void;
export declare function logDivider(): void;
export declare function logBanner(title: string): void;
//# sourceMappingURL=logger.d.ts.map