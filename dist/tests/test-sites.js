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
const test_sites_config_1 = require("./test-sites-config");
const test_runner_1 = require("./test-runner");
const logger_1 = require("../utils/logger");
const fs = __importStar(require("fs"));
async function main() {
    (0, logger_1.logBanner)('Google Auth System - Multi-Site Multi-Level Test');
    const levels = [2, 3];
    const attempts = 5;
    const categories = ['direct-google', 'oauth-button', 'workspace'];
    const allResults = [];
    for (const cat of categories) {
        const sites = (0, test_sites_config_1.getSitesByCategory)(cat);
        if (sites.length === 0)
            continue;
        (0, logger_1.logDivider)();
        (0, logger_1.logInfo)(`Category: ${cat} (${sites.length} sites)`);
        const results = await (0, test_runner_1.runTestSuite)(sites, levels, attempts);
        allResults.push(...results);
    }
    (0, test_runner_1.printTestReport)(allResults);
    const reportPath = './auth-state/full-test-report.json';
    fs.mkdirSync('./auth-state', { recursive: true });
    fs.writeFileSync(reportPath, JSON.stringify({
        timestamp: new Date().toISOString(),
        config: {
            levels,
            attempts,
            categories: [...categories],
            totalSites: test_sites_config_1.TEST_SITES.length,
        },
        results: allResults,
        summary: {
            totalCases: allResults.length,
            totalTests: allResults.reduce((s, r) => s + r.attempts, 0),
            totalPass: allResults.reduce((s, r) => s + r.successes, 0),
            totalFail: allResults.reduce((s, r) => s + r.failures, 0),
            overallRate: (() => {
                const total = allResults.reduce((s, r) => s + r.attempts, 0);
                const pass = allResults.reduce((s, r) => s + r.successes, 0);
                return total > 0 ? `${Math.round((pass / total) * 100)}%` : '0%';
            })(),
        },
    }, null, 2));
    (0, logger_1.logInfo)(`Full report saved to: ${reportPath}`);
}
main().catch((err) => {
    process.stderr.write(`Test error: ${err}\n`);
    process.exit(1);
});
//# sourceMappingURL=test-sites.js.map