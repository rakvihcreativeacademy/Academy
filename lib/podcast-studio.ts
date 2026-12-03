import { z } from 'zod';

export type PackageId =
  | 'studio-essential'
  | 'creator-basic'
  | 'podcast-professional'
  | 'creator-growth'
  | 'elite-production';

export type StudioPackage = {
  id: PackageId;
  code: string;
  name: string;
  badge: string;
  priceInr: number;
  billingLabel: string;
  durationLabel: string;
  idealFor: string;
  summary: string;
  featured?: boolean;
  features: string[];
  defaultFormat: string;
  defaultDuration: string;
  defaultAddons: string[];
  ctaLabel: string;
};

export type StudioHighlight = {
  value: string;
  label: string;
  detail: string;
};

export type FacilityPillar = {
  id: string;
  number: string;
  icon: 'mic' | 'video' | 'sun' | 'users' | 'sliders' | 'scissors';
  title: string;
  tag: string;
  description: string;
  specs: string[];
};

export type StudioAudienceCard = {
  id: string;
  number: string;
  icon: 'mic' | 'briefcase' | 'building' | 'graduation' | 'sparkles' | 'megaphone';
  roleLabel: string;
  title: string;
  tag: string;
  description: string;
  image: string;
  fit: string[];
  recommendedPackage: PackageId;
};

export const STUDIO_HIGHLIGHTS: StudioHighlight[] = [
  { value: '1–4', label: 'Speakers', detail: 'Solo hosts, duo interviews & 4-mic roundtable panels' },
  { value: '4K', label: 'Multi-Cam Video', detail: 'Wide master frame + tight individual speaker angles' },
  { value: 'Treated', label: 'Acoustic Room', detail: 'Sound-isolated setup built for clean vocal clarity' },
  { value: 'On-Site', label: 'Tech Support', detail: 'Engineer handles levels, framing & file offload' },
];

export const STUDIO_FACILITY_PILLARS: FacilityPillar[] = [
  {
    id: 'podcast-studio',
    number: '01',
    icon: 'mic',
    title: 'Premium podcast studio',
    tag: '650+ sq. ft.',
    description:
      '650+ sq. ft. studio, approximately 90% soundproof environment, centralized air conditioning and multiple recording setups.',
    specs: ['650+ sq. ft. · ~90% soundproof environment', 'Centralized AC & multiple recording setups'],
  },
  {
    id: 'creative-space',
    number: '02',
    icon: 'video',
    title: 'Creative production space',
    tag: '900+ sq. ft.',
    description:
      '900+ sq. ft. creative space for reels, product photography, model and fashion shoots, corporate videos, brand campaigns, interviews, YouTube and educational content.',
    specs: ['Reels, product, model & fashion shoots', 'Corporate videos, brand campaigns, YouTube & edu content'],
  },
  {
    id: 'equipment',
    number: '03',
    icon: 'sliders',
    title: 'Professional equipment',
    tag: 'Broadcast Gear',
    description:
      'Single, dual and triple camera setups; professional microphones, audio mixer, monitoring equipment, multi-person recording, lighting, live switching and teleprompter.',
    specs: ['Single, dual & triple camera setups', 'Pro mics, mixer, lighting, live switching & teleprompter'],
  },
  {
    id: 'guest-crew',
    number: '04',
    icon: 'users',
    title: 'Guest and crew facilities',
    tag: 'Comfort & Backup',
    description:
      'Reception, waiting lounge, guest seating, green room and crew holding space. Dedicated 5 KW generator with up to eight hours of backup.',
    specs: ['Reception, waiting lounge, green room & crew space', 'Dedicated 5 KW generator (up to 8 hours backup)'],
  },
  {
    id: 'sets-styling',
    number: '05',
    icon: 'sun',
    title: 'Podcast sets and styling',
    tag: 'Sets & Props',
    description:
      'Three premium sets currently available; six additional sets coming soon, with up to 36 background combinations planned. Available props include cups, mugs, chairs, tables, floor mats, decorative and lifestyle accessories.',
    specs: ['3 live sets · 6 more coming (up to 36 combos)', 'Props: cups, mugs, chairs, tables, mats & decor'],
  },
];

