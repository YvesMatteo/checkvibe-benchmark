import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sarifToFindings } from './sarif-to-findings.mjs';

test('SARIF results become findings with a class from the CWE tag', () => {
    const sarif = {
        runs: [{
            tool: { driver: { rules: [
                { id: 'js.sql-concat', properties: { tags: ['CWE-89: SQL Injection'] } },
                { id: 'other-tool/js/xss', properties: { tags: ['security', 'external/cwe/cwe-079'] } },
                { id: 'style.rule', properties: { tags: ['maintainability'] } },
            ] } },
            results: [
                { ruleId: 'js.sql-concat', level: 'error', message: { text: 'query built from input' }, locations: [{ physicalLocation: { artifactLocation: { uri: 'src/db.ts' }, region: { startLine: 9 } } }] },
                { ruleId: 'other-tool/js/xss', level: 'warning', message: { text: 'xss' }, locations: [{ physicalLocation: { artifactLocation: { uri: 'file://src/page.tsx' }, region: { startLine: 3 } } }] },
                { ruleId: 'style.rule', level: 'note', message: { text: 'style' }, locations: [{ physicalLocation: { artifactLocation: { uri: 'src/a.ts' } } }] },
            ],
        }],
    };
    const f = sarifToFindings(sarif);
    assert.deepEqual(f.map((x) => [x.class, x.file, x.line, x.severity]), [
        ['sqli', 'src/db.ts', 9, 'high'],
        ['xss', 'src/page.tsx', 3, 'medium'],
        ['other', 'src/a.ts', null, 'low'],
    ]);
});
