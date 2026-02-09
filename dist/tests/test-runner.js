"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runTestSuite = runTestSuite;
exports.printTestReport = printTestReport;
const auth_manager_1 = require("../auth-manager");
const logger_1 = require("../utils/logger");
const ATTEMPTS_PER_CASE = 5;
async function verifyLogin(page, site) {
    try {
        await page.goto(site.loginUrl, {
            waitUntil: 'domcontentloaded',
            timeout: 15000,
        });
        await page.waitForTimeout(2000);
        const currentUrl = page.url();
        switch (site.successIndicator.type) {
            case 'url-contains':
                return currentUrl.includes(site.successIndicator.value);
            case 'selector-exists':
                try {
                    await page.waitForSelector(site.successIndicator.value, { timeout: 5000 });
                    return true;
                }
                catch {
                    return false;
                }
            case 'text-contains':
                const bodyText = await page.evaluate(() => document.body.innerText);
                return bodyText.includes(site.successIndicator.value);
            default:
                return false;
        }
    }
    catch {
        return false;
    }
}
async function runSingleTest(context, site, level, attempt, reusePage) {
    const start = Date.now();
    let page = null;
    const isReuseMode = !!reusePage;
    try {
        // Level 3 (Patchright): reuse existing page via page.goto() to avoid
        // session isolation bug with context.newPage()
        page = isReuseMode ? reusePage : await context.newPage();
        const loginVerified = await verifyLogin(page, site);
        return {
            site: site.name,
            url: site.loginUrl,
            level,
            levelName: (0, logger_1.getLevelName)(level),
            attempt,
            success: loginVerified,
            duration: Date.now() - start,
            loginVerified,
            timestamp: new Date().toISOString(),
        };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {
            site: site.name,
            url: site.loginUrl,
            level,
            levelName: (0, logger_1.getLevelName)(level),
            attempt,
            success: false,
            duration: Date.now() - start,
            error: message,
            loginVerified: false,
            timestamp: new Date().toISOString(),
        };
    }
    finally {
        // Only close page if we created it (not in reuse mode)
        if (page && !isReuseMode) {
            try {
                await page.close();
            }
            catch { /* ignore */ }
        }
    }
}
async function runTestSuite(sites, levels = [2], attemptsPerCase = ATTEMPTS_PER_CASE) {
    const allSuiteResults = [];
    (0, logger_1.logBanner)('Google Auth System - Test Suite');
    (0, logger_1.logInfo)(`Sites: ${sites.length}`);
    (0, logger_1.logInfo)(`Levels: ${levels.join(', ')}`);
    (0, logger_1.logInfo)(`Attempts per case: ${attemptsPerCase}`);
    (0, logger_1.logInfo)(`Total test runs: ${sites.length * levels.length * attemptsPerCase}`);
    for (const level of levels) {
        (0, logger_1.logDivider)();
        (0, logger_1.logBanner)(`Testing Level ${level}: ${(0, logger_1.getLevelName)(level)}`);
        const manager = new auth_manager_1.GoogleAuthManager({
            headless: false,
            enableLevels: [level],
        });
        const authResult = await manager.authenticateAtLevel(level);
        if (!authResult.success || !authResult.context) {
            (0, logger_1.logError)(`Level ${level} authentication failed. Skipping tests for this level.`, level);
            for (const site of sites) {
                allSuiteResults.push({
                    site: site.name,
                    category: site.category,
                    level,
                    levelName: (0, logger_1.getLevelName)(level),
                    attempts: attemptsPerCase,
                    successes: 0,
                    failures: attemptsPerCase,
                    successRate: '0%',
                    avgDuration: 'N/A',
                    results: [],
                });
            }
            await manager.cleanup();
            continue;
        }
        (0, logger_1.logSuccess)(`Level ${level} authenticated. Starting site tests...`, level);
        // Level 3 (Patchright): reuse the auth page to avoid session isolation bug
        const usePageReuse = level === 3;
        const reusablePage = usePageReuse ? (authResult.page ?? undefined) : undefined;
        if (usePageReuse) {
            (0, logger_1.logInfo)('Using page.goto() reuse mode (Level 3 session isolation fix)', level);
        }
        for (const site of sites) {
            (0, logger_1.logDivider)();
            (0, logger_1.logInfo)(`Testing: ${site.name} (${site.category}) - Difficulty: ${site.difficulty}`, level);
            const results = [];
            for (let attempt = 1; attempt <= attemptsPerCase; attempt++) {
                (0, logger_1.logInfo)(`  Attempt ${attempt}/${attemptsPerCase}...`, level);
                const result = await runSingleTest(authResult.context, site, level, attempt, reusablePage);
                results.push(result);
                if (result.success) {
                    (0, logger_1.logSuccess)(`  ✓ Attempt ${attempt}: Login verified (${result.duration}ms)`, level);
                }
                else {
                    (0, logger_1.logError)(`  ✗ Attempt ${attempt}: ${result.error || 'Login not verified'} (${result.duration}ms)`, level);
                }
                if (attempt < attemptsPerCase) {
                    await new Promise((resolve) => setTimeout(resolve, 1000));
                }
            }
            const successes = results.filter((r) => r.success).length;
            const failures = results.filter((r) => !r.success).length;
            const totalDuration = results.reduce((sum, r) => sum + r.duration, 0);
            const avgDuration = results.length > 0 ? Math.round(totalDuration / results.length) : 0;
            const successRate = `${Math.round((successes / attemptsPerCase) * 100)}%`;
            const suiteResult = {
                site: site.name,
                category: site.category,
                level,
                levelName: (0, logger_1.getLevelName)(level),
                attempts: attemptsPerCase,
                successes,
                failures,
                successRate,
                avgDuration: `${avgDuration}ms`,
                results,
            };
            allSuiteResults.push(suiteResult);
            if (successes === attemptsPerCase) {
                (0, logger_1.logSuccess)(`  ${site.name}: ${successRate} success rate (${avgDuration}ms avg)`, level);
            }
            else if (successes > 0) {
                (0, logger_1.logWarn)(`  ${site.name}: ${successRate} success rate (${avgDuration}ms avg)`, level);
            }
            else {
                (0, logger_1.logError)(`  ${site.name}: ${successRate} success rate`, level);
            }
        }
        await manager.cleanup();
    }
    return allSuiteResults;
}
function printTestReport(results) {
    (0, logger_1.logBanner)('TEST REPORT');
    process.stderr.write('\n');
    process.stderr.write('┌────────────────────────┬──────────┬────────────────────────┬──────┬──────┬──────────┬──────────┐\n');
    process.stderr.write('│ Site                   │ Category │ Level                  │ Pass │ Fail │ Rate     │ Avg Time │\n');
    process.stderr.write('├────────────────────────┼──────────┼────────────────────────┼──────┼──────┼──────────┼──────────┤\n');
    for (const r of results) {
        const site = r.site.padEnd(22);
        const cat = r.category.slice(0, 8).padEnd(8);
        const lvl = `L${r.level}:${r.levelName}`.slice(0, 22).padEnd(22);
        const pass = String(r.successes).padStart(4);
        const fail = String(r.failures).padStart(4);
        const rate = r.successRate.padStart(8);
        const time = r.avgDuration.padStart(8);
        process.stderr.write(`│ ${site} │ ${cat} │ ${lvl} │ ${pass} │ ${fail} │ ${rate} │ ${time} │\n`);
    }
    process.stderr.write('└────────────────────────┴──────────┴────────────────────────┴──────┴──────┴──────────┴──────────┘\n');
    const totalTests = results.reduce((sum, r) => sum + r.attempts, 0);
    const totalPass = results.reduce((sum, r) => sum + r.successes, 0);
    const totalFail = results.reduce((sum, r) => sum + r.failures, 0);
    const overallRate = totalTests > 0 ? Math.round((totalPass / totalTests) * 100) : 0;
    process.stderr.write(`\nOverall: ${totalPass}/${totalTests} passed (${overallRate}%)\n`);
}
//# sourceMappingURL=test-runner.js.map