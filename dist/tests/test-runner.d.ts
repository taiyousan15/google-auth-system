import type { AuthLevel, TestResult, TestSiteConfig } from '../types';
interface TestSuiteResult {
    site: string;
    category: string;
    level: AuthLevel;
    levelName: string;
    attempts: number;
    successes: number;
    failures: number;
    successRate: string;
    avgDuration: string;
    results: TestResult[];
}
export declare function runTestSuite(sites: TestSiteConfig[], levels?: AuthLevel[], attemptsPerCase?: number): Promise<TestSuiteResult[]>;
export declare function printTestReport(results: TestSuiteResult[]): void;
export {};
//# sourceMappingURL=test-runner.d.ts.map