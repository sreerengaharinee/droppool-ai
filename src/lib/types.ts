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
  userId: string | null;
  name: string;
  itemId: string;
  itemName: string;
  itemCents: number;
  foodTaxCents: number; // sales tax on the food (same solo or pooled)
  feesCents: number; // delivery + service, pooled
  feeTaxCents: number; // tax charged on those fees
  tipCents: number; // optional rider tip
  viaAgent: boolean;
  joinedAt: string;
  soloFeesCents: number; // what the fees would be ordering alone
  soloFeeTaxCents: number; // tax on those solo fees
  feeSavedCents: number;
  taxSavedCents: number; // tax-on-fees avoided by pooling
  savedCents: number; // feeSaved + taxSaved
  totalCents: number; // food + all tax + fees + tip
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
  pooledFeesCents: number; // all members' fees, pooled
  soloFeesCents: number; // all members' fees if everyone ordered solo
  foodTaxCents: number;
  feeTaxCents: number; // tax on the pooled fees
  soloFeeTaxCents: number; // tax on the solo fees
  feeSavedCents: number;
  taxSavedCents: number;
  savedCents: number; // feeSaved + taxSaved
  riderTipCents: number;
  grandTotalCents: number;
}

export interface JoinEstimate {
  basisItemCents: number;
  yourFeesCents: number; // fees + tax on fees if you join
  soloFeesCents: number; // fees + tax on fees ordering alone
  taxSavedCents: number;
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
  windowDays: number;
  savedCents: number; // fees + tax on fees saved by pooling in the window
  taxSavedCents: number; // the tax-on-fees part of savedCents
  feeSavedCents: number;
  orders: number;
  activePools: number;
  studentsInPools: number;
  poolsDissolved: number;
}

export interface UserDTO {
  id: string;
  handle: string;
  name: string;
  major: string;
  year: string;
  residence: string;
}

export interface OrderHistoryItem {
  memberId: string;
  poolId: string;
  code: string;
  restaurant: string;
  emoji: string;
  accent: string;
  pickupSpot: string;
  status: PoolStatus;
  joinedAt: string;
  itemName: string;
  itemCents: number;
  taxCents: number; // total sales tax on the order
  feesCents: number;
  tipCents: number;
  totalCents: number;
  feeSavedCents: number;
  taxSavedCents: number;
  savedCents: number;
  poolSize: number;
}

export interface LifetimeStats {
  orders: number;
  spentCents: number;
  savedCents: number;
  taxSavedCents: number;
  feeSavedCents: number;
  favoriteCuisine: string | null;
}

export interface UserProfile {
  user: UserDTO;
  lifetime: LifetimeStats;
  orders: OrderHistoryItem[];
  activePoolId: string | null;
}
