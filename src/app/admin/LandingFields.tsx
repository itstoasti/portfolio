import { slugify, type Entry } from '@/src/lib/project';

type Props = { project: Entry; update: (changes: Partial<Entry>) => void };
const fieldStyle = 'admin-field';

function Field({
  label,
  value,
  onChange,
  placeholder,
  rows,
}: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <label className="block text-sm  space-y-1">
      <span>{label}</span>
      {rows ? (
        <textarea
          className={fieldStyle}
          rows={rows}
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          className={fieldStyle}
          value={value ?? ''}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </label>
  );
}

export function LandingFields({ project, update }: Props) {
  const platform = project.platform || 'mobile';
  const headline = project.headline || [];
  const features = project.features || [];
  function editFeature(row: number, column: number, value: string) {
    const next = Array.from(
      { length: Math.max(features.length, row + 1) },
      (_, i) => [...(features[i] ?? ['', ''])],
    );
    next[row][column] = value;
    update({ features: next });
  }
  return (
    <>
      <div className="editor-grid">
        <label className="text-sm  space-y-1">
          <span>Platform</span>
          <select
            className={fieldStyle}
            value={platform}
            onChange={(e) => update({ platform: e.target.value })}
          >
            <option value="mobile">Mobile app</option>
            <option value="both">Mobile app with web version</option>
            <option value="web">Web app</option>
            <option value="website">Website</option>
          </select>
        </label>
        <Field
          label="Category"
          value={project.category}
          onChange={(category) => update({ category })}
        />
        <Field
          label="Page URL after /apps/"
          value={project.slug}
          placeholder={slugify(project.title)}
          onChange={(slug) => update({ slug })}
        />
        <Field
          label="Square icon path or URL"
          value={project.iconSrc}
          placeholder="/projects/icon.webp"
          onChange={(iconSrc) => update({ iconSrc })}
        />
        {platform === 'web' && (
          <Field
            label="Web app URL"
            value={project.link}
            onChange={(link) => update({ link })}
          />
        )}
        {(platform === 'mobile' || platform === 'both') && (
          <>
            <Field
              label="Google Play URL"
              value={project.playStore}
              onChange={(playStore) => update({ playStore })}
            />
            <Field
              label="App Store URL"
              value={project.appStore}
              onChange={(appStore) => update({ appStore })}
            />
          </>
        )}
        <Field
          label="Headline"
          value={headline[0]}
          placeholder={project.title}
          onChange={(value) => update({ headline: [value, headline[1] || ''] })}
        />
        <Field
          label="Headline in accent color"
          value={headline[1]}
          onChange={(value) => update({ headline: [headline[0] || '', value] })}
        />
      </div>
      <Field
        label="Feature section heading"
        value={project.section}
        onChange={(section) => update({ section })}
      />
      {Array.from({ length: Math.max(3, features.length) }, (_, i) => (
        <div key={i} className="editor-grid">
          <Field
            rows={2}
            label={'Feature ' + (i + 1)}
            value={features[i]?.[0]}
            onChange={(value) => editFeature(i, 0, value)}
          />
          <Field
            rows={4}
            label={'Feature ' + (i + 1) + ' description'}
            value={features[i]?.[1]}
            onChange={(value) => editFeature(i, 1, value)}
          />
        </div>
      ))}
      <button
        type="button"
        className="manager-link"
        onClick={() => editFeature(Math.max(3, features.length), 0, '')}
      >
        + Add feature
      </button>
    </>
  );
}
