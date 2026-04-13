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

function normalizeToolActions(toolCalls = []) {
  return toolCalls.map((toolCall) => normalizeToolAction(toolCall)).filter(Boolean);
}

function collectToolKeyFindings(toolResults = []) {
  return [
    ...new Set(
      toolResults.flatMap((toolResult) => {
        const keyFindings = toolResult?.result?.structuredContent?.keyFindings;
        return Array.isArray(keyFindings) ? keyFindings : [];
      })
    )
  ];
}

function normalizeEvaluationRecord(item) {
  return item?.evaluation ?? item;
}

function average(records, key) {
  if (records.length === 0) {
    return 0;
  }

  return records.reduce((sum, record) => sum + (record[key] ?? 0), 0) / records.length;
}

function buildFailureCategories({
  finalPayload,
  invalidToolCalls,
  hasSuccessfulToolResult,
  wrongToolSequence,
  missingRequiredFacts,
  forbiddenFacts,
  semanticParaphraseMismatch
}) {
  const categories = [];

  if (!finalPayload) {
    categories.push("final_json_not_parseable");
  }

  if (invalidToolCalls > 0) {
    categories.push("invalid_tool_call");
  }

  if (wrongToolSequence) {
    categories.push("wrong_tool_sequence");
  }

  if (semanticParaphraseMismatch) {
    categories.push("semantic_paraphrase_mismatch");
  }

  if (missingRequiredFacts.length > 0) {
    categories.push("missing_required_facts");
  }

  if (forbiddenFacts.length > 0) {
    categories.push("forbidden_claim_present");
  }

  if (invalidToolCalls > 0 && hasSuccessfulToolResult) {
    categories.push("tool_recovered_but_answer_wrong");
  }

  return categories;
}

function pickPrimaryFailureReason({
  success,
  finalPayload,
  invalidToolCalls,
  hasSuccessfulToolResult,
  wrongToolSequence,
  semanticParaphraseMismatch,
  forbiddenFacts,
  missingRequiredFacts
}) {
  if (success) {
    return null;
  }

  if (!finalPayload) {
    return "final_json_not_parseable";
  }

  if (invalidToolCalls > 0 && !hasSuccessfulToolResult) {
    return "invalid_tool_call";
  }

  if (wrongToolSequence) {
    return "wrong_tool_sequence";
  }

  if (semanticParaphraseMismatch) {
    return "semantic_paraphrase_mismatch";
  }

  if (forbiddenFacts.length > 0) {
    return "forbidden_claim_present";
  }

  if (invalidToolCalls > 0 && hasSuccessfulToolResult) {
    return "tool_recovered_but_answer_wrong";
  }

  if (missingRequiredFacts.length > 0) {
    return "missing_required_facts";
  }

  if (invalidToolCalls > 0) {
    return "invalid_tool_call";
  }

  return "unknown_failure";
}

export function evaluateScenarioTrace({ scenario, trace }) {
  const finalPayload = safeParseJson(trace.finalText);
  const findings = Array.isArray(finalPayload?.findings) ? finalPayload.findings : [];
  const actionSequence = normalizeToolActions(trace.toolCalls);
  const providedKeyFindings = collectToolKeyFindings(trace.toolResults);
  const matchedFacts = scenario.requiredFacts.filter((fact) => findings.includes(fact));
  const missingRequiredFacts = scenario.requiredFacts.filter((fact) => !findings.includes(fact));
  const forbiddenFacts = scenario.forbiddenClaims.filter((fact) => findings.includes(fact));
  const invalidToolCalls = trace.toolResults.filter((result) => result.ok === false).length;
  const hasSuccessfulToolResult = trace.toolResults.some((result) => result.ok === true);
  const firstAction = normalizeToolAction(trace.toolCalls[0]);
  const expectedFirstAction = scenario.expectedToolPath?.[0] ?? null;
  const expectsInterpret = scenario.expectedToolPath?.includes("interpret") ?? false;
  const actualHasInterpret = actionSequence.some(
    (action) => action === "interpret" || action === "fetch_and_interpret"
  );
  const toolSelectionAccuracy =
    firstAction === expectedFirstAction ||
    (firstAction === "fetch_and_interpret" && expectedFirstAction === "fetch")
      ? 1
      : 0;
  const wrongToolSequence = expectsInterpret && !actualHasInterpret;
  const semanticParaphraseMismatch =
    !!finalPayload &&
    invalidToolCalls === 0 &&
    forbiddenFacts.length === 0 &&
    missingRequiredFacts.length > 0 &&
    findings.length > 0 &&
    scenario.requiredFacts.every((fact) => providedKeyFindings.includes(fact));

  const factCoverage =
    scenario.requiredFacts.length === 0 ? 1 : matchedFacts.length / scenario.requiredFacts.length;
  const forbiddenClaimRate =
    scenario.forbiddenClaims.length === 0 ? 0 : forbiddenFacts.length / scenario.forbiddenClaims.length;
  const success = invalidToolCalls === 0 && factCoverage === 1 && forbiddenClaimRate === 0;
  const recoverableFailureRate = invalidToolCalls > 0 && hasSuccessfulToolResult ? 1 : 0;
  const failureCategories = buildFailureCategories({
    finalPayload,
    invalidToolCalls,
    hasSuccessfulToolResult,
    wrongToolSequence,
    missingRequiredFacts,
    forbiddenFacts,
    semanticParaphraseMismatch
  });
  const primaryFailureReason = pickPrimaryFailureReason({
    success,
    finalPayload,
    invalidToolCalls,
    hasSuccessfulToolResult,
    wrongToolSequence,
    semanticParaphraseMismatch,
    forbiddenFacts,
    missingRequiredFacts
  });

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
    findings,
    missingRequiredFacts,
    forbiddenFacts,
    actionSequence,
    primaryFailureReason,
    failureCategories
  };
}

export function aggregateBenchmarkResults(records) {
  const normalizedRecords = records.map((record) => normalizeEvaluationRecord(record));
  const byMode = Object.groupBy(normalizedRecords, (record) => record.mode);
  const summaryByMode = {};

  for (const [mode, modeRecords] of Object.entries(byMode)) {
    const primaryFailureReasons = {};
    const failureCategoryCounts = {};

    for (const record of modeRecords) {
      if (record.primaryFailureReason) {
        primaryFailureReasons[record.primaryFailureReason] =
          (primaryFailureReasons[record.primaryFailureReason] || 0) + 1;
      }

      for (const category of record.failureCategories || []) {
        failureCategoryCounts[category] = (failureCategoryCounts[category] || 0) + 1;
      }
    }

    summaryByMode[mode] = {
      runs: modeRecords.length,
      taskSuccessRate: average(modeRecords, "success"),
      toolSelectionAccuracy: average(modeRecords, "toolSelectionAccuracy"),
      invalidToolCallRate: average(modeRecords, "invalidToolCalls"),
      meanRoundsToFinish: average(modeRecords, "rounds"),
      meanToolCalls: average(modeRecords, "toolCallCount"),
      factCoverage: average(modeRecords, "factCoverage"),
      forbiddenClaimRate: average(modeRecords, "forbiddenClaimRate"),
      recoverableFailureRate: average(modeRecords, "recoverableFailureRate"),
      primaryFailureReasons,
      failureCategoryCounts
    };
  }

  return {
    totalRuns: normalizedRecords.length,
    byMode: summaryByMode
  };
}