export const STUDIO_SERVICES: string[] = [
  'Podcast recording',
  'Interviews',
  'YouTube production',
  'Educational videos',
  'Personal branding',
  'Product photography',
  'Model shoots',
  'Corporate and brand videos',
  'Social media reels',
  'Editing',
  'Thumbnail design',
];

export const STUDIO_SESSION_FLOW = [
  { step: '01', title: 'Book & Share Brief', detail: 'Pick a package, speaker count, format and preferred slot.' },
  { step: '02', title: 'Arrive & Calibrate', detail: 'Quick mic check, headphone levels, camera framing & lighting.' },
  { step: '03', title: 'Record With Confidence', detail: 'On-site technician monitors audio and video while you speak.' },
  { step: '04', title: 'Walk Out Ready', detail: 'Take raw files same-day or receive finished episodes & reels.' },
];

export const STUDIO_AUDIENCES: StudioAudienceCard[] = [
  {
    id: 'creators',
    number: '01',
    icon: 'mic',
    roleLabel: 'Podcast Creator / YouTuber',
    title: 'Podcast Creators & YouTubers',
    tag: 'Weekly & Season Shows',
    description:
      'Launch a new podcast or elevate an existing show with multi-camera 4K visuals, crisp dialogue and effortless batch recording.',
    image: '/images/podcast/interview-session.webp',
    fit: ['1–4 Speakers', '4K Multi-Cam', 'YouTube Ready'],
    recommendedPackage: 'creator-growth',
  },
  {
    id: 'entrepreneurs',
    number: '02',
    icon: 'briefcase',
    roleLabel: 'Entrepreneur / Founder',
    title: 'Entrepreneurs & Founders',
    tag: 'Thought Leadership',
    description:
      'Record founder stories, industry conversations and authority-building video clips without managing cameras, lights or editing teams.',
    image: '/images/podcast/business-session.webp',
    fit: ['Founder Series', 'Full Episode + Reels', 'Turnkey Delivery'],
    recommendedPackage: 'podcast-professional',
  },
  {
    id: 'corporate',
    number: '03',
    icon: 'building',
    roleLabel: 'Corporate / Brand Team',
    title: 'Corporate Companies & Brands',
    tag: 'Executive Media',
    description:
      'Produce leadership interviews, partner roundtables, internal announcements and branded B2B audio-video series in a controlled set.',
    image: '/images/podcast/corporate-companies.webp',
    fit: ['Brand Lighting', 'Panel Discussions', 'On-Site Tech'],
    recommendedPackage: 'elite-production',
  },
  {
    id: 'coaches',
    number: '04',
    icon: 'graduation',
    roleLabel: 'Coach / Trainer / Educator',
    title: 'Coaches, Trainers & Educators',
    tag: 'Courses & Institutions',
    description:
      'Ideal for educators, mentors and institutions recording lesson modules, Q&A explainers, expert panels and student conversations.',
    image: '/images/podcast/educational-institutions.webp',
    fit: ['Teleprompter Option', 'Batch Sessions', 'Clear Audio'],
    recommendedPackage: 'creator-basic',
  },
  {
    id: 'influencers',
    number: '05',
    icon: 'sparkles',
    roleLabel: 'Influencer / Content Creator',
    title: 'Influencers & Content Creators',
    tag: 'Social & Reels',
    description:
      'Shoot high-retention talk segments, guest collaborations and punchy vertical clips in a polished studio setting that stands out.',
    image: '/images/podcast/youtubers-influencers.webp',
    fit: ['9:16 Vertical Framing', 'Captioned Shorts', 'Fast Turnaround'],
    recommendedPackage: 'creator-growth',
  },
  {
    id: 'agencies',
    number: '06',
    icon: 'megaphone',
    roleLabel: 'Marketing Agency / Interviewer',
    title: 'Marketing Agencies & Interviewers',
    tag: 'Client Shoots',
    description:
      'Bring your clients or guests into a ready-to-roll Bengaluru studio with reliable audio/video stems and flexible half-day or full-day slots.',
    image: '/images/podcast/marketing-agencies.webp',
    fit: ['Multitrack Stems', 'Same-Day Raw Offload', 'Half / Full Day'],
    recommendedPackage: 'studio-essential',
  },
];

