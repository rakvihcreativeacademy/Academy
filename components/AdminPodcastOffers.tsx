'use client';

import { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Check, Percent, Power, Save, Sparkles, Tag, TrendingDown } from 'lucide-react';
import { useReadOnly } from '@/components/AdminReadOnly';
import { useAdminConfirm } from '@/components/AdminConfirm';
import { saveAllPodcastDiscounts, savePodcastDiscount } from '@/actions/podcast-discounts';
import {
  applyPodcastDiscount,
  type PodcastDiscountMap,
  type PodcastDiscountRow,
} from '@/lib/podcast-discounts';
import {
  PODCAST_PACKAGES,
  computeStudioPricing,
  formatExactInr,
  formatPackageInr,
  type PackageId,
} from '@/lib/podcast-studio';
import styles from './WebsiteRegistrations.module.css';
import own from './AdminPodcastOffers.module.css';

const QUICK_PERCENTS = [5, 10, 15, 20, 25, 30, 40, 50] as const;
const CARD_PRESETS = [5, 10, 20, 30] as const;

type DraftState = Record<
  PackageId,
  {
    discount_input: string;
    promo_label: string;
    is_active: boolean;
  }
>;

function sanitizePercentInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  const num = Math.min(90, parseInt(digits, 10));
  return num === 0 ? '' : String(num);
}

function parsePercent(val: string): number {
  if (!val) return 0;
  return Math.min(90, Math.max(0, parseInt(val, 10) || 0));
}

function buildInitialDrafts(map: PodcastDiscountMap): DraftState {
  const out = {} as DraftState;
  for (const pkg of PODCAST_PACKAGES) {
    const row = map[pkg.id];
    const pct = row?.discount_percent ?? 0;
    out[pkg.id] = {
      discount_input: pct > 0 ? String(pct) : '',
      promo_label: row?.promo_label ?? '',
      is_active: Boolean(row?.is_active && pct > 0),
    };
  }
  return out;
}

