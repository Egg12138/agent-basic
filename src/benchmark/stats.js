import { parseBenchmarkCommand } from "./bash-tools.js";

function safeParseJson(text) {
  if (typeof text !== "string" || text.trim() === "") {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {}

  const fencedMatch = text.match(/```json\s*([\s\S]*?)\s*```/i);
  if (!fencedMatch) {
    return null;
  }

  try {
    return JSON.parse(fencedMatch[1]);
  } catch {
    return null;
  }
}

function normalizeToolAction(toolCall) {
  if (!toolCall) {
    return null;
  }

  if (toolCall.name === "run_benchmark_bash") {
    const parsed = parseBenchmarkCommand(toolCall.arguments?.command || "");
    return parsed.ok ? parsed.commandName : null;
  }

  if (toolCall.name === "mcp__fetch_benchmark_dataset") {
    return "fetch";
  }

  if (toolCall.name === "mcp__interpret_benchmark_dataset") {
    return "interpret";
  }

  if (toolCall.name === "mcp__fetch_and_interpret_benchmark_dataset") {
    return "fetch_and_interpret";
  }

  return null;
}

function average(records, key) {
  if (records.length === 0) {
    return 0;
  }

  return records.reduce((sum, record) => sum + (record[key] ?? 0), 0) / records.length;
}

export function evaluateScenarioTrace({ scenario, trace }) {
  const finalPayload = safeParseJson(trace.finalText);
  const findings = Array.isArray(finalPayload?.findings) ? finalPayload.findings : [];
  const matchedFacts = scenario.requiredFacts.filter((fact) => findings.includes(fact));
  const forbiddenFacts = scenario.forbiddenClaims.filter((fact) => findings.includes(fact));
  const invalidToolCalls = trace.toolResults.filter((result) => result.ok === false).length;
  const firstAction = normalizeToolAction(trace.toolCalls[0]);
  const expectedFirstAction = scenario.expectedToolPath?.[0] ?? null;
  const toolSelectionAccuracy =
    firstAction === expectedFirstAction ||
    (firstAction === "fetch_and_interpret" && expectedFirstAction === "fetch")
      ? 1
      : 0;

  const factCoverage =
    scenario.requiredFacts.length === 0 ? 1 : matchedFacts.length / scenario.requiredFacts.length;
  const forbiddenClaimRate =
    scenario.forbiddenClaims.length === 0 ? 0 : forbiddenFacts.length / scenario.forbiddenClaims.length;
  const success = invalidToolCalls === 0 && factCoverage === 1 && forbiddenClaimRate === 0;
  const recoverableFailureRate =
    invalidToolCalls > 0 && trace.toolResults.some((result) => result.ok === true) ? 1 : 0;

  return {
    scenarioId: scenario.id,
    mode: trace.mode,
    success,
    invalidToolCalls,
    rounds: trace.rounds,
    toolCallCount: trace.toolCalls.length,
    factCoverage,
    forbiddenClaimRate,
    recoverableFailureRate,
    toolSelectionAccuracy,
    findings
  };
}

export function aggregateBenchmarkResults(records) {
  const byMode = Object.groupBy(records, (record) => record.mode);
  const summaryByMode = {};

  for (const [mode, modeRecords] of Object.entries(byMode)) {
    summaryByMode[mode] = {
      runs: modeRecords.length,
      taskSuccessRate: average(modeRecords, "success"),
      toolSelectionAccuracy: average(modeRecords, "toolSelectionAccuracy"),
      invalidToolCallRate: average(modeRecords, "invalidToolCalls"),
      meanRoundsToFinish: average(modeRecords, "rounds"),
      meanToolCalls: average(modeRecords, "toolCallCount"),
      factCoverage: average(modeRecords, "factCoverage"),
      forbiddenClaimRate: average(modeRecords, "forbiddenClaimRate"),
      recoverableFailureRate: average(modeRecords, "recoverableFailureRate")
    };
  }

  return {
    totalRuns: records.length,
    byMode: summaryByMode
  };
}