/**
 * Five Customer Packages (all prices exclude 18% GST).
 */
export const PODCAST_PACKAGES: StudioPackage[] = [
  {
    id: 'studio-essential',
    code: '01',
    name: 'Studio Essential',
    badge: 'Space Only',
    priceInr: 2999,
    billingLabel: '/ hour',
    durationLabel: 'Excl. 18% GST · Own equipment',
    idealFor: 'Independent creators with their own equipment',
    summary:
      'For independent creators with their own equipment. Recording equipment and editing are not included.',
    features: [
      'Studio access with available backdrops and props',
      'Centralized air conditioning',
      'Green room, waiting lounge and reception',
      'On-site technical support',
      'Recording equipment and editing are not included',
    ],
    defaultFormat: 'Multi-Camera Video + Audio Podcast',
    defaultDuration: '1 Hour (Studio Session)',
    defaultAddons: ['Studio Lighting / Brand Mood'],
    ctaLabel: 'Select Studio Essential',
  },
  {
    id: 'creator-basic',
    code: '02',
    name: 'Creator Basic',
    badge: 'Solo & Beginners',
    priceInr: 11999,
    billingLabel: '/ episode',
    durationLabel: 'Excl. 18% GST · 1 Hr + 1 Edit + 2 Reels',
    idealFor: 'Beginners and solo creators',
    summary:
      'For beginners and solo creators — one hour of studio access with two-camera recording, one edited episode and two reels.',
    features: [
      '1 hour of studio access',
      'Two-camera recording with professional lighting and audio',
      'Technical assistance throughout the session',
      '1 edited episode (up to 45 minutes)',
      'Audio enhancement, colour correction & intro/outro integration',
      '2 social media reels',
    ],
    defaultFormat: 'Multi-Camera Video + Audio Podcast',
    defaultDuration: '1 Hour (Studio Session)',
    defaultAddons: ['Full Episode Editing', 'Vertical Reels / Shorts Cuts', 'Studio Lighting / Brand Mood'],
    ctaLabel: 'Select Creator Basic',
  },
  {
    id: 'podcast-professional',
    code: '03',
    name: 'Podcast Professional',
    badge: '3-Cam Interview',
    priceInr: 16999,
    billingLabel: '/ episode',
    durationLabel: 'Excl. 18% GST · 1 Hr + 1 Edit + 2 Reels',
    idealFor: 'Professional interviews and business owners',
    summary:
      'For professional interviews and business owners — three-camera setup with one edited episode and two reels.',
    features: [
      '1 hour of studio access',
      'Three-camera setup with professional lighting and audio',
      'Technical assistance throughout the session',
      '1 edited episode (up to 45 minutes)',
      '2 social media reels',
      'Full post-production (audio, colour grading, intro/outro & branding)',
    ],
    defaultFormat: 'Multi-Camera Video + Audio Podcast',
    defaultDuration: '1 Hour (Studio Session)',
    defaultAddons: ['Full Episode Editing', 'Vertical Reels / Shorts Cuts', 'Studio Lighting / Brand Mood'],
    ctaLabel: 'Select Podcast Professional',
  },
  {
    id: 'creator-growth',
    code: '04',
    name: 'Creator Growth',
    badge: 'Recommended',
    priceInr: 34999,
    billingLabel: '/ package',
    durationLabel: 'Excl. 18% GST · 3 Hrs + 2 Edits + 4 Reels',
    idealFor: 'Regular creators & multi-episode batching',
    summary:
      'Recommended for regular creators — three hours of studio access with two edited episodes and four reels.',
    featured: true,
    features: [
      '3 hours of studio access',
      'Three-camera setup with professional lighting and audio',
      'Technical assistance throughout the session',
      '2 edited episodes (up to 45 minutes each)',
      '4 social media reels',
      'Full post-production (audio, colour grading, intro/outro & branding)',
    ],
    defaultFormat: 'Multi-Camera Video + Audio Podcast',
    defaultDuration: '3 Hours (Creator Growth)',
    defaultAddons: ['Full Episode Editing', 'Vertical Reels / Shorts Cuts', 'Studio Lighting / Brand Mood'],
    ctaLabel: 'Select Creator Growth',
  },
  {
    id: 'elite-production',
    code: '05',
    name: 'Elite Production',
    badge: 'Bulk & Season',
    priceInr: 74999,
    billingLabel: '/ package',
    durationLabel: 'Excl. 18% GST · 8 Hrs + 4 Edits + 8 Reels',
    idealFor: 'Established podcasters and bulk production',
    summary:
      'For established podcasters and bulk production — eight hours of studio access with four edited episodes and eight reels.',
    features: [
      '8 hours of studio access',
      'Three-camera setup with professional lighting and audio',
      'Technical assistance throughout the session',
      '4 edited episodes (up to 45 minutes each)',
      '8 social media reels',
      'Full post-production (audio, colour grading, intro/outro & branding)',
    ],
    defaultFormat: 'Multi-Camera Video + Audio Podcast',
    defaultDuration: 'Full-Day (8 Hours)',
    defaultAddons: ['Full Episode Editing', 'Vertical Reels / Shorts Cuts', 'Studio Lighting / Brand Mood'],
    ctaLabel: 'Select Elite Production',
  },
];

