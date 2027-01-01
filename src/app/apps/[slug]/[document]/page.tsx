import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { catalog, contact } from '@/src/lib/catalog';
import { documents, kinds } from '@/src/lib/legal';
import { Shell, Icon } from '@/src/components/shelf/Shelf';

type Props = { params: Promise<{ slug: string; document: string }> };
async function read({ params }: Props) {
  const { slug, document } = await params;
  const app = catalog.find((item) => item.slug === slug);
  const kind = kinds.find((key) => key === document);
  if (!app || !kind) notFound();
  const text = app[kind]?.text;
  if (!text?.trim()) notFound();
  return { app, text, title: documents[kind] };
}
export async function generateMetadata(props: Props) {
  const { title, app } = await read(props);
  return {
    title: app.title + ' — ' + title,
    description: title + ' for ' + app.title,
  };
}
export default async function DocumentPage(props: Props) {
  const { app, text, title } = await read(props);
  return (
    <Shell app={app}>
      <article className="legal-page">
        <Link href={app.url}>
          <ArrowLeft size={18} />
          <Icon app={app} />
          {app.title}
        </Link>
        <h1>{title}</h1>
        <div className="legal-copy">{text}</div>
        <a href={'mailto:' + contact}>{contact}</a>
      </article>
    </Shell>
  );
}
