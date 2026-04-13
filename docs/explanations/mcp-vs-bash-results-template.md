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

## Failure Reasons

| mode | primary reason | count |
| --- | --- | --- |
| bash |  |  |
| mcp |  |  |

## Failure Category Notes

- `invalid_tool_call`: 工具参数或命令字符串不合法
- `wrong_tool_sequence`: 路径不对，例如该先 fetch+interpret 却只做了 fetch
- `tool_recovered_but_answer_wrong`: 前面出错后虽然恢复了，但最终答案仍然失败
- `final_json_not_parseable`: 最终输出不符合 machine-readable JSON 要求
- `missing_required_facts`: 最终答案缺少必需事实
- `forbidden_claim_present`: 最终答案出现了被禁止的错误结论
- `semantic_paraphrase_mismatch`: 工具结果里有标准事实，但模型最后做了同义改写，导致 canonical matching 失败

## Interpretation

- If `toolSelectionAccuracy` is much higher for MCP, the weaker model benefits from typed tool schemas and smaller action space.
- If `factCoverage` is similar across modes but `invalidToolCallRate` is worse in Bash, the main problem is interface friction rather than reasoning quality.
- If both modes show low `factCoverage`, the main problem is model reasoning or compliance, not the tool surface.
- If `recoverableFailureRate` is high in Bash, the model can recover after malformed commands but loses stability and extra rounds.

## Notes

- Main benchmark path: real local MCP runtime over `InMemoryTransport`
- Process-level validation: separate real `stdio` smoke test
- Shared truth source: benchmark datasets and interpretation service
