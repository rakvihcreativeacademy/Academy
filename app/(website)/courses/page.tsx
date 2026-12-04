import { pageMeta } from '@/lib/seo';
import ManagedPage from '@/components/ManagedPage';
export const metadata=pageMeta({ title: 'Creative Media Courses in Bengaluru', path: '/courses', description: 'Video editing, cinematography, photography, filmmaking, motion graphics and more. See every RAKVIH Digital creative course in Bengaluru.' });
// Cached and refreshed on publish (revalidatePath) or every 5 minutes.
export const revalidate = 3600;
export default function Page(){return <ManagedPage page="courses"/>;}
