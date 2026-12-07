#!/usr/bin/env node
/**
 * Example adapter: SARIF 2.1 (the standard output format of many scanners)
 * to the benchmark's findings format. The class comes from the rule's CWE tag
 * ("CWE-89", "external/cwe/cwe-089"). A result without a mapped CWE is kept
 * with class "other", so it still counts as a false alarm if it matches no hole.
 *
 *   node scoring/adapters/sarif-to-findings.mjs results.sarif > findings.json
 *
 * shortcut: CWE is a coarse signal (one CWE can fit two classes); write your own
 * class map (see examples/class-map.example.json) when your scanner has rule ids.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CWE_CLASS = {
    89: 'sqli', 79: 'xss', 80: 'xss', 918: 'ssrf', 22: 'path-traversal', 23: 'path-traversal', 35: 'path-traversal', 73: 'path-traversal',
    601: 'open-redirect', 78: 'command-injection', 77: 'command-injection', 88: 'command-injection',
    862: 'missing-authz', 863: 'missing-authz', 285: 'missing-authz', 639: 'idor', 284: 'missing-authz', 306: 'unauth-api',
    798: 'hardcoded-secret', 1392: 'hardcoded-secret', 321: 'hardcoded-secret', 259: 'hardcoded-secret', 522: 'hardcoded-secret',
    942: 'open-cors', 346: 'open-cors', 347: 'weak-jwt', 345: 'weak-jwt', 287: 'weak-jwt', 915: 'mass-assignment', 352: 'csrf',
    614: 'insecure-cookie', 1004: 'insecure-cookie', 209: 'error-leak', 489: 'debug-mode', 540: 'source-map',
};
const SEVERITY = { error: 'high', warning: 'medium', note: 'low', none: 'info' };

const cwesOf = (tags) => (tags ?? []).map((t) => Number(String(t).match(/cwe[-/](\d+)/i)?.[1])).filter(Boolean);

export function sarifToFindings(sarif) {
    const out = [];
    for (const run of sarif.runs ?? []) {
        const rules = new Map((run.tool?.driver?.rules ?? []).map((r) => [r.id, r]));
        for (const r of run.results ?? []) {
            const rule = rules.get(r.ruleId) ?? {};
            const cls = cwesOf([...(rule.properties?.tags ?? []), ...(r.properties?.tags ?? [])]).map((c) => CWE_CLASS[c]).find(Boolean) ?? 'other';
            const loc = r.locations?.[0]?.physicalLocation;
            out.push({
                class: cls,
                file: String(loc?.artifactLocation?.uri ?? '').replace(/^file:\/\//, ''),
                line: loc?.region?.startLine ?? null,
                severity: SEVERITY[r.level ?? rule.defaultConfiguration?.level ?? 'warning'] ?? 'medium',
                id: r.ruleId,
                title: r.message?.text ?? r.ruleId ?? '',
            });
        }
    }
    return out;
}

const IS_MAIN = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (IS_MAIN) {
    if (!process.argv[2]) { console.error('usage: sarif-to-findings.mjs <results.sarif>'); process.exit(2); }
    console.log(JSON.stringify(sarifToFindings(JSON.parse(readFileSync(process.argv[2], 'utf8'))), null, 2));
}
