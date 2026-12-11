import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CAMPUS_TAX_BP, estimateJoin, pooledFeeFor, savingsBetween, soloFees, splitCents, tipFor, type FeeConfig } from "../src/lib/pricing";

const cfg: FeeConfig = {
  soloDeliveryFee: 399,
  soloServiceRateBp: 1500,
  soloSmallOrderFee: 250,
  smallOrderThreshold: 1800,
  groupDeliveryFee: 449,
  pooledServiceRateBp: 300,
  taxRateBp: CAMPUS_TAX_BP,
  feesTaxable: true,
};

describe("pricing", () => {
  it("splitCents always sums to the total", () => {
    for (const [total, n] of [[449, 3], [449, 7], [1, 4], [1000, 1]]) {
      const parts = splitCents(total, n);
      assert.equal(parts.length, n);
      assert.equal(parts.reduce((a, b) => a + b, 0), total);
    }
  });

  it("charges tax on food and on taxable fees", () => {
    const food = 2000; // over the small-order threshold, so only delivery + 15% service apply
    const q = soloFees(cfg, food);
    assert.equal(q.fees, 399 + Math.round((food * 1500) / 10000));
    assert.equal(q.foodTax, Math.round((food * CAMPUS_TAX_BP) / 10000));
    assert.equal(q.feeTax, Math.round((q.fees * CAMPUS_TAX_BP) / 10000));
    assert.equal(q.total, food + q.foodTax + q.fees + q.feeTax);
  });

  it("treats the tax rate as a sane percentage (basis points, not percent x 100)", () => {
    const q = soloFees(cfg, 1000);
    assert.equal(CAMPUS_TAX_BP, 875);
    assert.equal(q.foodTax, 88); // 8.75% of $10.00 = $0.875 -> 88 cents
    assert.ok(q.foodTax / 1000 > 0.05 && q.foodTax / 1000 < 0.12);
  });

  it("charges no tax on fees where fees are not taxable", () => {
    const q = soloFees({ ...cfg, feesTaxable: false }, 1350);
    assert.equal(q.feeTax, 0);
    assert.equal(q.tax, q.foodTax);
  });

  it("applies the small-order fee only to solo orders under the threshold", () => {
    assert.equal(soloFees(cfg, 1000).smallOrder, 250);
    assert.equal(soloFees(cfg, 2000).smallOrder, 0);
    assert.equal(pooledFeeFor(cfg, 1000, 90).smallOrder, 0);
  });

  it("pooling never changes the tax on the food itself", () => {
    const solo = soloFees(cfg, 1195);
    const pooled = pooledFeeFor(cfg, 1195, 75);
    assert.equal(solo.foodTax, pooled.foodTax);
  });

  it("tax saved + fees saved add up exactly to total saved", () => {
    for (const food of [450, 995, 1350, 2400]) {
      for (const members of [0, 1, 3, 9]) {
        const e = estimateJoin(cfg, food, members);
        assert.equal(e.saved.fees + e.saved.tax, e.saved.extras, `food=${food} members=${members}`);
        assert.ok(e.saved.extras >= 0);
      }
    }
  });

  it("savings grow as more students join", () => {
    const small = estimateJoin(cfg, 1350, 1).saved.extras;
    const big = estimateJoin(cfg, 1350, 8).saved.extras;
    assert.ok(big > small);
    assert.ok(estimateJoin(cfg, 1350, 8).saved.tax > 0);
  });

  it("tips are a percent of the food subtotal", () => {
    assert.equal(tipFor(1000, 15), 150);
    assert.equal(tipFor(1000, 0), 0);
    assert.equal(tipFor(1095, 20), 219);
  });

  it("savingsBetween clamps at zero", () => {
    const solo = soloFees(cfg, 1500);
    const worse = { ...pooledFeeFor(cfg, 1500, 5000) };
    assert.deepEqual(savingsBetween(solo, worse), { extras: 0, fees: 0, tax: 0 });
  });
});
