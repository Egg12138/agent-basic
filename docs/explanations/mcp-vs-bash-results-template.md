# MCP vs Bash Results Template

## Summary

- Benchmark date:
- Model:
- Base URL:
- Runs per scenario:
- Modes:

## Headline Outcome

- Which mode had the higher task success rate:
- Which mode had the lower invalid tool call rate:
- Whether the gap is mainly interface-related or reasoning-related:

## Metrics Table

| mode | success | tool selection | invalid calls | mean rounds | mean tool calls | fact coverage | forbidden claim rate | recoverable failure |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| bash |  |  |  |  |  |  |  |  |
| mcp |  |  |  |  |  |  |  |  |

## Interpretation

- If `toolSelectionAccuracy` is much higher for MCP, the weaker model benefits from typed tool schemas and smaller action space.
- If `factCoverage` is similar across modes but `invalidToolCallRate` is worse in Bash, the main problem is interface friction rather than reasoning quality.
- If both modes show low `factCoverage`, the main problem is model reasoning or compliance, not the tool surface.
- If `recoverableFailureRate` is high in Bash, the model can recover after malformed commands but loses stability and extra rounds.

## Notes

- Main benchmark path: real local MCP runtime over `InMemoryTransport`
- Process-level validation: separate real `stdio` smoke test
- Shared truth source: benchmark datasets and interpretation service
