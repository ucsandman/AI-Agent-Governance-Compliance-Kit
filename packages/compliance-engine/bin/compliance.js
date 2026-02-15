#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { loadFramework, listFrameworks, mapPolicies } from '../src/mapper.js';
import { generateMarkdownReport, generateJsonReport } from '../src/reporter.js';
import { analyzeGaps, generateGapMarkdown } from '../src/analyzer.js';

function usage() {
  console.log(`compliance — AI Agent Governance Compliance Kit

Commands:
  map       Map policies to a regulatory framework
  report    Generate compliance report from a map
  gaps      Run gap analysis on a compliance map
  frameworks  List available frameworks

Options:
  --policy <file>       Path to guardrailgen YAML policy file
  --framework <id>      Framework to map against (soc2, iso27001, gdpr)
  --map <file>          Path to compliance map JSON (for report/gaps)
  --out <file>          Output file path
  --format <md|json>    Output format (default: md)
`);
}

function loadPolicy(file) {
  const txt = fs.readFileSync(file, 'utf8');
  return yaml.load(txt);
}

function parseArgs(args) {
  const parsed = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].slice(2);
      const value = args[i + 1];
      parsed[key] = value;
      i++;
    }
  }
  return parsed;
}

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  usage();
  process.exit(0);
}

const cmd = args[0];

try {
  if (cmd === 'frameworks') {
    const frameworks = listFrameworks();
    console.log('Available frameworks:');
    for (const fw of frameworks) {
      const def = loadFramework(fw);
      console.log(`  ${fw} — ${def.framework} (${def.controls.length} controls)`);
    }
    process.exit(0);
  }

  if (cmd === 'map') {
    const opts = parseArgs(args.slice(1));
    if (!opts.policy) throw new Error('--policy <guardrails.yml> required');
    if (!opts.framework) throw new Error('--framework <id> required (run "compliance frameworks" to list)');
    
    const policyDoc = loadPolicy(opts.policy);
    const framework = loadFramework(opts.framework);
    const complianceMap = mapPolicies(policyDoc, framework);
    
    const output = JSON.stringify(complianceMap, null, 2);
    
    if (opts.out) {
      fs.writeFileSync(opts.out, output);
      console.log(`✓ Compliance map saved to ${opts.out}`);
      console.log(`  Coverage: ${complianceMap.summary.coverage_percentage}%`);
      console.log(`  Covered: ${complianceMap.summary.covered}/${complianceMap.summary.total_controls}`);
      console.log(`  Gaps: ${complianceMap.summary.gaps}`);
    } else {
      console.log(output);
    }
    process.exit(0);
  }

  if (cmd === 'report') {
    const opts = parseArgs(args.slice(1));
    if (!opts.map) throw new Error('--map <compliance-map.json> required');
    
    const mapData = JSON.parse(fs.readFileSync(opts.map, 'utf8'));
    const format = opts.format || 'md';
    
    let content;
    if (format === 'md') {
      content = generateMarkdownReport(mapData);
    } else if (format === 'json') {
      content = generateJsonReport(mapData);
    } else {
      throw new Error(`Unsupported format: ${format}`);
    }
    
    if (opts.out) {
      fs.writeFileSync(opts.out, content);
      console.log(`✓ ${format.toUpperCase()} compliance report saved to ${opts.out}`);
    } else {
      console.log(content);
    }
    process.exit(0);
  }

  if (cmd === 'gaps') {
    const opts = parseArgs(args.slice(1));
    if (!opts.map) throw new Error('--map <compliance-map.json> required');
    
    const mapData = JSON.parse(fs.readFileSync(opts.map, 'utf8'));
    const analysis = analyzeGaps(mapData);
    
    const format = opts.format || 'md';
    let content;
    if (format === 'md') {
      content = generateGapMarkdown(analysis);
    } else {
      content = JSON.stringify(analysis, null, 2);
    }
    
    if (opts.out) {
      fs.writeFileSync(opts.out, content);
      console.log(`✓ Gap analysis saved to ${opts.out}`);
      console.log(`  Risk Level: ${analysis.risk_assessment.overall_risk}`);
      console.log(`  Remediation Items: ${analysis.summary.total_remediation_items}`);
      console.log(`  Quick Wins: ${analysis.quick_wins.length}`);
    } else {
      console.log(content);
    }
    process.exit(0);
  }

  usage();
  process.exit(1);
} catch (e) {
  console.error(String(e?.message || e));
  process.exit(1);
}
