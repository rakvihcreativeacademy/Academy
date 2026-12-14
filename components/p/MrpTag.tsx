import { discountPercent, formatInr, type CourseOffering } from '@/lib/payments';

/** "₹30,000  50% off": the crossed-out MRP and discount badge shown next to a course fee. */
export default function MrpTag({ offering, className }: { offering: Pick<CourseOffering, 'price_inr' | 'mrp_inr'>; className?: string }) {
  const off = discountPercent(offering);
  if (!off) return null;
  return (
    <span className={`rk-mrp${className ? ` ${className}` : ''}`}>
      <s aria-label={`MRP ${formatInr(Number(offering.mrp_inr))}`}>{formatInr(Number(offering.mrp_inr))}</s>
      <b>{off}% off</b>
    </span>
  );
}
