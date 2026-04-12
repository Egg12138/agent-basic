# MCP vs Bash Benchmark Design

## Goal

Measure how a weaker model behaves when it must complete the same fetch-and-explain tasks through two different tool interfaces:

- Bash/CLI tool calling
- MCP tool calling

## Control Variables

To keep the comparison defensible, both modes will share:

- the same datasets
- the same interpretation logic
- the same prompts
- the same evaluation rules

Only the tool interface changes.

## Comparison Shape

The benchmark starts with deterministic synthetic datasets so failures are attributable to tool selection and reasoning, not to network drift or changing real-world data.

Each scenario declares:

- `id`
- `datasetId`
- `prompt`
- `requiredFacts`
- `forbiddenClaims`
- `expectedToolPath`

## MCP Modes

The main benchmark uses the real local MCP runtime via `InMemoryTransport` so the comparison focuses on interface quality rather than process jitter.

A separate smoke test will start the same local MCP server over `stdio` to verify that the benchmark tools also work through a real server process.
