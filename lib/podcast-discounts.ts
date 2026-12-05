import type { PackageId } from '@/lib/podcast-studio';

export type PodcastDiscountRow = {
  package_id: PackageId;
  discount_percent: number;
  promo_label: string | null;
  is_active: boolean;
  updated_at?: string;
};

export type PodcastDiscountMap = Partial<Record<PackageId, PodcastDiscountRow>>;

export type DiscountedPackagePrice = {
  originalInr: number;
  discountPercent: number;
  discountInr: number;
  finalBaseInr: number;
  promoLabel: string;
  hasDiscount: boolean;
};

/** Computes discounted base price (before 18% GST) for a Podcast Studio package. */
export function applyPodcastDiscount(
  baseInr: number,
  discount?: PodcastDiscountRow | null,
): DiscountedPackagePrice {
  const rawPct = discount ? Number(discount.discount_percent) : 0;
  const pct =
    discount && discount.is_active && Number.isFinite(rawPct)
      ? Math.min(90, Math.max(0, Math.round(rawPct)))
      : 0;
  if (pct <= 0) {
    return {
      originalInr: baseInr,
      discountPercent: 0,
      discountInr: 0,
      finalBaseInr: baseInr,
      promoLabel: '',
      hasDiscount: false,
    };
  }
  const finalBaseInr = Math.max(1, Math.round((baseInr * (100 - pct)) / 100));
  const discountInr = Math.max(0, baseInr - finalBaseInr);
  const custom = (discount?.promo_label || '').trim();
  return {
    originalInr: baseInr,
    discountPercent: pct,
    discountInr,
    finalBaseInr,
    promoLabel: custom || `${pct}% OFF`,
    hasDiscount: discountInr > 0,
  };
}
