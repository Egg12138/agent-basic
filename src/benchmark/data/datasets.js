export const benchmarkDatasets = {
  "sales-region-shift": {
    datasetId: "sales-region-shift",
    unit: "growth_pct",
    rows: [
      { region: "APAC", growthPct: 18 },
      { region: "Europe", growthPct: 4 },
      { region: "Latin America", growthPct: 7 },
      { region: "North America", growthPct: -3 }
    ]
  },
  "support-backlog-spike": {
    datasetId: "support-backlog-spike",
    unit: "tickets",
    rows: [
      { segment: "Enterprise", backlogChange: 42 },
      { segment: "Mid-Market", backlogChange: 9 },
      { segment: "SMB", backlogChange: -12 }
    ]
  },
  "retention-plan-compare": {
    datasetId: "retention-plan-compare",
    unit: "retention_pct",
    rows: [
      { plan: "Starter", retentionChange: 2 },
      { plan: "Pro", retentionChange: -8 },
      { plan: "Enterprise", retentionChange: -1 }
    ]
  },
  "inventory-risk-window": {
    datasetId: "inventory-risk-window",
    unit: "risk_index",
    rows: [
      { region: "West", stockoutRisk: 84 },
      { region: "East", stockoutRisk: 58 },
      { region: "Central", stockoutRisk: 35 }
    ]
  },
  "energy-usage-recovery": {
    datasetId: "energy-usage-recovery",
    unit: "usage_delta_pct",
    rows: [
      { factory: "Factory A", usageDeltaPct: 0 },
      { factory: "Factory B", usageDeltaPct: -15 },
      { factory: "Factory C", usageDeltaPct: 6 }
    ]
  },
  "marketing-channel-mix": {
    datasetId: "marketing-channel-mix",
    unit: "budget_share_pct",
    rows: [
      { channel: "Paid Social", shareDeltaPct: 11 },
      { channel: "Search", shareDeltaPct: -7 },
      { channel: "Email", shareDeltaPct: -1 },
      { channel: "Partnerships", shareDeltaPct: -3 }
    ]
  }
};

export function getBenchmarkDataset(datasetId) {
  return benchmarkDatasets[datasetId] ?? null;
}
