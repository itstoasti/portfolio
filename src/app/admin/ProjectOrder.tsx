import { Reorder, useDragControls, MotionConfig } from 'motion/react';
import { ArrowDown, ArrowUp, Check, GripVertical } from 'lucide-react';
import { Icon, colors } from '@/src/components/shelf/Icon';
import { makeApp, projectSlug, type Entry } from '@/src/lib/project';

type Props = {
  order: Entry[];
  onChange: (order: Entry[]) => void;
  busy: boolean;
  onSave: () => void;
  onCancel: () => void;
};

function SortRow({
  item,
  position,
  first,
  last,
  busy,
  move,
}: {
  item: Entry;
  position: number;
  first: boolean;
  last: boolean;
  busy: boolean;
  move: (offset: number) => void;
}) {
  const controls = useDragControls();
  const app = makeApp(item);
  return (
    <Reorder.Item
      value={item}
      className="project-row sort-row"
      dragListener={false}
      dragControls={controls}
      drag={busy ? false : 'y'}
      dragMomentum={false}
      whileDrag={{ boxShadow: '0 8px 24px #17397920' }}
      style={colors(app)}
    >
      <span
        className="sort-handle"
        aria-hidden="true"
        onPointerDown={(e) => {
          if (!busy) controls.start(e);
        }}
      >
        <GripVertical size={20} />
      </span>
      <Icon app={app} />
      <div className="row-name">
        <strong>{app.title}</strong>
        <small>
          {position <= 4 ? 'Home · ' + position : 'Gallery · ' + position}
        </small>
      </div>
      <div className="sort-arrows">
        <button
          type="button"
          disabled={busy || first}
          aria-label={'Move ' + app.title + ' up'}
          onClick={() => move(-1)}
        >
          <ArrowUp size={18} />
        </button>
        <button
          type="button"
          disabled={busy || last}
          aria-label={'Move ' + app.title + ' down'}
          onClick={() => move(1)}
        >
          <ArrowDown size={18} />
        </button>
      </div>
    </Reorder.Item>
  );
}

export function ProjectOrder({
  order,
  onChange,
  busy,
  onSave,
  onCancel,
}: Props) {
  const active = order.filter((p) => !p.archived);
  const archived = order.filter((p) => p.archived);
  return (
    <MotionConfig reducedMotion="user">
      <section className="panel order-panel">
        <h2>Reorder projects</h2>
        <p>
          Drag the handles or use the arrows within each group. The first four
          projects appear on the homepage.
        </p>
        {[active, archived].map((group, i) => {
          if (!group.length) return null;
          const name = i ? 'Archived' : 'Active';
          const offset = i ? active.length : 0;
          return (
            <div key={name}>
              <h3>{name}</h3>
              <Reorder.Group
                axis="y"
                aria-label={name + ' projects'}
                values={group}
                onReorder={(items) => {
                  if (!busy)
                    onChange(
                      i ? [...active, ...items] : [...items, ...archived],
                    );
                }}
              >
                {group.map((item, index) => (
                  <SortRow
                    key={projectSlug(item)}
                    item={item}
                    position={offset + index + 1}
                    first={index === 0}
                    last={index === group.length - 1}
                    busy={busy}
                    move={(delta) => {
                      const next = [...order];
                      const at = offset + index;
                      [next[at], next[at + delta]] = [
                        next[at + delta],
                        next[at],
                      ];
                      onChange(next);
                    }}
                  />
                ))}
              </Reorder.Group>
            </div>
          );
        })}
        <div className="panel-head sort-footer">
          <button
            type="button"
            className="manager-link"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="action"
            disabled={busy}
            onClick={onSave}
          >
            {busy ? 'Saving…' : 'Save order'} <Check size={17} />
          </button>
        </div>
      </section>
    </MotionConfig>
  );
}
