import { pageMeta } from '@/lib/seo';
import ManagedPage from '@/components/ManagedPage';
export const metadata=pageMeta({ title: 'Student Work and Projects', path: '/projects', description: 'Films, edits, photography and creative projects made by RAKVIH Digital students during training in Bengaluru.' });
// Cached and refreshed on publish (revalidatePath) or every 5 minutes.
export const revalidate = 3600;
export default function Page(){return <ManagedPage page="projects"/>;}
