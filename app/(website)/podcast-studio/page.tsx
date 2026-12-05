import { breadcrumbSchema, pageMeta, studioSchema } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import { PODCAST_PACKAGES } from '@/lib/podcast-studio';
import { applyPodcastDiscount } from '@/lib/podcast-discounts';
import { getPodcastDiscounts } from '@/lib/podcast-discounts-server';
import { ArrowUpRight } from 'lucide-react';
import Link from '@/components/SiteLink';
import NeonHero, { type HeroJump, type HeroOffer } from '@/components/p/NeonHero';
import NeonLoader from '@/components/p/NeonLoader';
import PodcastStudioExperience from '@/components/p/PodcastStudioExperience';
import { getPageContent } from '@/lib/cms/server';
import { fontVars, heroFontVars } from '@/lib/fonts';

export const metadata = pageMeta({ title: 'Podcast Studio in Bengaluru', path: '/podcast-studio', description: 'Book an acoustically treated podcast studio in Bengaluru: multi-camera video, pro microphones, transparent packages and full episode production.' });

// Always reflect live Podcast Studio offers & discounts immediately.
export const dynamic = 'force-dynamic';

const jumps: HeroJump[] = [
  { id: 'workflow', label: 'Studio Workflow' },
  { id: 'packages', label: '5 Packages' },
  { id: 'compare-packages', label: 'Compare' },
  { id: 'gst-pricing', label: 'Pricing + GST' },
  { id: 'facilities', label: 'Studio Setup' },
  { id: 'services', label: 'Our Services' },
  { id: 'enquire', label: 'Book a Slot' },
];

export default async function PodcastStudioPage() {
  const [doc, { discounts }] = await Promise.all([
    getPageContent('podcast-studio'),
    getPodcastDiscounts(),
  ]);
  const b = doc.banner;
  const s1 = doc.sections[0];
  const s2 = doc.sections[1];

  const activeOffers = PODCAST_PACKAGES.map(p => ({
    pkg: p,
    pricing: applyPodcastDiscount(p.priceInr, discounts[p.id]),
  })).filter(item => item.pricing.hasDiscount);

  let heroOffer: HeroOffer | null = null;
  if (activeOffers.length === 1) {
    const [{ pkg, pricing }] = activeOffers;
    heroOffer = {
      badge: pricing.promoLabel,
      text: `on ${pkg.name}`,
      href: '#packages',
    };
  } else if (activeOffers.length > 1) {
    const maxPct = Math.max(...activeOffers.map(o => o.pricing.discountPercent));
    const uniqueLabels = new Set(activeOffers.map(o => o.pricing.promoLabel));
    heroOffer = {
      badge: uniqueLabels.size === 1 ? activeOffers[0].pricing.promoLabel : `Up to ${maxPct}% OFF`,
      text: `${activeOffers.length} packages on offer`,
      href: '#packages',
    };
  }

  return (
    <main className={`pm-page podcast-studio-page ${fontVars} ${heroFontVars}`}>
      <JsonLd
        data={[
          studioSchema(
            PODCAST_PACKAGES.map(p => ({
              name: p.name,
              priceInr: applyPodcastDiscount(p.priceInr, discounts[p.id]).finalBaseInr,
              summary: p.summary,
            })),
          ),
          breadcrumbSchema([{ name: 'Podcast Studio', path: '/podcast-studio' }]),
        ]}
      />
      <NeonHero
        word="Studio"
        pill={b.eyebrow || 'Premium podcast studio'}
        title={b.title || 'Your voice deserves a'}
        italic={b.italic || 'professional platform.'}
        lede={
          b.description ||
          'Discover our premium podcast and video recording space in Bengaluru — designed for creators, entrepreneurs, educators, influencers and brands.'
        }
        visual={<NeonLoader variant="waveform" />}
        jumps={jumps}
        offer={heroOffer}
        noWaves
      >
        <Link className="pm-btn" href="#enquire">
          {b.button_label || 'Book the Studio'}
          <ArrowUpRight size={15} />
        </Link>
        <Link className="pm-btn ghost on-dark" href="#packages">
          Explore 5 Packages
        </Link>
      </NeonHero>

      <PodcastStudioExperience
        facilitiesEyebrow={s1?.eyebrow || undefined}
        facilitiesTitle={s1?.title || undefined}
        facilitiesDescription={s1?.description || undefined}
        audienceEyebrow={s2?.eyebrow || undefined}
        audienceTitle={s2?.title || undefined}
        audienceDescription={s2?.description || undefined}
        discounts={discounts}
      />
    </main>
  );
}
