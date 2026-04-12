import { interpretDataset } from "./analysis.js";
import { getBenchmarkDataset } from "./datasets.js";

function notFound(datasetId) {
  return {
    ok: false,
    datasetId,
    error: {
      code: "DATASET_NOT_FOUND",
      message: `Unknown benchmark dataset: ${datasetId}`
    }
  };
}

export async function fetchBenchmarkDataset(datasetId) {
  const dataset = getBenchmarkDataset(datasetId);
  if (!dataset) {
    return notFound(datasetId);
  }

  return {
    ok: true,
    datasetId,
    rows: dataset.rows
  };
}

export async function interpretBenchmarkDataset(datasetId) {
  const dataset = getBenchmarkDataset(datasetId);
  if (!dataset) {
    return notFound(datasetId);
  }

  const interpretation = interpretDataset(dataset);
  return {
    ok: true,
    datasetId,
    keyFindings: interpretation.keyFindings,
    summary: interpretation.summary
  };
}

export async function fetchAndInterpretDataset(datasetId) {
  const dataset = getBenchmarkDataset(datasetId);
  if (!dataset) {
    return notFound(datasetId);
  }

  const interpretation = interpretDataset(dataset);
  return {
    ok: true,
    datasetId,
    rows: dataset.rows,
    keyFindings: interpretation.keyFindings,
    summary: interpretation.summary
  };
}
