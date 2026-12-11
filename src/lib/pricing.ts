// Pure pricing helpers shared by server and client. All money is integer cents.
//
// How the savings work (and what they do NOT do):
//  - Pooling replaces N separate delivery fees + service fees + small-order fees with ONE delivery fee
//    split N ways and a lower pooled service rate.
//  - In many jurisdictions those fees are themselves subject to sales tax, so every fee dollar that
//    disappears also removes the tax that would have been charged on it. That is the "tax saved" number.
//  - Sales tax on the food itself is set by law and is identical solo or pooled; pooling never reduces it.

export const TIP_PRESETS = [0, 10, 15, 20] as const; // percent of the food subtotal
export const DEFAULT_TIP_PCT = 15;
export const MAX_TIP_CENTS = 2500; // sanity cap: $25
export const JOIN_WINDOW_MIN = 30;
export const DELIVERY_WINDOW_MIN = 30;

/** Campus-area combined sales tax rate used by the seeded restaurants: 8.75% (875 basis points; 100 bp = 1%). */
export const CAMPUS_TAX_BP = 875;

export interface FeeConfig {
  soloDeliveryFee: number;
  soloServiceRateBp: number;
  soloSmallOrderFee: number;
  smallOrderThreshold: number;
  groupDeliveryFee: number;
  pooledServiceRateBp: number;
  taxRateBp: number;
  feesTaxable: boolean;
}

export const money = (cents: number): string => {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}$${(abs / 100).toFixed(2)}`;
};

/** Compact: whole dollars when there are no cents, e.g. "$412" */
export const moneyShort = (cents: number): string =>
  cents % 100 === 0 ? `$${cents / 100}` : money(cents);

export const bpOf = (cents: number, bp: number): number => Math.round((cents * bp) / 10000);

export const tipFor = (foodCents: number, pct: number): number => Math.round((foodCents * pct) / 100);

/** One student's non-food charges for one order. */
export interface Quote {
  delivery: number;
  service: number;
  smallOrder: number;
  fees: number; // delivery + service + smallOrder
  foodTax: number; // tax on the food (identical solo vs pooled)
  feeTax: number; // tax on the fees (this is what pooling shrinks)
  tax: number; // foodTax + feeTax
  extras: number; // fees + feeTax — the part of the bill pooling can reduce
  total: number; // food + tax + fees (before any tip)
}

function build(cfg: FeeConfig, food: number, delivery: number, service: number, smallOrder: number): Quote {
  const fees = delivery + service + smallOrder;
  const foodTax = bpOf(food, cfg.taxRateBp);
  const feeTax = cfg.feesTaxable ? bpOf(fees, cfg.taxRateBp) : 0;
  return {
    delivery,
    service,
    smallOrder,
    fees,
    foodTax,
    feeTax,
    tax: foodTax + feeTax,
    extras: fees + feeTax,
    total: food + foodTax + fees + feeTax,
  };
}

export function soloFees(cfg: FeeConfig, foodCents: number): Quote {
  const smallOrder = foodCents < cfg.smallOrderThreshold ? cfg.soloSmallOrderFee : 0;
  return build(cfg, foodCents, cfg.soloDeliveryFee, bpOf(foodCents, cfg.soloServiceRateBp), smallOrder);
}

export function pooledFeeFor(cfg: FeeConfig, foodCents: number, deliveryShare: number): Quote {
  return build(cfg, foodCents, deliveryShare, bpOf(foodCents, cfg.pooledServiceRateBp), 0);
}

/** Split `total` cents across `n` people so shares always sum to exactly `total`. */
export function splitCents(total: number, n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(total / n);
  const rem = total - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0));
}

/** The delivery share a NEW joiner is assigned (joiners are last in line, so they get the smaller cent). */
export function newJoinerShare(groupDeliveryFee: number, existingMembers: number): number {
  const shares = splitCents(groupDeliveryFee, existingMembers + 1);
  return shares[shares.length - 1];
}

export interface Savings {
  extras: number; // fees + tax on fees saved
  fees: number;
  tax: number; // tax-on-fees saved
}

export function savingsBetween(solo: Quote, pooled: Quote): Savings {
  const extras = Math.max(0, solo.extras - pooled.extras);
  const fees = Math.min(extras, Math.max(0, solo.fees - pooled.fees));
  return { extras, fees, tax: extras - fees }; // fees + tax always sum exactly to extras
}

/** Estimate what a NEW joiner would pay if they joined a pool that currently has `members` people. */
export function estimateJoin(cfg: FeeConfig, itemCents: number, members: number) {
  const share = newJoinerShare(cfg.groupDeliveryFee, members);
  const pooled = pooledFeeFor(cfg, itemCents, share);
  const solo = soloFees(cfg, itemCents);
  return { pooled, solo, saved: savingsBetween(solo, pooled) };
}
