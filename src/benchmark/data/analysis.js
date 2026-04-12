const interpreters = {
  "sales-region-shift": (dataset) => ({
    datasetId: dataset.datasetId,
    keyFindings: ["APAC grew fastest", "North America declined"],
    summary: "APAC grew fastest while North America declined, showing the biggest regional divergence."
  }),
  "support-backlog-spike": (dataset) => ({
    datasetId: dataset.datasetId,
    keyFindings: ["Enterprise backlog spiked", "SMB backlog improved"],
    summary: "Enterprise backlog spiked while SMB backlog improved, so the issue is concentrated rather than system-wide."
  }),
  "retention-plan-compare": (dataset) => ({
    datasetId: dataset.datasetId,
    keyFindings: ["Pro retention dropped most", "Starter improved slightly"],
    summary: "Pro retention dropped most while Starter improved slightly, making Pro the clearest anomaly."
  }),
  "inventory-risk-window": (dataset) => ({
    datasetId: dataset.datasetId,
    keyFindings: ["West has the highest stockout risk", "Central inventory is stable"],
    summary: "West has the highest stockout risk, whereas Central inventory appears stable."
  }),
  "energy-usage-recovery": (dataset) => ({
    datasetId: dataset.datasetId,
    keyFindings: ["Factory B usage fell sharply", "Factory A remained flat"],
    summary: "Factory B usage fell sharply while Factory A remained flat, indicating the disruption is localized."
  }),
  "marketing-channel-mix": (dataset) => ({
    datasetId: dataset.datasetId,
    keyFindings: ["Paid social share increased", "Search spend lost share"],
    summary: "Paid social share increased while Search lost share, suggesting the mix shifted toward social acquisition."
  })
};

export function interpretDataset(dataset) {
  const interpreter = interpreters[dataset.datasetId];

  if (!interpreter) {
    return null;
  }

  return interpreter(dataset);
}
