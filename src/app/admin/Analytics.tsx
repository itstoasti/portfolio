import { useEffect, useState } from 'react';
import {
  RefreshCw,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  Eye,
  MousePointer2,
  Users,
  ExternalLink,
  Mail,
  FilePenLine,
  CircleAlert,
  LayoutGrid,
  Globe,
  Boxes,
  Inbox,
} from 'lucide-react';
import { makeApp, type Entry } from '@/src/lib/project';
import { colors, Icon } from '@/src/components/shelf/Icon';
import { excluded, setExcluded } from '@/src/lib/traffic-preference';
import { sources, devices } from '@/src/lib/analytics';
import type { AnalyticsReport, Day } from '@/src/lib/analytics';

function sum(day: Day, prefix: string) {
  return Object.entries(day.counts).reduce(
    (n, [event, count]) => (event.startsWith(prefix) ? n + count : n),
    0,
  );
}
function label(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

const sections = ['Overview', 'Apps', 'Traffic', 'Support'] as const;
type Section = (typeof sections)[number];
const metrics = {
  'view:': ['Page views', Eye],
  'entry:': ['Visits', Users],
  'click:': ['App clicks', MousePointer2],
  'out:': ['Link clicks', ExternalLink],
  'sent:': ['Sent', Mail],
  'draft:': ['Drafts', FilePenLine],
  'failed:': ['Failed', CircleAlert],
} as const;
type Metric = keyof typeof metrics;
const fmt = (n: number) => n.toLocaleString();
function Breakdown({
  title,
  rows,
}: {
  title: string;
  rows: [string, number][];
}) {
  const total = rows.reduce((n, row) => n + row[1], 0);
  return (
    <section className="panel">
      <h2>{title}</h2>
      {!total ? (
        <p className="quiet">No visits in this period</p>
      ) : (
        rows
          .sort((a, b) => b[1] - a[1])
          .map(([name, n], i) => (
            <div className="split-row" key={i}>
              <span>{name}</span>
              <b>{fmt(n)}</b>
              <small>{Math.round((n / total) * 100)}%</small>
              <div className="rank-meter">
                <div style={{ width: (n / total) * 100 + '%' }} />
              </div>
            </div>
          ))
      )}
    </section>
  );
}

function BrowserFilter() {
  const [hidden, setHidden] = useState(excluded);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const sync = () => setHidden(excluded());
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, []);
  return (
    <div className="browser-filter">
      <div>
        <strong aria-live="polite">
          {hidden ? 'This browser is excluded' : 'This browser is counted'}
        </strong>
        <small>
          {failed
            ? 'Allow site cookies to save your preference.'
            : 'Applies to new visits, clicks and drafts. Support sends and failures are always counted.'}
        </small>
      </div>
      <button
        role="switch"
        aria-label="Exclude this browser from analytics"
        aria-checked={hidden}
        onClick={() => {
          const saved = setExcluded(!hidden);
          setFailed(saved === hidden);
          setHidden(saved);
        }}
      />
    </div>
  );
}