export const RECORDING_FORMATS = [
  'Multi-Camera Video + Audio Podcast',
  'Audio-Only Podcast',
  'YouTube Interview / Talk Show',
  'Course / Reels Batch Shoot',
] as const;

export const SPEAKER_COUNTS = [
  '1 Speaker (Solo)',
  '2 Speakers (Host + Guest)',
  '3 Speakers (Panel)',
  '4 Speakers (Full Table)',
] as const;

export const DURATION_OPTIONS = [
  '1 Hour (Studio Session)',
  '2 Hours (Standard Session)',
  '3 Hours (Creator Growth)',
  'Half-Day (4 Hours)',
  'Full-Day (8 Hours)',
  'Monthly / Multi-Episode Retainer',
] as const;

export const TIME_SLOTS = [
  'Morning (10:00 AM – 1:00 PM)',
  'Afternoon (1:00 PM – 5:00 PM)',
  'Evening (5:00 PM – 8:00 PM)',
  'Weekend / Flexible Timing',
] as const;

export const SETUP_ADDONS = [
  'Studio Lighting / Brand Mood',
  'Teleprompter / Script Screen',
  'Remote Guest Call-In',
  'Full Episode Editing',
  'Vertical Reels / Shorts Cuts',
  'Same-Day Raw Offload',
] as const;

export const APPLICANT_ROLES = [
  'Company',
  ...STUDIO_AUDIENCES.map(a => a.roleLabel),
  'Other / Independent Creator',
] as const;

export const COMPANY_ROLES = new Set<string>(['Company', 'Corporate / Brand Team']);

export function isCompanyRole(role: string) {
  return COMPANY_ROLES.has(role);
}

const GST_STATE_CODES: Record<string, string> = {
  '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh',
  '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan',
  '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh',
  '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura',
  '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand',
  '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
  '26': 'Dadra & Nagar Haveli and Daman & Diu', '27': 'Maharashtra', '28': 'Andhra Pradesh',
  '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala',
  '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman & Nicobar Islands',
  '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh',
  '97': 'Other Territory', '99': 'Centre Jurisdiction',
};

