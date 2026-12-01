import { strict as assert } from "node:assert";
import {
  determinePortfolioRecommendation,
  fallbackRecommendationRationale,
  getPortfolioSellRules,
  isHardLockedSell,
  type RecommendationRuleInput,
} from "@/lib/portfolio-recommendations";

const base: RecommendationRuleInput = {
  isHeld: true,
  currentPrice: 100,
  intendedBuyPrice: null,
  intendedSellPrice: null,
  trimAtGainPercent: null,
  globalGainThresholdPercent: 25,
  unrealizedGainPercent: null,
  rangeStatus: "on-target",
  driftPercent: 0,
  forecastTargetPrice: null,
  forecastHighCase: null,
  streetTargetMean: null,
  streetTargetHigh: null,
};

function action(input: Partial<RecommendationRuleInput>) {
  return determinePortfolioRecommendation({ ...base, ...input }).action;
}

assert.equal(
  action({ unrealizedGainPercent: 40, trimAtGainPercent: 30 }),
  "TRIM",
  "profitable holdings above trim threshold should trim",
);

assert.equal(
  action({ currentPrice: 150, forecastHighCase: 140 }),
  "SELL",
  "price above bull case should sell",
);

assert.equal(
  action({ rangeStatus: "underweight", driftPercent: -3 }),
  "BUY",
  "underweight positions should buy",
);

assert.equal(
  action({ isHeld: false, currentPrice: null }),
  "BUY",
  "target-only rows should buy",
);

assert.equal(
  action({
    currentPrice: 150,
    forecastHighCase: 140,
    unrealizedGainPercent: 80,
    trimAtGainPercent: 30,
    rangeStatus: "underweight",
    driftPercent: -5,
  }),
  "SELL",
  "sell should win priority conflicts over trim and buy",
);

const sellInput = {
  ...base,
  currentPrice: 2_076_603,
  streetTargetMean: 2_076_603,
  streetTargetHigh: 2_500_000,
  intendedSellPrice: 2_200_000,
};
assert.equal(determinePortfolioRecommendation(sellInput).hardLocked, true);
assert.deepEqual(
  getPortfolioSellRules({ ...sellInput, currentPrice: 2_000_000 }),
  [],
  "a price below every sell threshold clears the hard lock",
);
assert.equal(
  getPortfolioSellRules({
    ...sellInput,
    currentPrice: 2_000_000,
    intendedSellPrice: 1_950_000,
  }).length,
  1,
  "the lock survives while another sell rule still matches",
);
assert.equal(
  isHardLockedSell(
    "Hard-locked SELL because the stock is already above the street mean target",
  ),
  true,
);
assert.equal(
  isHardLockedSell("Price is at or above the active bull case"),
  true,
);
assert.equal(isHardLockedSell("Exit due to deteriorating margins"), false);
assert.equal(
  isHardLockedSell(
    fallbackRecommendationRationale(
      determinePortfolioRecommendation(sellInput),
    ),
  ),
  true,
);

console.log("portfolio recommendation tests passed");
