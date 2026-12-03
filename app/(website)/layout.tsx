import Masthead from '@/components/p/Masthead';
import Motion from '@/components/p/Motion';
import SmoothScroll from '@/components/p/SmoothScroll';
import LiveCoursePopup from '@/components/p/LiveCoursePopup';
import SiteFooter from '@/components/p/SiteFooter';
import CursorTrail from '@/components/p/CursorTrail';
import VisitTracker from '@/components/p/VisitTracker';
import Analytics from '@/components/p/Analytics';
import JsonLd from '@/components/JsonLd';
import { organizationSchema, websiteSchema } from '@/lib/seo';
import { fontVars } from '@/lib/fonts';

export default function WebsiteLayout({ children }: { children: React.ReactNode }) {
  return <div className={`pm-site ${fontVars}`}>
    <Motion />
    <CursorTrail />
    <VisitTracker />
    <Analytics />
    <JsonLd data={[organizationSchema(), websiteSchema()]} />
    <SmoothScroll />
    <LiveCoursePopup />
    <Masthead />
    {children}
    <SiteFooter />
  </div>;
}
