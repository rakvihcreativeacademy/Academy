import { pageMeta } from '@/lib/seo';
import type { Metadata } from 'next';
import { ArrowUpRight } from 'lucide-react';
import FormSection from '@/components/v/FormSection';
import NeonHero from '@/components/p/NeonHero';
import NeonScene from '@/components/p/NeonScene';
import { getPageContent } from '@/lib/cms/server';
import { isCourseEnabled } from '@/lib/cms/schema';

export const metadata: Metadata = pageMeta({ title: 'Contact RAKVIH Digital, Bengaluru', path: '/contact', description: 'Ask about courses, book the podcast studio or brief our production team. WhatsApp, call or send an enquiry to RAKVIH Digital in Bengaluru.' });

export default async function Contact() {
  const courseDoc = await getPageContent('courses');
  const courseOptions = courseDoc.sections.flatMap(sec => sec.items.filter(it => isCourseEnabled(it)).map(it => it.title));
  return <main className="pm-page pm-contact">
    <NeonHero
      word="Contact"
      pill="Get in touch"
      title="Let’s"
      italic="talk."
      lede="Ask about a course, book the podcast studio, or tell us what you’d like to create."
      visual={<NeonScene variant="flow" />}
    >
      <a href="#enquire" className="pm-btn">Send an enquiry <ArrowUpRight size={15} /></a>
    </NeonHero>

    <FormSection eyebrow="Send an enquiry" title="Tell us how we" italic="can help."
      sub="Pick what you’re interested in — course admission, podcast studio booking, production services, or a general question — and our team will review it right away." type="general" allowTypeSwitch fromUrl courseOptions={courseOptions} />
  </main>;
}
