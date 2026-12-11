import type { FeeConfig } from "./pricing";

export type PoolStatus = "OPEN" | "DELIVERING" | "DISSOLVED";

export interface MenuItemDTO {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  spice: number;
  tags: string[];
}

export interface MemberDTO {
  id: string;
  name: string;
  itemId: string;
  itemName: string;
  itemCents: number;
  tipCents: number;
  viaAgent: boolean;
  joinedAt: string;
  soloFeesCents: number; // what they'd pay ordering alone
  pooledFeesCents: number; // what they pay in the pool
  savedCents: number;
  totalCents: number; // item + pooled fees + tip
}

export interface CartLine {
  itemId: string;
  name: string;
  qty: number;
  unitCents: number;
  lineCents: number;
  who: string[];
}

export interface PoolTotals {
  subtotalCents: number;
  groupDeliveryFeeCents: number;
  serviceFeesCents: number;
  pooledFeesCents: number;
  soloFeesCents: number;
  savedCents: number;
  riderTipCents: number;
  grandTotalCents: number;
}

export interface JoinEstimate {
  basisItemCents: number;
  yourFeesCents: number;
  soloFeesCents: number;
  savedCents: number;
}

export interface PoolState {
  id: string;
  code: string;
  restaurant: string;
  cuisine: string;
  emoji: string;
  accent: string;
  blurb: string;
  pickupSpot: string;
  pickupHint: string;
  status: PoolStatus;
  maxMembers: number;
  memberCount: number;
  createdAt: string;
  joinDeadline: string;
  deliveryStartedAt: string | null;
  deliveryEta: string | null;
  pickupCode: string | null;
  dissolvedAt: string | null;
  serverNow: string;
  secondsLeft: number; // seconds left in the CURRENT phase (join window or delivery)
  fees: FeeConfig;
  menu: MenuItemDTO[];
  members: MemberDTO[];
  cart: CartLine[];
  totals: PoolTotals;
  estimate: JoinEstimate;
}

export interface CampusStats {
  savedCents: number;
  riderTipCents: number;
  activePools: number;
  studentsInPools: number;
  poolsDissolved: number;
}
