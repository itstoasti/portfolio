'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Archive,
  ChartColumn,
  LayoutGrid,
  ArchiveRestore,
  ArrowDownUp,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Link2,
  LockKeyhole,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  activeFirst,
  makeApp,
  projectSlug,
  slugify,
  type Entry,
} from '@/src/lib/project';

import { Icon, colors } from '@/src/components/shelf/Icon';
import { ArtworkMasks } from '@/src/components/shelf/Artwork';
import { LegacySettings } from './LegacySettings';
import { LegalFields } from './LegalFields';
import { LandingFields } from './LandingFields';
import { IconEditor } from './IconEditor';
import { initializeAdminPreference } from '@/src/lib/traffic-preference';
import { Analytics } from './Analytics';
import { ProjectOrder } from './ProjectOrder';

const blank: Entry = { title: '', description: '', platform: 'mobile' };
type Draft = Entry & { originalTitle?: string };

export function ProjectManager({
  local,
  iconsConfigured,
}: {
  local: boolean;
  iconsConfigured: boolean;
}) {
  const [analytics, setAnalytics] = useState(false);
  const [projects, setProjects] = useState<Entry[] | null>(null);
  const unlocked = projects !== null;
  useEffect(() => {
    if (unlocked) initializeAdminPreference();
  }, [unlocked]);
  const [remember, setRemember] = useState(true);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    let active = true;
    fetch('/api/projects/list', {
      cache: 'no-store',
      headers: { 'x-admin-session': 'check' },
    })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (active) setProjects(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function session(action: 'login' | 'remember' | 'lock') {
    const headers = new Headers({ 'x-admin-session': action });
    if (action !== 'lock') headers.set('x-admin-password', password);
    const response = await fetch('/api/admin/session', {
      method: 'POST',
      headers,
    });
    if (!response.ok)
      throw new Error(
        response.status === 401
          ? 'Check your admin password.'
          : 'Could not update your sign-in. Try again.',
      );
    setPassword('');
  }
  const [password, setPassword] = useState('');
  const [order, setOrder] = useState<Entry[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [iconBusy, setIconBusy] = useState(false);
  const [feedback, setFeedback] = useState({ error: false, text: '' });
  const [url, setUrl] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [settings, setSettings] = useState(false);

  async function request(
    endpoint: string,
    body?: unknown,
    method = body ? 'POST' : 'GET',
  ) {
    const response = await fetch('/api/projects/' + endpoint, {
      method,
      cache: 'no-store',
      headers: {
        'x-admin-session': 'check',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => {
      throw new Error(
        'The server could not finish this request. Please try again.',
      );
    });
    if (!response.ok) throw new Error(result.error || 'Please try again.');
    return result;
  }

  async function run(task: () => Promise<void>) {
    setFeedback({ error: false, text: '' });
    setBusy(true);
    try {
      await task();
    } catch (error) {
      setFeedback({
        error: true,
        text:
          error instanceof Error
            ? error.message
            : 'Could not finish this change.',
      });
    } finally {
      setBusy(false);
    }
  }
  function edit(next: Draft | null) {
    setOrder(null);
    setFile(null);
    setDraft(next);
    setFeedback({ text: '', error: false });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function update(patch: Partial<Entry>) {
    setDraft((old) => (old ? { ...old, ...patch } : null));
  }
  function importLink(event: FormEvent) {
    event.preventDefault();
    run(async () => {
      const entry: Entry = await request('import', { url });
      const duplicate = projects?.find(
        (p) =>
          (p.slug || slugify(p.title)) === entry.slug ||
          p.title === entry.title,
      );
      if (duplicate)
        throw new Error(
          duplicate.title +
            ' is already on the shelf. Choose Edit below to make changes.',
        );
      edit(entry);
    });
  }

  async function change(
    endpoint: string,
    body: unknown,
    notice: string,
    method = 'POST',
  ) {
    const data = await request(endpoint, body, method);
    setProjects(data.projects);
    if (draft) edit(null);
    setUrl('');
    setFeedback({
      error: false,
      text:
        notice +
        (data.localOnly
          ? ''
          : ' The public page will update after deployment.'),
    });
  }
  function save(event: FormEvent) {
    event.preventDefault();
    if (!draft || busy || iconBusy) return;
    run(async () => {
      const payload = {
        ...draft,
        slug: slugify(draft.slug || draft.title),
        headline: draft.headline?.filter(Boolean),
        features: draft.features?.filter(([label, copy]) => label && copy),
        ...(file ? await upload(file) : {}),
      };
      if (new Blob([JSON.stringify(payload)]).size > 4_400_000)
        throw new Error(
          'Choose a smaller banner so the artwork fits in one save.',
        );
      await change('add', payload, draft.title + ' saved.');
    });
  }
  const preview = draft && makeApp(draft);

  return (
    <main id="shelf" className="manager">
      <ArtworkMasks />
      <header className="mast">
        <Link className="brand" href="/">
          <i className="mark" />
          Dean Fields
        </Link>
        {projects ? (
          <button
            className="manager-link"
            disabled={busy || iconBusy}
            onClick={() =>
              run(async () => {
                await session('lock');
                edit(null);
                setProjects(null);
                setPassword('');
                setAnalytics(false);
                setUrl('');
                setSettings(false);
              })
            }
          >
            <LockKeyhole size={16} /> Lock
          </button>
        ) : (
          <Link className="manager-link" href="/projects">
            All projects <ArrowUpRight size={16} />
          </Link>
        )}
      </header>
      <div className="manager-body">
        <h1>
          {analytics ? (
            <>
              Site <span>analytics.</span>
            </>
          ) : (
            <>
              Project <span>shelf.</span>
            </>
          )}
        </h1>
        {feedback.text && (
          <p className="notice" role={feedback.error ? 'alert' : 'status'}>
            {feedback.text}
          </p>
        )}
        {checking ? (
          <p role="status">Checking sign-in…</p>
        ) : !projects ? (
          <form
            className="panel login"
            aria-label="Admin sign in"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await session(remember ? 'remember' : 'login');
                setProjects(await request('list'));
              });
            }}
          >
            <label>
              Admin password
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                style={{ width: 16, height: 16, margin: 0 }}
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Stay signed in for 30 days
            </label>
            <button className="action" disabled={busy}>
              {busy ? 'Checking…' : 'Unlock editor'} <ArrowRight size={18} />
            </button>
          </form>
        ) : (
          <>
            {local && <p className="mode">Local changes only</p>}
            {!draft && !order && (
              <nav className="manager-tabs" aria-label="Admin sections">
                <button
                  disabled={busy}
                  aria-pressed={!analytics}
                  onClick={() => setAnalytics(false)}
                >
                  <LayoutGrid size={16} />
                  Projects
                </button>
                <button
                  disabled={busy}
                  aria-pressed={analytics}
                  onClick={() => {
                    setFeedback({ text: '', error: false });
                    setAnalytics(true);
                  }}
                >
                  <ChartColumn size={16} />
                  Analytics
                </button>
              </nav>
            )}
            {analytics ? (
              <Analytics projects={activeFirst(projects)} />
            ) : draft && preview ? (
              <form
                className="panel edit"
                aria-label="Project editor"
                onInvalidCapture={(e) =>
                  (e.target as HTMLElement)
                    .closest('details')
                    ?.setAttribute('open', '')
                }
                onSubmit={save}
              >
                <div className="panel-head">
                  <h2>
                    {draft.originalTitle ? 'Edit project' : 'Review project'}
                  </h2>
                  <button
                    aria-label="Cancel"
                    type="button"
                    className="manager-link"
                    onClick={() => edit(null)}
                    disabled={busy || iconBusy}
                  >
                    <X size={20} />
                  </button>
                </div>
                <fieldset disabled={busy || iconBusy}>
                  <div className="review" style={colors(preview)}>
                    <Icon app={preview} />
                    <div>
                      <strong>{draft.title || 'New project'}</strong>
                      <small>/apps/{preview.slug}</small>
                    </div>
                    {!!draft.screens?.length && (
                      <div className="mini-screens">
                        {draft.screens.map((screen) => (
                          <Image
                            unoptimized
                            key={screen.src}
                            alt={screen.alt}
                            width={40}
                            height={82}
                            src={screen.src}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <IconEditor
                    project={draft}
                    update={update}
                    requestPreview={(input) => request('icon', input)}
                    setWorking={setIconBusy}
                    configured={iconsConfigured}
                  />
                  <label>
                    App name
                    <input
                      required
                      value={draft.title}
                      onChange={(e) => update({ title: e.target.value })}
                    />
                  </label>
                  <label>
                    Description
                    <textarea
                      required
                      placeholder="What does this app do?"
                      rows={3}
                      value={draft.description}
                      onChange={(e) => update({ description: e.target.value })}
                    />
                  </label>
                  <label className="archive-check">
                    <input
                      type="checkbox"
                      checked={!!draft.archived}
                      onChange={(e) => update({ archived: e.target.checked })}
                    />
                    <span>
                      Archived
                      <small>
                        Still visible, no longer actively maintained.
                      </small>
                    </span>
                  </label>
                  <details>
                    <summary>
                      Landing page and artwork <ChevronDown size={17} />
                    </summary>
                    <div className="more-fields">
                      <LandingFields project={draft} update={update} />
                      <label>
                        Banner image URL
                        <input
                          value={draft.imageSrc || ''}
                          onChange={(e) => update({ imageSrc: e.target.value })}
                        />
                      </label>
                      <label>
                        Upload a banner
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                          onChange={(e) => setFile(e.target.files?.[0] || null)}
                        />
                      </label>
                      {!!draft.screens?.length && (
                        <button
                          type="button"
                          className="manager-link"
                          onClick={() => update({ screens: [] })}
                        >
                          Remove screenshots to use a banner
                        </button>
                      )}
                      {draft.palette && (
                        <div className="swatches">
                          {['Background', 'Glow', 'Accent'].map((label, i) => (
                            <label key={label}>
                              {label}
                              <input
                                type="color"
                                value={draft.palette![i]}
                                onChange={(e) =>
                                  update({
                                    palette: draft.palette!.map((color, j) =>
                                      i === j ? e.target.value : color,
                                    ),
                                  })
                                }
                              />
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  </details>
                  <LegalFields project={draft} update={update} />
                  <div className="panel-head">
                    {draft.originalTitle ? (
                      <button
                        type="button"
                        className="manager-link danger"
                        onClick={() => {
                          if (
                            confirm(
                              'Permanently remove ' +
                                draft.originalTitle +
                                ' from the shelf?',
                            )
                          )
                            run(() =>
                              change(
                                'delete',
                                { title: draft.originalTitle },
                                'Project removed.',
                              ),
                            );
                        }}
                      >
                        <Trash2 size={17} />
                        Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="manager-link"
                        onClick={() => edit(null)}
                      >
                        Cancel
                      </button>
                    )}
                    <button className="action">
                      {busy
                        ? 'Saving…'
                        : draft.originalTitle
                          ? 'Save changes'
                          : 'Add project'}{' '}
                      <ArrowRight size={17} />
                    </button>
                  </div>
                </fieldset>
              </form>
            ) : order ? (
              <ProjectOrder
                order={order}
                onChange={setOrder}
                busy={busy}
                onCancel={() => setOrder(null)}
                onSave={() =>
                  run(async () => {
                    const previous = activeFirst(projects).map((p) => ({
                      slug: projectSlug(p),
                      archived: !!p.archived,
                    }));
                    await change(
                      'list',
                      { order: order.map(projectSlug), previous },
                      'Project order saved.',
                      'PATCH',
                    );
                    setOrder(null);
                  })
                }
              />
            ) : (
              <>
                <form className="panel import" onSubmit={importLink}>
                  <div className="panel-head">
                    <h2>Add from a link</h2>
                    <button
                      disabled={busy}
                      type="button"
                      className="manager-link"
                      onClick={() => edit({ ...blank })}
                    >
                      <Plus size={16} />
                      Manual
                    </button>
                  </div>
                  <p>App Store, Google Play, GitHub or a public website.</p>
                  <div className="paste">
                    <label>
                      <Link2 size={20} />
                      <input
                        required
                        aria-label="Project link"
                        inputMode="url"
                        autoCapitalize="none"
                        placeholder="Paste a project link"
                        value={url}
                        disabled={busy}
                        onChange={(e) => setUrl(e.target.value)}
                      />
                    </label>
                    <button className="action" disabled={busy || !url.trim()}>
                      {busy && url ? 'Working…' : 'Import'}{' '}
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </form>
                <section className="panel projects-list">
                  <div className="panel-head">
                    <h2>Your projects</h2>
                    {projects.length > 1 && (
                      <button
                        type="button"
                        className="manager-link"
                        disabled={busy}
                        onClick={() => {
                          setOrder(activeFirst(projects));
                          setFeedback({ text: '', error: false });
                          window.scrollTo({ top: 0, behavior: 'instant' });
                        }}
                      >
                        <ArrowDownUp size={16} /> Reorder
                      </button>
                    )}
                  </div>
                  <p>
                    Archive a project to mark it as inactive. It stays on the
                    shelf.
                  </p>
                  {activeFirst(projects).map((item) => {
                    const app = makeApp(item);
                    const toggle = item.archived ? 'Restore' : 'Archive';
                    return (
                      <div
                        className="project-row"
                        role="group"
                        aria-label={item.title}
                        data-project={app.slug}
                        key={app.slug}
                        style={colors(app)}
                      >
                        <Icon app={app} />
                        <div className="row-name">
                          <strong>{item.title}</strong>
                          {item.archived ? (
                            <span className="archive-badge">Archived</span>
                          ) : (
                            <small>{app.category}</small>
                          )}
                        </div>
                        <button
                          className="manager-link"
                          disabled={busy}
                          aria-label={toggle + ' ' + item.title}
                          onClick={() =>
                            run(() =>
                              change(
                                'list',
                                { slug: app.slug, archived: !item.archived },
                                item.title +
                                  (item.archived ? ' restored.' : ' archived.'),
                                'PATCH',
                              ),
                            )
                          }
                        >
                          {item.archived ? (
                            <ArchiveRestore size={16} />
                          ) : (
                            <Archive size={16} />
                          )}
                          {toggle}
                        </button>
                        <button
                          className="manager-link"
                          disabled={busy}
                          aria-label={'Edit ' + item.title}
                          onClick={() =>
                            edit({ ...item, originalTitle: item.title })
                          }
                        >
                          <Pencil size={15} />
                          Edit
                        </button>
                      </div>
                    );
                  })}
                  {!projects.length && (
                    <p>Paste a link above to add your first project.</p>
                  )}
                </section>
                <button
                  className="manager-link"
                  aria-expanded={settings}
                  onClick={() => setSettings(!settings)}
                >
                  Social links and settings <ChevronDown size={14} />
                </button>
                {settings && <LegacySettings />}
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}

async function upload(file: File) {
  if (file.size > 3000000)
    throw new Error('Choose an image smaller than 3 MB.');
  const base64Image = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not open that image.'));
    reader.readAsDataURL(file);
  });
  return {
    base64Image,
    imageFilename: Date.now() + '_' + file.name.replace(/[^a-zA-Z0-9.-]/g, '_'),
  };
}
