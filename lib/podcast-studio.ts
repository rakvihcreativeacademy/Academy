export type PackageId = 'starter-session' | 'complete-production';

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
    id: 'audio',
    number: '01',
    icon: 'mic',
    title: 'Broadcast Audio & Microphones',
    tag: 'Vocal Clarity',
    description:
      'Step up to studio-grade dynamic microphones mounted on clean boom arms with isolated multi-track capture and individual headphone monitoring.',
    specs: [
      'Up to 4 dedicated broadcast dynamic mics',
      'Live closed-back headphone monitoring per seat',
      'Isolated multitrack WAV audio recording',
    ],
  },
  {
    id: 'video',
    number: '02',
    icon: 'video',
    title: 'Multi-Camera 4K Video Setup',
    tag: 'Visual Production',
    description:
      'Capture engaging conversations from multiple angles so every reaction, insight and handover cuts smoothly for YouTube and vertical reels.',
    specs: [
      'Up to 3 synchronized 4K camera angles',
      '16:9 YouTube & 9:16 Reels-safe framing',
      'Live monitoring for framing & exposure checks',
    ],
  },
  {
    id: 'acoustics',
    number: '03',
    icon: 'sun',
    title: 'Acoustic Treatment & Studio Lighting',
    tag: 'Room & Look',
    description:
      'Acoustic wall panels keep room echo and outside noise out of your tracks, paired with flattering softbox key lights and custom ambient accents.',
    specs: [
      'Echo-controlled acoustic treatment throughout',
      'Soft broadcast key, fill & rim lighting setup',
      'Warm or brand-matched RGB mood accents',
    ],
  },
  {
    id: 'comfort',
    number: '04',
    icon: 'users',
    title: 'Interview & Discussion Seating',
    tag: 'Comfortable Set',
    description:
      'A calm, climate-controlled recording environment arranged for solo commentary, two-person interviews or relaxed four-speaker panel discussions.',
    specs: [
      'Flexible table or conversational lounge setup',
      'Air-conditioned, quiet Bengaluru studio room',
      'Comfortable guest arrival & prep space',
    ],
  },
  {
    id: 'support',
    number: '05',
    icon: 'sliders',
    title: 'On-Site Studio Engineer',
    tag: 'Zero Guesswork',
    description:
      'Focus completely on your guest and conversation while our studio technician dials in mic gain, lighting balance, camera focus and recording redundancy.',
    specs: [
      'Pre-session mic check & lighting calibration',
      'Continuous level monitoring during recording',
      'Immediate raw file offload to your SSD or cloud',
    ],
  },
  {
    id: 'post',
    number: '06',
    icon: 'scissors',
    title: 'Post-Production, Editing & Mastering',
    tag: 'Ready to Publish',
    description:
      'Prefer to leave everything to us? Our post-production team handles multi-cam cutting, colour grading, noise cleanup, mastering and captioned reels.',
    specs: [
      'Full multi-cam edit & cinematic colour grade',
      'Broadcast loudness mixing & noise reduction',
      'Vertical highlight reels with dynamic captions',
    ],
  },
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
    recommendedPackage: 'complete-production',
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
    recommendedPackage: 'complete-production',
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
    recommendedPackage: 'complete-production',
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
    recommendedPackage: 'starter-session',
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
    recommendedPackage: 'complete-production',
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
    recommendedPackage: 'starter-session',
  },
];

/**
 * Two core Bengaluru-benchmarked podcast studio packages:
 * 1. Studio Session (Record & Go) — ₹3,999 / 2-hour plug-and-play multi-cam & audio session
 * 2. Complete Episode Production — ₹9,999 / episode (3-hour guided shoot + full edit, mix & 3 reels)
 */
export const PODCAST_PACKAGES: StudioPackage[] = [
  {
    id: 'starter-session',
    code: 'PACKAGE 01',
    name: 'Studio Session (Record & Go)',
    badge: 'Plug & Play Studio',
    priceInr: 3999,
    billingLabel: 'per 2-hour session',
    durationLabel: '2 Hours Studio Access · Extra hour ₹1,500/hr',
    idealFor: 'Creators & teams with their own editor',
    summary:
      'Walk in with your guests and record with broadcast microphones, 4K multi-camera angles, studio lighting and an on-site technician — leave with all raw files the same day.',
    features: [
      '2 hours private access to our acoustic-treated studio',
      'Up to 4 speakers with broadcast dynamic mics & headphones',
      'Multi-camera 4K video + isolated multitrack WAV audio',
      'Professional softbox key, fill & ambient studio lighting',
      'On-site technician for mic gain, camera framing & setup',
      'Same-day raw data transfer to your drive or cloud link',
    ],
    defaultFormat: 'Multi-Camera Video + Audio Podcast',
    defaultDuration: '2 Hours (Standard Session)',
    defaultAddons: ['Same-Day Raw Offload', 'Studio Lighting / Brand Mood'],
    ctaLabel: 'Select Studio Session',
  },
  {
    id: 'complete-production',
    code: 'PACKAGE 02',
    name: 'Complete Episode Production',
    badge: 'Most Popular · Shoot + Edit',
    priceInr: 9999,
    billingLabel: 'per episode (shoot + full edit)',
    durationLabel: '3-Hour Shoot + Post-Production in 3–5 Days',
    idealFor: 'Founders, YouTubers & brands wanting ready-to-publish output',
    summary:
      'Our turnkey podcast package: a relaxed 3-hour guided shoot plus full multi-cam episode editing, colour grading, audio mixing & mastering, and 3 vertical reels.',
    featured: true,
    features: [
      '3-hour studio slot (setup calibration + up to 75 min episode)',
      'Up to 4 speakers · broadcast mics & multi-camera 4K capture',
      'Custom brand lighting mood + dedicated studio technician',
      'Full episode multi-cam video edit & cinematic colour grading',
      'Audio noise cleanup, mixing & broadcast loudness mastering',
      '3 vertical Reels / YouTube Shorts cuts with dynamic captions',
      'Cloud delivery within 3–5 business days (1 revision included)',
    ],
    defaultFormat: 'Multi-Camera Video + Audio Podcast',
    defaultDuration: '3 Hours (Complete Production Slot)',
    defaultAddons: ['Full Episode Editing', 'Vertical Reels / Shorts Cuts', 'Studio Lighting / Brand Mood'],
    ctaLabel: 'Select Complete Production',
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
  '2 Hours (Standard Session)',
  '3 Hours (Complete Production Slot)',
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
  ...STUDIO_AUDIENCES.map(a => a.roleLabel),
  'Other / Independent Creator',
] as const;

export function formatPackageInr(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
