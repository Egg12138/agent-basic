function formatMetric(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function pickTopReason(primaryFailureReasons = {}) {
  const entries = Object.entries(primaryFailureReasons);
  if (entries.length === 0) {
    return "none";
  }

  return entries.sort((left, right) => right[1] - left[1])[0][0];
}

export function renderProviderMatrixMarkdown(results) {
  const rows = results.map(({ providerLabel, summary }) => {
    if (!summary) {
      return `| ${providerLabel} | error | error | error | error | error | error |`;
    }

    const bash = summary.byMode.bash || {};
    const mcp = summary.byMode.mcp || {};

    return `| ${providerLabel} | ${formatMetric(bash.taskSuccessRate || 0)} | ${formatMetric(mcp.taskSuccessRate || 0)} | ${formatMetric(bash.invalidToolCallRate || 0)} | ${formatMetric(mcp.invalidToolCallRate || 0)} | ${pickTopReason(bash.primaryFailureReasons)} | ${pickTopReason(mcp.primaryFailureReasons)} |`;
  });
  const errorRows = results
    .filter((result) => result.error)
    .map((result) => `- ${result.providerLabel}: ${result.error.message}`);

  return [
    "# Provider Comparison",
    "",
    "| provider | bash success | mcp success | bash invalid calls | mcp invalid calls | top bash failure | top mcp failure |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## Provider Errors",
    "",
    ...(errorRows.length > 0 ? errorRows : ["No provider-level errors captured."])
  ].join("\n");
}
