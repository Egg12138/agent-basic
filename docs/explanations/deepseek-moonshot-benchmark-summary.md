# DeepSeek vs Moonshot Benchmark Summary

## Scope

This note summarizes the provider-matrix benchmark that compares `Bash/CLI toolcall` and `MCP toolcall` across two OpenAI-compatible model endpoints:

- `deepseek-default`
- `moonshot-default`

The benchmark keeps the dataset, interpretation logic, prompts, and scoring rules fixed. Only the model provider changes.

## Run Metadata

- Matrix run id: `2026-04-13T18-47-57.742Z`
- Benchmark date: April 14, 2026
- Modes: `bash`, `mcp`
- Runs per scenario: `1`
- Result files:
  - `.data/benchmark/2026-04-13T18-47-57.742Z.providers.json`
  - `.data/benchmark/2026-04-13T18-47-57.742Z.providers.md`

## Headline Result

For both providers, `MCP` outperformed `Bash`.

Provider comparison:

| provider | bash success | mcp success | bash invalid calls | mcp invalid calls | top bash failure | top mcp failure |
| --- | --- | --- | --- | --- | --- | --- |
| deepseek-default | 0.00 | 0.17 | 0.17 | 0.00 | `wrong_tool_sequence` | `semantic_paraphrase_mismatch` |
| moonshot-default | 0.00 | 0.50 | 0.00 | 0.00 | `wrong_tool_sequence` | `semantic_paraphrase_mismatch` |

## Interpretation

The `bash < mcp` gap persists across both providers, so this is not just a DeepSeek-specific artifact.

For `bash`, the dominant failure pattern is `wrong_tool_sequence`. The model often chooses the benchmark tool, but stops after a `fetch`-style action and does not complete the expected `fetch + interpret` path.

For `mcp`, the dominant failure pattern is `semantic_paraphrase_mismatch`. The model can usually call the typed tool successfully, but sometimes rewrites the canonical findings in the final answer instead of repeating them verbatim.

The Moonshot result is materially stronger than DeepSeek on the MCP path:

- `deepseek-default` MCP success: `0.17`
- `moonshot-default` MCP success: `0.50`

That suggests model quality still matters, but the interface effect remains visible because both providers show the same direction: MCP is more reliable than Bash under this benchmark design.

## Caveats

- This matrix used `runs=1`, so the sample is useful for direction but not yet for stable significance claims.
- The benchmark currently uses exact canonical finding matching, so `semantic_paraphrase_mismatch` can penalize answers that are semantically right but differently phrased.
- Provider instability remains a real variable in matrix runs. The matrix runner now records provider-level failures and timeouts instead of aborting the whole comparison.

## Recommended Next Step

Run the same matrix with `runs=3` or `runs=5` to reduce single-run variance:

```bash
node src/benchmark/matrix-run.js \
  --providers-file benchmark.providers.deepseek-moonshot.json \
  --runs 3 \
  --mode both \
  --provider-timeout-ms 180000
```
