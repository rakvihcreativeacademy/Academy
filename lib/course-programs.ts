import { VIDEO_EDITING_SYLLABUS, VIDEO_EDITING_SYLLABUS_META, type SyllabusDay } from '@/lib/video-editing-syllabus';

/** One tool in a program's software stack, with its share of class time. */
export type ProgramTool = { name: string; role: string; share: string; skills: string };

/** Everything the "Course Details" syllabus window shows for one payable course. */
export type CourseProgram = {
  slug: 'video-editing' | 'advanced-video-editing';
  name: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  intro: string;
  highlights: string[];
  gateLine: string;
  modules: (Omit<SyllabusDay, 'deliverable'> & { deliverable?: string })[];
  tools?: ProgramTool[];
  pacingNote?: string;
};

const PROFESSIONAL: CourseProgram = {
  slug: 'video-editing',
  name: 'Professional Video Editing',
  eyebrow: VIDEO_EDITING_SYLLABUS_META.eyebrow,
  title: VIDEO_EDITING_SYLLABUS_META.title,
  subtitle: VIDEO_EDITING_SYLLABUS_META.subtitle,
  intro: VIDEO_EDITING_SYLLABUS_META.intro,
  highlights: VIDEO_EDITING_SYLLABUS_META.highlights,
  gateLine: 'Adobe Premiere Pro 12-Days Class Schedule',
  modules: VIDEO_EDITING_SYLLABUS,
  pacingNote: VIDEO_EDITING_SYLLABUS_META.pacingNote,
};

/** From "Unified Stack Video Editing Program" (8-week practical studio curriculum). */
const ADVANCED: CourseProgram = {
  slug: 'advanced-video-editing',
  name: 'Advanced Professional Video Editing',
  eyebrow: 'Adobe Creative Cloud Production Pipeline',
  title: '8-Week Studio Curriculum',
  subtitle: 'Unified Stack Video Editing Program',
  intro:
    'Keeping the curriculum inside one Adobe Creative Cloud workflow lets you master cross-application round-tripping: timeline editing, motion graphics, thumbnail design, audio finishing and batch delivery, without splitting focus across competing editors.',
  highlights: [
    '60-Days Advanced Program',
    'Studio projects, mock client rounds & showreel',
    'Final assessment & certification',
  ],
  gateLine: '8-Week Studio Curriculum and Adobe software stack',
  tools: [
    { name: 'Adobe Premiere Pro', role: 'Primary anchor', share: '~60%', skills: 'Project & bin architecture, keyboard-driven timeline editing, transitions, audio leveling/EQ/DeNoise/ducking, Lumetri Color correction & LUTs, multicam, Ultra Key green screen, masking, time remapping, proxies and export presets.' },
    { name: 'Adobe After Effects', role: 'Motion & graphics', share: '~20%', skills: 'Custom animated lower thirds, kinetic typography, basic compositing and rotoscoping, and creating/customising Motion Graphics Templates (MOGRTs) used directly in Premiere Pro.' },
    { name: 'Adobe Photoshop', role: 'Thumbnails & assets', share: '~10%', skills: 'High-click-through YouTube and podcast thumbnails, layered title/graphic preparation, image cleanup and aspect-ratio framing before timeline import.' },
    { name: 'Adobe Media Encoder & Audition', role: 'Basics', share: '~5%', skills: 'Automated batch exports, client-review compression presets, and deeper vocal cleanup/noise reduction when timeline audio tools need surgical finishing.' },
    { name: 'Canva', role: 'Rapid social assets', share: '~5%', skills: 'Fast-turnaround social media graphics, vertical reel covers, and clean client presentation or pitch decks for creator and agency workflows.' },
  ],
  modules: [
    {
      days: 'Weeks 1–2',
      module: 'Phase 1 · Weeks 1–2: Core Editing & Narrative Pacing',
      topics: [
        'Premiere Pro interface and workspace customisation',
        'Speed shortcuts and sequence setup',
        'Insert, overwrite and ripple edits',
        'Video and audio transitions',
        'Foundational dialogue and music leveling',
      ],
    },
    {
      days: 'Weeks 3–4',
      module: 'Phase 2 · Weeks 3–4: Color, Audio & Advanced Techniques',
      topics: [
        'Lumetri Color exposure, contrast, shot matching and LUTs',
        'EQ, DeNoise and ducking',
        'Multicam syncing and cutting',
        'Ultra Key green screen, masking and tracking',
        'Speed ramping and time remapping',
      ],
    },
    {
      days: 'Week 5',
      module: 'Phase 3 · Week 5: Motion, Thumbnails & Ecosystem',
      topics: [
        'Photoshop thumbnails and layered asset creation',
        'After Effects animated titles and MOGRT integration',
        'Audition vocal cleanup basics',
        'Media Encoder batching',
        'Canva social assets',
      ],
    },
    {
      days: 'Weeks 6–8',
      module: 'Phase 4 · Weeks 6–8: Studio Projects & Career Launch',
      topics: [
        'End-to-end YouTube video, cinematic trailer and vlog',
        'Business/product promo and vertical cuts',
        'Mock client revision rounds',
        'Showreel assembly',
        'Freelance pricing and interview prep',
      ],
      deliverable: 'A finished portfolio and showreel, then the final assessment and certification.',
    },
  ],
};

export const COURSE_PROGRAMS: Record<CourseProgram['slug'], CourseProgram> = {
  'video-editing': PROFESSIONAL,
  'advanced-video-editing': ADVANCED,
};

/** Short "What you'll learn" list for the Advanced course card on /courses. */
export const ADVANCED_EDITING_MODULES = [
  'Adobe Premiere Pro (advanced)',
  'After Effects motion graphics & MOGRTs',
  'Photoshop thumbnails & assets',
  'Lumetri colour, multicam & green screen',
  'Audition & Media Encoder finishing',
  'Studio projects & showreel',
];
