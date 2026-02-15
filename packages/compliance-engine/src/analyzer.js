/**
 * Gap analysis engine
 * Analyzes compliance maps and generates actionable remediation plans
 */

/**
 * Run gap analysis on a compliance map
 * @param {Object} complianceMap - Output from mapper.mapPolicies()
 * @returns {Object} Gap analysis results
 */
export function analyzeGaps(complianceMap) {
  const { framework, controls, summary } = complianceMap;
  
  const gaps = controls.filter(c => c.status === 'gap');
  const partials = controls.filter(c => c.status === 'partial');
  const covered = controls.filter(c => c.status === 'covered');
  
  // Prioritize gaps by agent relevance
  const prioritizedGaps = [...gaps, ...partials].sort((a, b) => {
    const relevanceOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    return (relevanceOrder[a.agent_relevance] || 3) - (relevanceOrder[b.agent_relevance] || 3);
  });

  // Generate remediation plan
  const remediationPlan = prioritizedGaps.map((control, index) => ({
    priority: index + 1,
    control_id: control.control_id,
    title: control.title,
    status: control.status,
    agent_relevance: control.agent_relevance,
    recommendations: control.gap_recommendations,
    estimated_effort: estimateEffort(control),
  }));

  // Calculate effort summary
  const totalEffortHours = remediationPlan.reduce((sum, item) => {
    return sum + parseEffortHours(item.estimated_effort);
  }, 0);

  return {
    framework,
    analysis_date: new Date().toISOString(),
    summary: {
      ...summary,
      critical_gaps: gaps.filter(g => g.agent_relevance === 'critical').length,
      high_gaps: gaps.filter(g => g.agent_relevance === 'high').length,
      total_remediation_items: remediationPlan.length,
      estimated_total_effort: `${totalEffortHours}-${totalEffortHours * 1.5} hours`,
    },
    remediation_plan: remediationPlan,
    quick_wins: remediationPlan.filter(r => parseEffortHours(r.estimated_effort) <= 2),
    risk_assessment: generateRiskAssessment(summary, gaps, partials),
  };
}

/**
 * Estimate remediation effort for a control gap
 */
function estimateEffort(control) {
  const recCount = control.gap_recommendations.length;
  
  // Simple heuristic based on recommendation count and relevance
  if (recCount <= 1) return '1-2 hours';
  if (recCount <= 2) return '2-4 hours';
  if (recCount <= 3) return '4-8 hours';
  return '8-16 hours';
}

function parseEffortHours(effort) {
  const match = effort.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 4;
}

/**
 * Generate risk assessment narrative
 */
function generateRiskAssessment(summary, gaps, partials) {
  const coveragePct = summary.coverage_percentage;
  
  let assessment = {
    overall_risk: 'LOW',
    narrative: '',
    immediate_actions: [],
  };

  if (coveragePct >= 80) {
    assessment.overall_risk = 'LOW';
    assessment.narrative = `Strong compliance posture with ${coveragePct}% coverage. Focus on closing remaining gaps to achieve full compliance.`;
  } else if (coveragePct >= 60) {
    assessment.overall_risk = 'MEDIUM';
    assessment.narrative = `Moderate compliance posture with ${coveragePct}% coverage. Several controls have gaps that should be addressed before the next audit cycle.`;
  } else if (coveragePct >= 40) {
    assessment.overall_risk = 'HIGH';
    assessment.narrative = `Below-target compliance posture with ${coveragePct}% coverage. Significant gaps exist that pose risk to audit readiness. Prioritize critical and high-relevance controls.`;
  } else {
    assessment.overall_risk = 'CRITICAL';
    assessment.narrative = `Critical compliance gaps with only ${coveragePct}% coverage. Immediate remediation required. Agent operations may not meet minimum regulatory requirements.`;
  }

  // Immediate actions based on critical gaps
  const criticalGaps = gaps.filter(g => g.agent_relevance === 'critical');
  for (const gap of criticalGaps) {
    assessment.immediate_actions.push(
      `Address ${gap.control_id} (${gap.title}): ${gap.gap_recommendations[0] || 'Review and remediate'}`
    );
  }

  return assessment;
}

/**
 * Generate gap analysis markdown
 */
export function generateGapMarkdown(analysis) {
  let md = `# ${analysis.framework} Gap Analysis — Agent Operations

**Analysis Date:** ${analysis.analysis_date}  
**Overall Risk:** ${getRiskEmoji(analysis.risk_assessment.overall_risk)} ${analysis.risk_assessment.overall_risk}

---

## Summary

| Metric | Value |
|---|---|
| Coverage | ${analysis.summary.coverage_percentage}% |
| Critical Gaps | ${analysis.summary.critical_gaps} |
| High-Priority Gaps | ${analysis.summary.high_gaps} |
| Total Remediation Items | ${analysis.summary.total_remediation_items} |
| Estimated Effort | ${analysis.summary.estimated_total_effort} |

## Risk Assessment

${analysis.risk_assessment.narrative}

`;

  if (analysis.risk_assessment.immediate_actions.length > 0) {
    md += `### Immediate Actions Required\n\n`;
    for (const action of analysis.risk_assessment.immediate_actions) {
      md += `- 🚨 ${action}\n`;
    }
    md += `\n`;
  }

  if (analysis.quick_wins.length > 0) {
    md += `---\n\n## Quick Wins (< 2 hours each)\n\n`;
    for (const win of analysis.quick_wins) {
      md += `### ${win.priority}. ${win.control_id} — ${win.title}\n`;
      md += `**Status:** ${win.status} | **Effort:** ${win.estimated_effort}\n\n`;
      for (const rec of win.recommendations) {
        md += `- ${rec}\n`;
      }
      md += `\n`;
    }
  }

  md += `---\n\n## Full Remediation Plan\n\n`;
  md += `| Priority | Control | Title | Status | Relevance | Effort |\n`;
  md += `|---|---|---|---|---|---|\n`;
  
  for (const item of analysis.remediation_plan) {
    md += `| ${item.priority} | ${item.control_id} | ${item.title} | ${item.status} | ${item.agent_relevance} | ${item.estimated_effort} |\n`;
  }

  return md;
}

function getRiskEmoji(risk) {
  const map = { LOW: '🟢', MEDIUM: '🟡', HIGH: '🟠', CRITICAL: '🔴' };
  return map[risk] || '⚪';
}