const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Instant Indian 15-character GSTIN format, state code, and mod-36 check-digit validator. */
export function validateIndianGstin(raw: string): {
  valid: boolean;
  normalized: string;
  stateCode?: string;
  stateName?: string;
  error?: string;
} {
  const normalized = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!normalized) return { valid: false, normalized: '' };
  if (normalized.length !== 15) {
    return { valid: false, normalized, error: 'GSTIN must be exactly 15 characters (e.g. 29ABCDE1234F1Z5).' };
  }
  const stateCode = normalized.slice(0, 2);
  const stateName = GST_STATE_CODES[stateCode];
  if (!stateName) {
    return { valid: false, normalized, error: `Invalid GST state code "${stateCode}".` };
  }
  if (!GSTIN_REGEX.test(normalized)) {
    return { valid: false, normalized, error: 'Invalid GSTIN format. Expected 2-digit state + 10-char PAN + entity + Z + check digit.' };
  }

  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const code = GSTIN_CHARS.indexOf(normalized[i]);
    if (code < 0) return { valid: false, normalized, error: 'GSTIN contains invalid characters.' };
    const factor = i % 2 === 0 ? 1 : 2;
    const product = code * factor;
    sum += Math.floor(product / 36) + (product % 36);
  }
  const expectedChar = GSTIN_CHARS[(36 - (sum % 36)) % 36];
  if (normalized[14] !== expectedChar) {
    return { valid: false, normalized, error: 'GSTIN check digit is invalid. Please double-check the number.' };
  }
  return { valid: true, normalized, stateCode, stateName };
}

export const STUDIO_GST_RATE = 0.18;

export function computeStudioPricing(baseInr: number) {
  const basePaise = Math.round(baseInr * 100);
  const gstPaise = Math.round(basePaise * STUDIO_GST_RATE);
  const totalPaise = basePaise + gstPaise;
  return {
    baseInr,
    gstInr: gstPaise / 100,
    totalInr: totalPaise / 100,
    basePaise,
    gstPaise,
    totalPaise,
  };
}

export function formatPackageInr(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatExactInr(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export const podcastBookingSchema = z
  .object({
    packageId: z.enum([
      'studio-essential',
      'creator-basic',
      'podcast-professional',
      'creator-growth',
      'elite-production',
    ]),
    name: z.string().trim().min(2, 'Please enter your full name.').max(120),
    phone: z.string().trim().regex(/^[+()0-9 -]{8,20}$/, 'Please enter a valid mobile / WhatsApp number.'),
    altPhone: z
      .string()
      .trim()
      .max(20)
      .refine(v => !v || /^[+()0-9 -]{8,20}$/.test(v), 'Please enter a valid alternative phone number.')
      .default(''),
    email: z.email('Please enter a valid email address.').max(254),
    applicantRole: z.enum(APPLICANT_ROLES),
    companyName: z.string().trim().max(150).default(''),
    companyAddress: z.string().trim().max(300).default(''),
    gstin: z.string().trim().max(15).default(''),
    showName: z.string().trim().max(120).default(''),
    recordingFormat: z.string().trim().max(80).default('Not specified'),
    speakersCount: z.string().trim().max(60).default('Not specified'),
    slotDuration: z.enum(DURATION_OPTIONS),
    preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please pick a valid recording date.'),
    preferredTime: z.enum(TIME_SLOTS),
    addons: z.array(z.enum(SETUP_ADDONS)).max(10).default([]),
    notes: z.string().trim().max(1500).default(''),
  })
  .superRefine((data, ctx) => {
    if (isCompanyRole(data.applicantRole) && data.companyName.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['companyName'],
        message: 'Please enter your company name.',
      });
    }
    if (data.gstin.trim()) {
      const check = validateIndianGstin(data.gstin);
      if (!check.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['gstin'],
          message: check.error || 'Please enter a valid 15-character GSTIN or leave it blank.',
        });
      }
    }
  });

export type PodcastBookingInput = z.infer<typeof podcastBookingSchema>;
