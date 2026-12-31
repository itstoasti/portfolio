import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { ArrowUpRight, ArrowUp, LayoutGrid } from 'lucide-react';
import { catalog, contact, type App } from '@/src/lib/catalog';
import { ArtworkMasks } from './Artwork';

import { Icon, colors } from './Icon';
export { Icon, colors };
export function Shell({
  children,
  app,
  home = false,
}: {
  children: ReactNode;
  app?: App;
  home?: boolean;
}) {
  return (
    <main
      id="shelf"
      className={home ? 'home' : app ? 'product' : 'gallery'}
      style={app ? colors(app) : undefined}
    >
      <ArtworkMasks />
      <header className="mast">
        <Link className="brand" href="/">
          <i className="mark" />
          Dean Fields
        </Link>
        {!app && (
          <nav aria-label="Main">
            {home ? (
              <Link href="/projects">Apps</Link>
            ) : (
              <Link href="/">Home</Link>
            )}
            <Link href="/#about">About</Link>
          </nav>
        )}
        {app ? (
          <Link className="contact" href="/projects">
            <LayoutGrid size={16} /> All projects
          </Link>
        ) : (
          <a className="contact" href={'mailto:' + contact}>
            Say hello <ArrowUpRight size={18} />
          </a>
        )}
      </header>
      {children}
      <footer>
        <Link href="/">Dean Fields</Link>
        <a href="#shelf">
          Back to top <ArrowUp size={15} />
        </a>
      </footer>
    </main>
  );
}

export function AppTiles({
  apps = catalog,
  featured = false,
}: {
  apps?: App[];
  featured?: boolean;
}) {
  return (
    <div className={featured ? 'featured' : 'collection'}>
      {apps.map((app, index) => (
        <Link
          href={app.url}
          key={app.slug}
          className="tile"
          data-platform={app.platform}
          data-archived={app.archived || undefined}
          style={
            {
              ...colors(app),
              '--lag': index * 45 + 'ms',
              '--turn': index % 2 ? '-7deg' : '7deg',
            } as CSSProperties
          }
        >
          <span className="visual">
            <Icon app={app} />
            {!featured && <ArrowUpRight size={18} aria-hidden="true" />}
          </span>
          <strong>{app.title}</strong>
          <small>{app.category}</small>
          {app.archived && <span className="archive-badge">Archived</span>}
        </Link>
      ))}
    </div>
  );
}