export function Analytics({ projects }: { projects: Entry[] }) {
  const [section, setSection] = useState<Section>('Overview');
  const [metric, setMetric] = useState<Metric>('view:');
  const [dest, setDest] = useState(false);
  const [sort, setSort] = useState(0);
  const [ascending, setAscending] = useState(false);
  function change(next: Section) {
    setSection(next);
    setFocus(undefined);
    setDest(false);
    setSort(0);
    setAscending(false);
    setMetric(
      next === 'Support' ? 'sent:' : next === 'Traffic' ? 'entry:' : 'view:',
    );
  }
  const [period, setPeriod] = useState(30);
  const [revision, refresh] = useState(0);
  const [report, setReport] = useState<AnalyticsReport>();
  const [error, setError] = useState('');
  const [focus, setFocus] = useState<number>();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const r = await fetch('/api/analytics?days=' + period, {
          headers: { 'x-admin-session': 'check' },
          cache: 'no-store',
          signal: controller.signal,
        });
        const body = await r.json();
        if (!r.ok) throw Error(body.error);
        if (!controller.signal.aborted) setReport(body);
      } catch (e) {
        if (!controller.signal.aborted)
          setError(
            e instanceof Error ? e.message : 'Could not load analytics.',
          );
      }
    }
    void load();
    return () => controller.abort();
  }, [period, revision]);
  function reload(n: number) {
    setError('');
    setFocus(undefined);
    setReport(undefined);
    setPeriod(n);
    refresh((x) => x + 1);
  }
  const days = report?.days || [];
  const total = (prefix: string) =>
    days.reduce((n, d) => n + sum(d, prefix), 0);
  const count = (key: string) =>
    days.reduce((n, d) => n + (d.counts[key] || 0), 0);
  const support = section === 'Support';
  const overview = section === 'Overview';
  const cards: Metric[] = support
    ? ['sent:', 'draft:', 'failed:']
    : ['view:', 'entry:', 'click:', 'out:'];
  const metricLabel =
    metric === 'sent:'
      ? 'emails sent'
      : metric === 'failed:'
        ? 'send failures'
        : metrics[metric][0].toLowerCase();
  const series = days.map((d) => sum(d, metric));
  const peak = Math.max(1, ...series);
  const selected = focus ?? days.length - 1;
  const apps = projects.map(makeApp);
  const headers = support
    ? ['Sent', 'Drafts', 'Failed']
    : dest
      ? ['Apple', 'Play', 'Web']
      : ['Clicks', 'Views', 'Links', 'Rate'];
  const rows = apps
    .map((app) => {
      const value = (key: string) => count(key + ':' + app.slug);
      const views = count('view:' + app.url);
      const values = support
        ? ['sent', 'draft', 'failed'].map(value)
        : dest
          ? ['apple', 'play', 'web'].map(value)
          : [
              value('click'),
              views,
              value('out'),
              views ? (value('converted') * 100) / views : -1,
            ];
      return { app, values };
    })
    .sort(
      (a, b) =>
        (ascending ? 1 : -1) * (a.values[sort] - b.values[sort]) ||
        b.values[1] - a.values[1],
    );
  return (
    <section className="metrics">
      <div className="report-tools">
        <nav aria-label="Analytics reports">
          {sections.map((name, i) => {
            const Glyph = [LayoutGrid, Boxes, Globe, Inbox][i];
            return (
              <button
                key={name}
                aria-pressed={name === section}
                onClick={() => change(name)}
              >
                <Glyph size={16} />
                {name}
              </button>
            );
          })}
        </nav>
        <div className="periods">
          {[7, 30, 90].map((n) => (
            <button
              key={n}
              aria-pressed={period === n}
              aria-label={'Last ' + n + ' days'}
              onClick={() => reload(n)}
            >
              {n}d
            </button>
          ))}
          <button aria-label="Refresh analytics" onClick={() => reload(period)}>
            <RefreshCw size={16} />
          </button>
        </div>
      </div>
      <BrowserFilter />
      {error ? (
        <p role="alert">{error}</p>
      ) : !report ? (
        <p role="status">Loading analytics…</p>
      ) : (
        <>
          {(overview || support) && (
            <div className="stat-cards">
              {cards.map((key) => {
                const [name, Glyph] = metrics[key];
                return (
                  <button
                    key={key}
                    aria-pressed={metric === key}
                    onClick={() => {
                      setMetric(key);
                      setFocus(undefined);
                    }}
                  >
                    <span>
                      <Glyph size={17} />
                      {name}
                    </span>
                    <strong>{fmt(total(key))}</strong>
                  </button>
                );
              })}
            </div>
          )}
          <div
            className={
              'reports ' + (overview ? 'overview' : support ? 'support' : '')
            }
          >
            {(overview || support) && (
              <div className="panel trend">
                <h2>Daily {metricLabel}</h2>
                <div className="chart-readout">
                  {label(days[selected].date)} · {fmt(series[selected])}{' '}
                  {metricLabel}
                </div>
                {total(metric) ? (
                  <div
                    className="traffic-bars"
                    onMouseLeave={() => setFocus(undefined)}
                  >
                    {days.map((d, i) => (
                      <button
                        key={d.date}
                        aria-label={
                          label(d.date) +
                          ', ' +
                          series[i] +
                          ' ' +
                          metrics[metric][0]
                        }
                        aria-pressed={selected === i}
                        onFocus={() => setFocus(i)}
                        onMouseEnter={() => setFocus(i)}
                        onClick={() => setFocus(i)}
                      >
                        <span
                          style={{ height: (series[i] / peak) * 100 + '%' }}
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="quiet empty-chart">
                    No {metricLabel} in this period
                  </div>
                )}
                <div className="chart-axis">
                  <small>{label(days[0].date)}</small>
                  <small>UTC</small>
                  <small>Today</small>
                </div>
              </div>
            )}
            {overview ? (
              <div className="panel leaders">
                <div className="report-heading">
                  <h2>Top apps</h2>
                  <button onClick={() => change('Apps')}>
                    All apps <ArrowRight size={15} />
                  </button>
                </div>
                <small>Ranked by app clicks</small>
                {rows
                  .filter((r) => r.values[0] > 0)
                  .slice(0, 5)
                  .map(({ app, values }) => (
                    <div
                      className="rank-app"
                      key={app.slug}
                      style={colors(app)}
                    >
                      <Icon app={app} />
                      <div>
                        {app.title}
                        <div className="rank-meter">
                          <div
                            style={{
                              width:
                                (values[0] * 100) / rows[0].values[0] + '%',
                            }}
                          />
                        </div>
                      </div>
                      <b>{fmt(values[0])}</b>
                    </div>
                  ))}
                {!rows[0]?.values[0] && (
                  <p className="quiet">
                    Rankings appear after the first app click.
                  </p>
                )}
              </div>
            ) : section === 'Traffic' ? (
              <>
                <Breakdown
                  title="Referral sources"
                  rows={sources.map((n) => [n, count('source:' + n)])}
                />
                <Breakdown
                  title="Devices"
                  rows={devices.map((n) => [n, count('device:' + n)])}
                />
                <Breakdown
                  title="Entry pages"
                  rows={[
                    ['Home', '/'],
                    ['All projects', '/projects'],
                    ['Blog', '/blogs'],
                    ...apps.map((a) => [a.title, a.url]),
                  ]
                    .filter(([, path]) => count('entry:' + path))
                    .map(([name, path]) => [name, count('entry:' + path)])}
                />
                <small className="report-note">
                  {fmt(total('entry:'))} visits · A new tab or 30 minutes
                  between page views starts a visit.
                </small>
              </>
            ) : (
              <div className="panel report-table">
                <div className="report-heading">
                  <h2>{support ? 'Support by app' : 'App performance'}</h2>
                  {!support && (
                    <div className="periods">
                      {['Engagement', 'Destinations'].map((name, i) => (
                        <button
                          key={name}
                          aria-pressed={dest === !!i}
                          onClick={() => {
                            setDest(!!i);
                            setSort(0);
                            setAscending(false);
                          }}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <p>
                  {support
                    ? 'Sent counts messages accepted by the email service. Drafts open in the visitor’s email app. Sending a draft can’t be verified.'
                    : dest
                      ? 'Clicks to the App Store, Google Play and web apps. Store clicks don’t confirm installs.'
                      : 'Clicks open an app page. Links lead to stores or web apps. Rate shows the share of app page views with a link click.'}
                </p>
                <table>
                  <thead>
                    <tr>
                      <th>App</th>
                      {headers.map((name, i) => (
                        <th
                          key={name}
                          aria-sort={
                            sort === i
                              ? ascending
                                ? 'ascending'
                                : 'descending'
                              : 'none'
                          }
                        >
                          <button
                            onClick={() => {
                              setAscending(sort === i ? !ascending : false);
                              setSort(i);
                            }}
                          >
                            {name}
                            {sort === i &&
                              (ascending ? (
                                <ArrowUp size={13} />
                              ) : (
                                <ArrowDown size={13} />
                              ))}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ app, values }) => (
                      <tr key={app.slug}>
                        <th scope="row">
                          <div className="rank-app" style={colors(app)}>
                            <Icon app={app} />
                            <div>
                              {app.title}
                              {app.archived && <small>Archived</small>}
                            </div>
                          </div>
                        </th>
                        {values.map((v, i) => (
                          <td
                            key={i}
                            data-label={headers[i]}
                            className={sort === i ? 'sorted' : ''}
                          >
                            {v < 0
                              ? '—'
                              : i === 3
                                ? v.toFixed(1) + '%'
                                : fmt(v)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {support && (
                  <small>
                    Failed counts send errors after validation. Direct emails
                    outside the form aren’t included.
                  </small>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
