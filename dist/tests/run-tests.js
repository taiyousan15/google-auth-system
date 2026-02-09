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
    const args = process.argv.slice(2);
    const levelArg = args.find((a) => a.startsWith('--level='));
    const levels = levelArg
        ? levelArg.split('=')[1].split(',').map(Number)
        : [2];
    const attemptsArg = args.find((a) => a.startsWith('--attempts='));
    const attempts = attemptsArg ? parseInt(attemptsArg.split('=')[1], 10) : 5;
    const categoryArg = args.find((a) => a.startsWith('--category='));
    const category = categoryArg ? categoryArg.split('=')[1] : undefined;
    const siteArg = args.find((a) => a.startsWith('--site='));
    const siteName = siteArg ? siteArg.split('=')[1] : undefined;
    let sites = test_sites_config_1.TEST_SITES;
    if (category) {
        sites = sites.filter((s) => s.category === category);
    }
    if (siteName) {
        sites = sites.filter((s) => s.name.toLowerCase().includes(siteName.toLowerCase()));
    }
    if (sites.length === 0) {
        process.stderr.write('No matching test sites found.\n');
        process.stderr.write(`Available sites: ${test_sites_config_1.TEST_SITES.map((s) => s.name).join(', ')}\n`);
        process.exit(1);
    }
    (0, logger_1.logBanner)('Google Auth System - Full Test Run');
    (0, logger_1.logInfo)(`Levels: ${levels.join(', ')}`);
    (0, logger_1.logInfo)(`Sites: ${sites.map((s) => s.name).join(', ')}`);
    (0, logger_1.logInfo)(`Attempts per case: ${attempts}`);
    (0, logger_1.logInfo)(`Total cases: ${sites.length * levels.length}`);
    (0, logger_1.logInfo)(`Total test runs: ${sites.length * levels.length * attempts}`);
    const results = await (0, test_runner_1.runTestSuite)(sites, levels, attempts);
    (0, test_runner_1.printTestReport)(results);
    const reportPath = './auth-state/test-report.json';
    fs.mkdirSync('./auth-state', { recursive: true });
    fs.writeFileSync(reportPath, JSON.stringify({
        timestamp: new Date().toISOString(),
        config: { levels, attempts, sites: sites.map((s) => s.name) },
        results,
    }, null, 2));
    (0, logger_1.logInfo)(`Full report saved to: ${reportPath}`);
    const totalPass = results.reduce((sum, r) => sum + r.successes, 0);
    const totalTests = results.reduce((sum, r) => sum + r.attempts, 0);
    const overallRate = totalTests > 0 ? Math.round((totalPass / totalTests) * 100) : 0;
    process.exit(overallRate >= 50 ? 0 : 1);
}
main().catch((err) => {
    process.stderr.write(`Test error: ${err}\n`);
    process.exit(1);
});
//# sourceMappingURL=run-tests.js.map