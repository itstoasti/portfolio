import { ProjectManager } from './ProjectManager';
import './admin.css';

export const metadata = {
  title: 'Manage projects',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';
export default function Admin() {
  return (
    <ProjectManager
      local={process.env.NODE_ENV === 'development'}
      iconsConfigured={!!process.env.OPENAI_API_KEY?.trim()}
    />
  );
}
