// Pure pricing helpers shared by server and client. All money is integer cents.

export const MICRO_TIPS = [100, 150, 200] as const; // $1, $1.50, $2
export const DEFAULT_TIP = 150;
export const JOIN_WINDOW_MIN = 30;
export const DELIVERY_WINDOW_MIN = 30;
export const SOLO_TYPICAL_TIP = 400; // what a lone student is nudged to tip for a rider
export const TIP_GOAL_RANGE = [800, 1200] as const; // the "$8–$12" pooled rider tip target

export interface FeeConfig {
  soloDeliveryFee: number;
  soloServiceRateBp: number;
  soloSmallOrderFee: number;
  smallOrderThreshold: number;
  groupDeliveryFee: number;
  pooledServiceRateBp: number;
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

export function soloFees(cfg: FeeConfig, subtotalCents: number) {
  const delivery = cfg.soloDeliveryFee;
  const service = bpOf(subtotalCents, cfg.soloServiceRateBp);
  const smallOrder = subtotalCents < cfg.smallOrderThreshold ? cfg.soloSmallOrderFee : 0;
  return { delivery, service, smallOrder, total: delivery + service + smallOrder };
}

/** Split `total` cents across `n` people so shares always sum to exactly `total`. */
export function splitCents(total: number, n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(total / n);
  const rem = total - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0));
}

export function pooledFeeFor(cfg: FeeConfig, subtotalCents: number, deliveryShare: number) {
  const service = bpOf(subtotalCents, cfg.pooledServiceRateBp);
  return { delivery: deliveryShare, service, total: deliveryShare + service };
}

/** The delivery share a NEW joiner is assigned (joiners are last in line, so they get the smaller cent). */
export function newJoinerShare(groupDeliveryFee: number, existingMembers: number): number {
  const shares = splitCents(groupDeliveryFee, existingMembers + 1);
  return shares[shares.length - 1];
}

/** Estimate what a NEW joiner would pay if they joined a pool that currently has `members` people. */
export function estimateJoin(cfg: FeeConfig, itemCents: number, members: number) {
  const share = newJoinerShare(cfg.groupDeliveryFee, members);
  const pooled = pooledFeeFor(cfg, itemCents, share).total;
  const solo = soloFees(cfg, itemCents).total;
  return { pooled, solo, saved: Math.max(0, solo - pooled) };
}
