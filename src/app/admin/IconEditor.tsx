import { useRef, useState } from 'react';
import { Sparkles, Upload, Undo2, Check, X, LoaderCircle } from 'lucide-react';
import { Icon, colors } from '@/src/components/shelf/Icon';
import { makeApp, type Entry } from '@/src/lib/project';

type Candidate = {
  src: string;
  cutout: boolean;
  palette: string[];
  usedOriginal?: boolean;
};
type Props = {
  project: Entry;
  update: (patch: Partial<Entry>) => void;
  requestPreview: (input: unknown) => Promise<Candidate>;
  setWorking: (busy: boolean) => void;
  configured: boolean;
};

export function IconEditor({
  project,
  update,
  requestPreview,
  setWorking,
  configured,
}: Props) {
  const file = useRef<HTMLInputElement>(null);
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [working, setStatus] = useState('');
  const [error, setError] = useState('');
  const [match, setMatch] = useState(true);
  const ready = !!(project.title.trim() && project.description.trim());
  const originalPalette = project.shelfIcon
    ? project.shelfIcon.originalPalette
    : project.palette;
  const sample =
    candidate &&
    makeApp({
      ...project,
      shelfIcon: candidate,
      palette: match ? candidate.palette : project.palette,
    });
  async function prepare(upload?: File) {
    setError('');
    setWorking(true);
    setStatus(upload ? 'Preparing preview…' : 'Sculpting your icon…');
    try {
      if (upload && upload.size > 3_000_000)
        throw new Error('Choose an icon up to 3 MB.');
      const input = upload
        ? {
            upload: await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = () =>
                reject(new Error('Could not open that file.'));
              reader.readAsDataURL(upload);
            }),
          }
        : {
            title: project.title,
            description: project.description,
            iconSrc: project.iconSrc,
          };
      setCandidate(await requestPreview(input));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not prepare the icon.',
      );
    } finally {
      setWorking(false);
      setStatus('');
    }
  }
  function apply() {
    if (!candidate) return;
    update({
      shelfIcon: {
        src: candidate.src,
        cutout: candidate.cutout,
        originalPalette,
      },
      ...(match ? { palette: candidate.palette } : {}),
    });
    setCandidate(null);
    setError('');
  }
  return (
    <div className="icon-editor">
      <div className="icon-tools">
        <button
          className="manager-link sculpt"
          type="button"
          disabled={!ready || !configured}
          onClick={() => prepare()}
        >
          <Sparkles size={17} />
          {candidate?.usedOriginal !== undefined
            ? 'Regenerate'
            : 'Generate 3D icon'}
        </button>
        <button
          className="manager-link"
          type="button"
          onClick={() => file.current?.click()}
        >
          <Upload size={16} />
          Upload icon
        </button>
        <input
          hidden
          aria-label="Upload icon file"
          ref={file}
          type="file"
          accept="image/webp,image/png,image/jpeg"
          onChange={(e) => {
            const selected = e.target.files?.[0];
            e.target.value = '';
            if (selected) prepare(selected);
          }}
        />
        {project.shelfIcon && (
          <button
            type="button"
            className="manager-link"
            onClick={() => {
              update({ shelfIcon: undefined, palette: originalPalette });
              setCandidate(null);
              setError('');
            }}
          >
            <Undo2 size={16} />
            Use original
          </button>
        )}
      </div>
      <small>
        {!configured
          ? 'Set OPENAI_API_KEY on the server to enable 3D generation.'
          : !ready
            ? 'Add a name and description to generate an icon.'
            : 'Each generation sends the app details and available artwork to OpenAI and uses API credit.'}
      </small>
      {working && (
        <div className="icon-working" role="status">
          <LoaderCircle size={20} />
          {working}
        </div>
      )}
      {error && <small role="alert">{error}</small>}
      {candidate && sample && (
        <div className="icon-sample" style={colors(sample)}>
          <Icon app={sample} />
          <div>
            <strong>
              {candidate.usedOriginal === undefined
                ? 'Uploaded icon'
                : '3D preview'}
            </strong>
            {candidate.usedOriginal === false && (
              <small>Based on the app name and description.</small>
            )}
            <label className="archive-check">
              <input
                type="checkbox"
                checked={match}
                onChange={(e) => setMatch(e.target.checked)}
              />
              Match page colors
            </label>
            <div className="icon-tools">
              <button type="button" className="action" onClick={apply}>
                <Check size={17} />
                Use this icon
              </button>
              <button
                type="button"
                className="manager-link"
                onClick={() => {
                  setCandidate(null);
                  setError('');
                }}
              >
                <X size={16} />
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
