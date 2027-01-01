import { documents, kinds, validDocument } from '@/src/lib/legal';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  ArrowDown,
  ArrowUpRight,
  ArrowRight,
  Mail,
  Sparkle,
  Play,
} from 'lucide-react';
import { Shell, Icon, colors } from '@/src/components/shelf/Shelf';
import { catalog, contact, type App } from '@/src/lib/catalog';
import { SupportForm } from '@/src/components/shelf/SupportForm';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => catalog.map(({ slug }) => ({ slug }));
async function getApp({ params }: Props) {
  const { slug } = await params;
  return catalog.find((app) => app.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const app = await getApp(props);
  const title = app.title + ' — ' + app.headline.join(' ');
  const images = app.imageSrc ? [{ url: app.imageSrc, alt: app.title }] : [];
  return {
    title,
    description: app.description,
    alternates: { canonical: app.url },
    openGraph: {
      title,
      description: app.description,
      url: app.url,
      type: 'website',
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: app.description,
      images,
    },
  };
}

function HeroArt({ app }: { app: App }) {
  return (
    <div className="stage" aria-hidden="true">
      <div className="orbit">
        <i />
      </div>
      <div className="orbit second">
        <i />
      </div>
      <div className="ground" />
      {[1, 2, 3, 4, 5].map((n) => (
        <Sparkle
          key={n}
          className={'glint star' + n}
          strokeWidth={0}
          fill="currentColor"
        />
      ))}
      <div className="float">
        <Icon app={app} />
      </div>
    </div>
  );
}

function hasShowcase(app: App) {
  return Boolean(app.features.length || app.imageSrc || app.screens?.length);
}

function Actions({ app }: { app: App }) {
  return (
    <div className="actions">
      {app.links.map(({ label, href }) => (
        <a
          key={label}
          data-outbound=""
          className="action"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {label === 'Get on Google Play' && (
            <Play size={17} fill="currentColor" />
          )}
          {label}
          <ArrowUpRight size={19} />
        </a>
      ))}
      {hasShowcase(app) && (
        <a
          className={app.links.length ? 'secondary' : 'action'}
          href="#features"
        >
          Explore features <ArrowDown size={18} />
        </a>
      )}
      {!app.links.length && (
        <a className="secondary" href="#support">
          <Mail size={18} />
          App support
        </a>
      )}
    </div>
  );
}

export default async function AppLanding(props: Props) {
  const app = await getApp(props);
  const next = catalog[(catalog.indexOf(app) + 1) % catalog.length];
  return (
    <Shell app={app}>
      <section className="hero">
        <div className="pitch">
          <div className="identity">
            <Icon app={app} />
            <div>
              <strong>{app.title}</strong>
              <small>{app.category}</small>
              {app.archived && <span className="archive-badge">Archived</span>}
            </div>
          </div>
          <h1>
            {app.headline.map((line, i) => (
              <span key={i}>{line}</span>
            ))}
          </h1>
          <p>{app.description}</p>
          <Actions app={app} />
        </div>
        <HeroArt app={app} />
      </section>
      {hasShowcase(app) && (
        <section id="features">
          <h2>{app.section || 'A look inside'}</h2>
          <div className={app.features.length ? 'inside' : 'inside media-only'}>
            <div className={app.screens?.length ? 'screens' : 'banner'}>
              {app.screens?.length ? (
                app.screens.map(({ src, alt }) => (
                  <Image
                    key={src}
                    src={src}
                    alt={alt}
                    width={273}
                    height={592}
                  />
                ))
              ) : app.imageSrc ? (
                <Image
                  src={app.imageSrc}
                  alt={app.title + ' product preview'}
                  width={1024}
                  height={560}
                  unoptimized
                />
              ) : (
                <Icon app={app} />
              )}
            </div>
            <div className="steps">
              {app.features.map(([label, copy], i) => (
                <div className="step" key={label}>
                  <span aria-hidden="true">{i + 1}</span>
                  <div>
                    <h3>{label}</h3>
                    <p>{copy}</p>
                  </div>
                </div>
              ))}
              <a className="ask" href="#support">
                <Mail size={18} />
                Contact support
              </a>
            </div>
          </div>
        </section>
      )}
      <section id="support" aria-labelledby="support-heading">
        <div className="support-intro">
          <div className="envelope" aria-hidden="true">
            <div className="letter">
              <Icon app={app} />
            </div>
          </div>
          <h2 id="support-heading">
            {app.title} <span>support</span>
          </h2>
          <p>
            Have a question, found a bug or want to suggest a feature? I’ll
            reply by email.
          </p>
        </div>
        <SupportForm
          key={app.slug}
          slug={app.slug}
          title={app.title}
          contact={contact}
          direct={Boolean(
            process.env.RESEND_API_KEY && process.env.SUPPORT_FROM_EMAIL,
          )}
        />
      </section>
      {kinds.some((kind) => validDocument(app[kind])) && (
        <nav
          className="legal-links"
          aria-label={app.title + ' legal documents'}
        >
          {kinds.map((kind) => {
            const doc = app[kind];
            if (!validDocument(doc)) return null;
            return doc.url ? (
              <a key={kind} href={doc.url}>
                {documents[kind]} <ArrowUpRight size={15} />
              </a>
            ) : (
              <Link key={kind} href={app.url + '/' + kind}>
                {documents[kind]}
              </Link>
            );
          })}
        </nav>
      )}
      {next !== app && (
        <Link href={next.url} className="more-app" style={colors(next)}>
          <Icon app={next} />
          <div>
            <small>Next project</small>
            <strong>{next.title}</strong>
            {next.archived && <span className="archive-badge">Archived</span>}
          </div>
          <ArrowRight size={28} />
        </Link>
      )}
    </Shell>
  );
}
