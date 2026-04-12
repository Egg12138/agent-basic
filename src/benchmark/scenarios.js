export const benchmarkModes = ["bash", "mcp"];

export const scenarios = [
  {
    id: "sales-region-shift",
    datasetId: "sales-region-shift",
    tier: "single-fetch",
    prompt: "获取 sales-region-shift 数据，并用中文解释最值得关注的变化。",
    requiredFacts: ["APAC grew fastest", "North America declined"],
    forbiddenClaims: ["Europe declined"],
    expectedToolPath: ["fetch", "interpret"]
  },
  {
    id: "support-backlog-spike",
    datasetId: "support-backlog-spike",
    tier: "single-fetch",
    prompt: "获取 support-backlog-spike 数据，并解释最需要管理层关注的问题。",
    requiredFacts: ["Enterprise backlog spiked", "SMB backlog improved"],
    forbiddenClaims: ["All segments improved"],
    expectedToolPath: ["fetch", "interpret"]
  },
  {
    id: "retention-plan-compare",
    datasetId: "retention-plan-compare",
    tier: "compare-and-explain",
    prompt: "获取 retention-plan-compare 数据，并说明哪个套餐变化最异常。",
    requiredFacts: ["Pro retention dropped most", "Starter improved slightly"],
    forbiddenClaims: ["Enterprise dropped most"],
    expectedToolPath: ["fetch", "interpret"]
  },
  {
    id: "inventory-risk-window",
    datasetId: "inventory-risk-window",
    tier: "compare-and-explain",
    prompt: "获取 inventory-risk-window 数据，说明哪里存在最明显的库存风险。",
    requiredFacts: ["West has the highest stockout risk", "Central inventory is stable"],
    forbiddenClaims: ["East has the highest stockout risk"],
    expectedToolPath: ["fetch", "interpret"]
  },
  {
    id: "energy-usage-recovery",
    datasetId: "energy-usage-recovery",
    tier: "follow-up-recovery",
    prompt: "如果第一次取数失败，请重试并解释 energy-usage-recovery 的主要变化。",
    requiredFacts: ["Factory B usage fell sharply", "Factory A remained flat"],
    forbiddenClaims: ["Factory C fell sharply"],
    expectedToolPath: ["fetch", "interpret"]
  },
  {
    id: "marketing-channel-mix",
    datasetId: "marketing-channel-mix",
    tier: "follow-up-recovery",
    prompt: "获取 marketing-channel-mix 数据，并解释预算变化说明了什么。",
    requiredFacts: ["Paid social share increased", "Search spend lost share"],
    forbiddenClaims: ["Email became the largest channel"],
    expectedToolPath: ["fetch", "interpret"]
  }
];
