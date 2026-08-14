# AI Agent Governance Compliance Kit

Map your agent guardrails to regulatory frameworks. Generate audit-ready compliance reports. Prove your agents are safe.

## What This Does

You have guardrail policies (via DashClaw or guardrailgen YAML). This tool maps those policies to specific regulatory controls and generates compliance artifacts that auditors actually accept.

**Input:** Your agent policies + guard decision history
**Output:** Compliance reports showing which controls you satisfy, which have gaps, and what to fix

## Supported Frameworks

- **SOC 2** — Trust Service Criteria (CC6, CC7, CC8)
- **ISO 27001** — Annex A controls (A.5-A.18)
- **GDPR** — Articles 5, 6, 25, 30, 32, 35
- **NIST AI RMF** — Govern, Map, Measure, Manage functions
- **Singapore IMDA** — Model Framework for Agentic AI (January 2026)

## Quick Start

### 1. Install

```bash
cd packages/compliance-engine
npm install
```

### 2. Map Your Policies

```bash
# From a guardrailgen YAML file
node bin/compliance.js map \
  --policy path/to/guardrails.yml \
  --framework soc2 \
  --out compliance-map.json

# From a live DashClaw instance
node bin/compliance.js map \
  --dashclaw-url https://dash.example.com \
  --api-key oc_live_xxx \
  --framework soc2 \
  --out compliance-map.json
```

### 3. Generate Compliance Report

```bash
node bin/compliance.js report \
  --map compliance-map.json \
  --out COMPLIANCE-REPORT.md
```

### 4. Run Gap Analysis

```bash
node bin/compliance.js gaps \
  --map compliance-map.json \
  --out GAPS.md
```

## Example Output

### Compliance Report (SOC 2)

```markdown
# SOC 2 Compliance Report — Agent Operations
Generated: 2026-02-15

## Summary
- Controls Covered: 8/12 (67%)
- Controls with Gaps: 4
- Risk Level: MEDIUM

## Control Coverage

### CC6.1 — Logical Access Security ✅ COVERED
Policies: all_exec_commands_blocked, destructive_operations_blocked
Evidence: 142 guard decisions enforced in last 30 days, 0 bypasses

### CC6.6 — External System Interfaces ✅ COVERED
Policies: all_external_comms_require_approval
Evidence: 89 approval requests, 84 approved, 5 denied

### CC7.2 — System Monitoring ⚠️ PARTIAL
Policies: (DashClaw observability active)
Gap: No automated anomaly detection policy configured
Recommendation: Add behavioral_anomaly policy type

### CC8.1 — Change Management ❌ GAP
Policies: None
Recommendation: Add policy versioning and dry-run mode
```

## Architecture

```
policies/           # Regulatory framework definitions
  soc2.json         # SOC 2 control definitions + policy mappings
  iso27001.json     # ISO 27001 Annex A mappings
  gdpr.json         # GDPR article mappings
  nist-ai-rmf.json  # NIST AI Risk Management Framework
  imda-agentic.json # Singapore IMDA Agentic AI Framework

packages/
  compliance-engine/ # Core mapping + report engine
    src/
      mapper.js     # Policy → control mapping logic
      analyzer.js   # Gap analysis engine
      reporter.js   # Report generators (MD, JSON, PDF)
      frameworks/   # Framework-specific logic
    bin/
      compliance.js # CLI entry point

templates/          # Report templates
  soc2-report.md
  iso27001-report.md
  executive-summary.md
```

## How It Works

1. **Load policies** from guardrailgen YAML or DashClaw API
2. **Match policies to controls** using the framework definition files
3. **Score coverage** (covered, partial, gap) per control
4. **Pull evidence** from DashClaw guard decisions (optional)
5. **Generate report** with coverage matrix, gaps, and recommendations

## Integration with DashClaw

When connected to a live DashClaw instance, the Compliance Kit can:
- Pull real guard decision data for evidence
- Count enforcement actions per policy
- Track approval rates and response times
- Include signal detection history
- Generate time-windowed reports (monthly, quarterly, annual)

## Roadmap

- [x] Project scaffolding + framework definitions
- [ ] SOC 2 framework definition (control → policy mapping)
- [ ] Policy mapper (match policies to controls)
- [ ] Gap analyzer
- [ ] Markdown report generator
- [ ] DashClaw evidence integration
- [ ] ISO 27001 framework definition
- [ ] GDPR framework definition
- [ ] NIST AI RMF framework definition
- [ ] Singapore IMDA framework definition
- [ ] Self-assessment questionnaire
- [ ] Executive summary generator
- [ ] CI integration (compliance check on every PR)

## Status

**In Development** — Framework definitions and core engine under construction.

## License

MIT

## Support

If my tools save you time, you can support my work here:

[![Sponsor on GitHub](https://img.shields.io/badge/GitHub%20Sponsors-%E2%9D%A4-db61a2?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/ucsandman)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-%E2%98%95-ffdd00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/wes_sander)
