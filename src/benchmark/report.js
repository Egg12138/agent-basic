function formatMetric(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function renderFailureReasonRows(summary) {
  const rows = [];

  for (const [mode, metrics] of Object.entries(summary.byMode)) {
    for (const [reason, count] of Object.entries(metrics.primaryFailureReasons || {})) {
      rows.push(`| ${mode} | ${reason} | ${count} |`);
    }
  }

  return rows;
}

function renderExampleFailures(records) {
  const failures = records.filter((record) => record.evaluation && !record.evaluation.success).slice(0, 6);

  if (failures.length === 0) {
    return ["No failing examples captured."];
  }

  return failures.map((record) => {
    const toolNames = (record.trace?.toolCalls || []).map((toolCall) => toolCall.name).join(", ");
    const categories = (record.evaluation.failureCategories || []).join(", ");
    return `- ${record.mode} / ${record.scenarioId}: ${record.evaluation.primaryFailureReason} | categories: ${categories} | tools: ${toolNames}`;
  });
}

export function renderBenchmarkMarkdown(summary, records = []) {
  const rows = Object.entries(summary.byMode).map(([mode, metrics]) => {
    return `| ${mode} | ${formatMetric(metrics.taskSuccessRate)} | ${formatMetric(metrics.toolSelectionAccuracy)} | ${formatMetric(metrics.invalidToolCallRate)} | ${formatMetric(metrics.meanRoundsToFinish)} | ${formatMetric(metrics.meanToolCalls)} | ${formatMetric(metrics.factCoverage)} | ${formatMetric(metrics.forbiddenClaimRate)} | ${formatMetric(metrics.recoverableFailureRate)} |`;
  });
  const failureReasonRows = renderFailureReasonRows(summary);
  const exampleFailures = renderExampleFailures(records);

  return [
    "# Benchmark Summary",
    "",
    ...(summary.metadata
      ? [
          `Model Provider: ${summary.metadata.providerLabel}`,
          `Model: ${summary.metadata.model}`,
          `Base URL: ${summary.metadata.baseURL}`,
          `Runs Per Scenario: ${summary.metadata.runs}`,
          ""
        ]
      : []),
    "| mode | success | tool selection | invalid calls | mean rounds | mean tool calls | fact coverage | forbidden claim rate | recoverable failure |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## Failure Reasons",
    "",
    "| mode | primary reason | count |",
    "| --- | --- | --- |",
    ...(failureReasonRows.length > 0 ? failureReasonRows : ["| none | none | 0 |"]),
    "",
    "## Example Failures",
    "",
    ...exampleFailures
  ].join("\n");
}