export default function AdminPodcastOffers({
  initialDiscounts,
  setupNeeded,
}: {
  initialDiscounts: PodcastDiscountMap;
  setupNeeded: boolean;
}) {
  const ro = useReadOnly();
  const confirmAction = useAdminConfirm();
  const [saved, setSaved] = useState<PodcastDiscountMap>(initialDiscounts);
  const [drafts, setDrafts] = useState<DraftState>(() => buildInitialDrafts(initialDiscounts));
  const [bulkInput, setBulkInput] = useState<string>('20');
  const [bulkLabel, setBulkLabel] = useState<string>('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const bulkPercent = parsePercent(bulkInput);

  const stats = useMemo(() => {
    let activeCount = 0;
    let maxPct = 0;
    let maxSavings = 0;
    for (const pkg of PODCAST_PACKAGES) {
      const row = saved[pkg.id];
      const calc = applyPodcastDiscount(pkg.priceInr, row);
      if (calc.hasDiscount) {
        activeCount++;
        if (calc.discountPercent > maxPct) maxPct = calc.discountPercent;
        if (calc.discountInr > maxSavings) maxSavings = calc.discountInr;
      }
    }
    return { activeCount, maxPct, maxSavings, total: PODCAST_PACKAGES.length };
  }, [saved]);

  const updateDraft = (
    pkgId: PackageId,
    patch: Partial<{ discount_input: string; promo_label: string; is_active: boolean }>,
  ) => {
    setDrafts(prev => ({
      ...prev,
      [pkgId]: { ...prev[pkgId], ...patch },
    }));
  };

  const handleSaveOne = async (pkgId: PackageId) => {
    const d = drafts[pkgId];
    const pct = parsePercent(d.discount_input);
    const pkgName = PODCAST_PACKAGES.find(p => p.id === pkgId)?.name || 'this package';
    const willBeLive = d.is_active && pct > 0;
    const ok = await confirmAction({
      title: willBeLive ? 'Save package offer?' : 'Turn off package offer?',
      message: willBeLive
        ? `Are you sure you want to set ${pct}% OFF live on ${pkgName}?`
        : `Are you sure you want to turn off the offer for ${pkgName}?`,
      confirmLabel: willBeLive ? 'Yes, Save Offer' : 'Yes, Turn Off',
      tone: willBeLive ? 'primary' : 'danger',
    });
    if (!ok) return;
    setSavingId(pkgId);
    start(async () => {
      const res = await savePodcastDiscount({
        package_id: pkgId,
        discount_percent: pct,
        promo_label: d.promo_label,
        is_active: d.is_active,
      });
      setSavingId(null);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const nextRow: PodcastDiscountRow = {
        package_id: pkgId,
        discount_percent: pct,
        promo_label: d.promo_label.trim() || null,
        is_active: d.is_active && pct > 0,
      };
      setSaved(prev => ({ ...prev, [pkgId]: nextRow }));
      setDrafts(prev => ({
        ...prev,
        [pkgId]: {
          discount_input: nextRow.discount_percent > 0 ? String(nextRow.discount_percent) : '',
          promo_label: nextRow.promo_label ?? '',
          is_active: nextRow.is_active,
        },
      }));
      toast.success(
        nextRow.is_active
          ? `${nextRow.discount_percent}% OFF is now live on the Podcast Studio page!`
          : 'Offer turned off for this package.',
      );
    });
  };

  const handleBulkApply = async (active: boolean, pctOverride?: number) => {
    const pct = active ? Math.min(90, Math.max(0, Math.round(pctOverride ?? bulkPercent))) : 0;
    const label = active ? bulkLabel.trim() : '';
    const turningOn = active && pct > 0;
    const ok = await confirmAction({
      title: turningOn ? `Apply ${pct}% OFF to all packages?` : 'Turn off all podcast offers?',
      message: turningOn
        ? `Are you sure you want to apply ${pct}% OFF across all 5 Podcast Studio packages right now?`
        : 'Are you sure you want to turn off all active Podcast Studio offers?',
      confirmLabel: turningOn ? `Yes, Apply ${pct}% OFF` : 'Yes, Turn Off All',
      tone: turningOn ? 'primary' : 'danger',
    });
    if (!ok) return;
    setSavingId('__bulk__');
    start(async () => {
      const res = await saveAllPodcastDiscounts({
        discount_percent: pct,
        promo_label: label,
        is_active: active && pct > 0,
      });
      setSavingId(null);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const nextMap: PodcastDiscountMap = {};
      const nextDrafts = {} as DraftState;
      for (const pkg of PODCAST_PACKAGES) {
        nextMap[pkg.id] = {
          package_id: pkg.id,
          discount_percent: pct,
          promo_label: label || null,
          is_active: active && pct > 0,
        };
        nextDrafts[pkg.id] = {
          discount_input: pct > 0 ? String(pct) : '',
          promo_label: label,
          is_active: active && pct > 0,
        };
      }
      setSaved(nextMap);
      setDrafts(nextDrafts);
      toast.success(
        active && pct > 0
          ? `${pct}% OFF applied to all 5 Podcast Studio packages!`
          : 'All Podcast Studio offers have been turned off.',
      );
    });
  };

  return (
    <section className={`${styles.wrap} ${own.wrap}`} aria-labelledby="po-title">
      <header className={styles.head}>
        <p className={styles.eyebrow}>PODCAST STUDIO · PRICING &amp; OFFERS</p>
        <h2 id="po-title">Podcast Studio Offers &amp; Discounts</h2>
        <p>
          Launch percentage discounts (like 5%, 20%, or 30% OFF) across all 5 Podcast Studio packages or set custom offers per package. Changes go live immediately on the Podcast Studio page and Razorpay checkout.
        </p>
      </header>

      {setupNeeded && (
        <p className={own.setupError} role="alert">
          Run <code>supabase/018_podcast_discounts.sql</code> once in your Supabase SQL Editor, then reload this page.
        </p>
      )}

      {/* Stats */}
      <div className={`${styles.stats} ${own.stats}`}>
        <article>
          <Sparkles size={19} />
          <b>
            {stats.activeCount} / {stats.total}
          </b>
          <span>Active package offers</span>
        </article>
        <article>
          <Percent size={19} />
          <b>{stats.maxPct > 0 ? `${stats.maxPct}% OFF` : 'None'}</b>
          <span>Highest live discount</span>
        </article>
        <article>
          <TrendingDown size={19} />
          <b>{stats.maxSavings > 0 ? formatPackageInr(stats.maxSavings) : '₹0'}</b>
          <span>Top customer savings</span>
        </article>
      </div>

      {/* Quick Apply to All Packages */}
      <div className={own.bulkCard}>
        <div className={own.bulkHead}>
          <div>
            <span className={own.bulkBadge}>
              <Tag size={13} /> Quick Bulk Offer
            </span>
            <h3>Apply one discount to all 5 Podcast packages</h3>
          </div>
          {stats.activeCount > 0 && (
            <button
              type="button"
              className={own.clearAllBtn}
              disabled={ro || pending}
              onClick={() => handleBulkApply(false)}
            >
              <Power size={14} /> Turn Off All Offers
            </button>
          )}
        </div>

        <div className={own.presetRow} role="group" aria-label="Quick discount presets">
          {QUICK_PERCENTS.map(p => (
            <button
              key={p}
              type="button"
              className={`${own.presetBtn} ${bulkPercent === p ? own.presetBtnOn : ''}`}
              disabled={ro}
              onClick={() => setBulkInput(String(p))}
            >
              {p}% OFF
            </button>
          ))}
        </div>

        <div className={own.bulkInputs}>
          <label>
            <span>Discount % (1–90)</span>
            <div className={own.pctInputWrap}>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={bulkInput}
                disabled={ro}
                placeholder="e.g. 23"
                onChange={e => setBulkInput(sanitizePercentInput(e.target.value))}
              />
              <span>%</span>
            </div>
          </label>
          <label>
            <span>Offer badge text (optional)</span>
            <input
              type="text"
              maxLength={40}
              value={bulkLabel}
              disabled={ro}
              onChange={e => setBulkLabel(e.target.value)}
              placeholder={`Defaults to "${bulkPercent || 20}% OFF"`}
            />
          </label>
          <button
            type="button"
            className={own.bulkApplyBtn}
            disabled={ro || pending || bulkPercent <= 0}
            onClick={() => handleBulkApply(true)}
          >
            <Check size={16} />
            <span>
              {savingId === '__bulk__'
                ? 'Applying…'
                : bulkPercent > 0
                  ? `Apply ${bulkPercent}% OFF to All`
                  : 'Enter % to Apply'}
            </span>
          </button>
        </div>
      </div>

      {/* Individual Per-Package Offer Cards */}
      <div className={own.grid}>
        {PODCAST_PACKAGES.map(pkg => {
          const d = drafts[pkg.id];
          const pct = parsePercent(d.discount_input);
          const previewRow: PodcastDiscountRow = {
            package_id: pkg.id,
            discount_percent: pct,
            promo_label: d.promo_label.trim() || null,
            is_active: d.is_active && pct > 0,
          };
          const calc = applyPodcastDiscount(pkg.priceInr, previewRow);
          const pricing = computeStudioPricing(calc.finalBaseInr);
          const savedRow = saved[pkg.id];
          const isDirty =
            (savedRow?.discount_percent ?? 0) !== pct ||
            (savedRow?.promo_label ?? '') !== d.promo_label.trim() ||
            Boolean(savedRow?.is_active && (savedRow?.discount_percent ?? 0) > 0) !==
              (d.is_active && pct > 0);

          return (
            <article
              key={pkg.id}
              className={`${own.card} ${calc.hasDiscount ? own.cardLive : ''}`}
            >
              <div className={own.cardTop}>
                <div>
                  <span className={own.pkgCode}>Package {pkg.code} · {pkg.badge}</span>
                  <h3>{pkg.name}</h3>
                </div>
                <label className={own.toggle}>
                  <input
                    type="checkbox"
                    checked={d.is_active}
                    disabled={ro}
                    onChange={e => {
                      const nextOn = e.target.checked;
                      updateDraft(pkg.id, {
                        is_active: nextOn,
                        discount_input: nextOn && pct === 0 ? '10' : d.discount_input,
                      });
                    }}
                  />
                  <span className={own.toggleTrack} aria-hidden="true" />
                  <span className={own.toggleText}>{d.is_active && pct > 0 ? 'Live' : 'Off'}</span>
                </label>
              </div>

              <div className={own.cardPresets}>
                {CARD_PRESETS.map(p => (
                  <button
                    key={p}
                    type="button"
                    disabled={ro}
                    className={`${own.miniPreset} ${d.is_active && pct === p ? own.miniPresetOn : ''}`}
                    onClick={() => updateDraft(pkg.id, { discount_input: String(p), is_active: true })}
                  >
                    {p}%
                  </button>
                ))}
                <button
                  type="button"
                  disabled={ro}
                  className={`${own.miniPreset} ${!d.is_active || pct === 0 ? own.miniPresetOff : ''}`}
                  onClick={() => updateDraft(pkg.id, { discount_input: '', is_active: false })}
                >
                  Off
                </button>
              </div>

              <div className={own.cardFields}>
                <label>
                  <span>Discount %</span>
                  <div className={own.pctInputWrap}>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      disabled={ro}
                      value={d.discount_input}
                      placeholder="e.g. 23"
                      onChange={e => {
                        const next = sanitizePercentInput(e.target.value);
                        updateDraft(pkg.id, {
                          discount_input: next,
                          is_active: parsePercent(next) > 0,
                        });
                      }}
                    />
                    <span>%</span>
                  </div>
                </label>
                <label>
                  <span>Badge text (optional)</span>
                  <input
                    type="text"
                    maxLength={40}
                    disabled={ro}
                    value={d.promo_label}
                    onChange={e => updateDraft(pkg.id, { promo_label: e.target.value })}
                    placeholder={pct > 0 ? `${pct}% OFF` : 'e.g. Launch Offer'}
                  />
                </label>
              </div>

              <div className={own.previewBox}>
                <div className={own.previewRow}>
                  <span>Base price</span>
                  <span className={own.pricePair}>
                    {calc.hasDiscount && <s>{formatPackageInr(calc.originalInr)}</s>}
                    <strong>{formatPackageInr(calc.finalBaseInr)}</strong>
                  </span>
                </div>
                {calc.hasDiscount && (
                  <div className={`${own.previewRow} ${own.savingsRow}`}>
                    <span>Offer ({calc.promoLabel})</span>
                    <span>Save {formatPackageInr(calc.discountInr)}</span>
                  </div>
                )}
                <div className={own.previewRow}>
                  <span>GST (18%)</span>
                  <span>{formatExactInr(pricing.gstInr)}</span>
                </div>
                <div className={`${own.previewRow} ${own.totalRow}`}>
                  <strong>Customer pays</strong>
                  <strong>{formatExactInr(pricing.totalInr)}</strong>
                </div>
              </div>

              <button
                type="button"
                className={`${own.saveBtn} ${isDirty ? own.saveBtnDirty : ''}`}
                disabled={ro || pending}
                onClick={() => handleSaveOne(pkg.id)}
              >
                <Save size={15} />
                <span>
                  {savingId === pkg.id
                    ? 'Saving…'
                    : isDirty
                      ? 'Save Offer'
                      : 'Saved'}
                </span>
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
