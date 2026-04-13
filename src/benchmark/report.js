function formatMetric(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export function renderBenchmarkMarkdown(summary) {
  const rows = Object.entries(summary.byMode).map(([mode, metrics]) => {
    return `| ${mode} | ${formatMetric(metrics.taskSuccessRate)} | ${formatMetric(metrics.toolSelectionAccuracy)} | ${formatMetric(metrics.invalidToolCallRate)} | ${formatMetric(metrics.meanRoundsToFinish)} | ${formatMetric(metrics.meanToolCalls)} | ${formatMetric(metrics.factCoverage)} | ${formatMetric(metrics.forbiddenClaimRate)} | ${formatMetric(metrics.recoverableFailureRate)} |`;
  });

  return [
    "# Benchmark Summary",
    "",
    "| mode | success | tool selection | invalid calls | mean rounds | mean tool calls | fact coverage | forbidden claim rate | recoverable failure |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows
  ].join("\n");
}
