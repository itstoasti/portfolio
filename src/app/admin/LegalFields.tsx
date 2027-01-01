import { projectSlug, type Entry } from '@/src/lib/project';
import { documents, kinds } from '@/src/lib/legal';
import { ChevronDown } from 'lucide-react';

export function LegalFields({
  project,
  update,
}: {
  project: Entry;
  update: (value: Partial<Entry>) => void;
}) {
  return (
    <details>
      <summary>
        Privacy policy and terms of use <ChevronDown size={17} />
      </summary>
      <div className="more-fields">
        <small>
          Choose a separate document for this app. Published text is public.
          Only paste content you want to publish.
        </small>
        {kinds.map((kind) => {
          const doc = project[kind];
          const mode = doc?.url !== undefined ? 'url' : doc ? 'text' : 'off';
          const label = documents[kind];
          return (
            <div key={kind}>
              <label>
                {label}
                <select
                  value={mode}
                  onChange={(e) =>
                    update({
                      [kind]:
                        e.target.value === 'off'
                          ? null
                          : e.target.value === 'text'
                            ? { text: '' }
                            : { url: '' },
                    })
                  }
                >
                  <option value="off">Hidden</option>
                  <option value="text">Host on this site</option>
                  <option value="url">Link to another site</option>
                </select>
              </label>
              {mode === 'url' && (
                <label>
                  {label} URL
                  <input
                    type="url"
                    required
                    pattern="https://.+"
                    placeholder="https://"
                    value={doc?.url ?? ''}
                    onChange={(e) =>
                      update({ [kind]: { url: e.target.value } })
                    }
                  />
                </label>
              )}
              {mode === 'text' && (
                <label>
                  {label} text
                  <textarea
                    rows={9}
                    maxLength={100000}
                    required
                    value={doc?.text ?? ''}
                    onChange={(e) =>
                      update({ [kind]: { text: e.target.value } })
                    }
                  />
                  <small>
                    /apps/{projectSlug(project) || 'your-app'}/{kind}
                  </small>
                </label>
              )}
            </div>
          );
        })}
      </div>
    </details>
  );
}
