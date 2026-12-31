import { catalog } from '@/src/lib/catalog';
import { AppTiles, Shell } from '@/src/components/shelf/Shelf';

export const metadata = {
  title: 'All projects',
  description: 'Browse Dean’s apps and web projects.',
  alternates: { canonical: '/projects' },
};
export default function Projects() {
  const filters = ['All', 'Mobile', 'Web'];
  if (catalog.some((app) => app.archived)) filters.push('Archived');
  return (
    <Shell>
      <section className="gallery-page">
        <h1>
          All <span>projects.</span>
        </h1>
        <fieldset className="filters">
          <legend className="offscreen">Filter projects</legend>
          {filters.map((label) => (
            <label key={label}>
              <input
                type="radio"
                className="offscreen"
                name="filter"
                value={label}
                defaultChecked={label === 'All'}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <AppTiles />
      </section>
    </Shell>
  );
}
