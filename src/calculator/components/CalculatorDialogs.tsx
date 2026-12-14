import { ReactNode, useEffect, useRef, useState } from 'react';
import { SavedGraph } from '../types';
import { Icon } from '../../components/ui';

export function Modal({
  title,
  note,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  note?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const first =
      ref.current?.querySelector<HTMLElement>(
        '.calc-modal__body input, .calc-modal__body button, .calc-modal__body select, .calc-modal__body textarea',
      ) ??
      ref.current?.querySelector<HTMLElement>(
        'button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
    first?.focus();
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="calc-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className={`calc-modal ${wide ? 'calc-modal--wide' : ''}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="calc-modal-title"
        ref={ref}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="calc-modal__head">
          <div>
            <h2 id="calc-modal-title">{title}</h2>
            {note ? <p>{note}</p> : null}
          </div>
          <button type="button" className="calc-iconbtn" onClick={onClose} aria-label="Close dialog">
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className="calc-modal__body">{children}</div>
      </div>
    </div>
  );
}

const SHORTCUT_GROUPS: { title: string; items: { keys: string; action: string }[] }[] = [
  {
    title: 'Editing',
    items: [
      { keys: 'Ctrl / ⌘ + Z', action: 'Undo' },
      { keys: 'Ctrl / ⌘ + Shift + Z or Ctrl + Y', action: 'Redo' },
      { keys: 'Ctrl / ⌘ + Enter', action: 'Add an expression' },
      { keys: 'Delete / Backspace', action: 'Delete the selected expression (outside an input)' },
      { keys: 'Esc', action: 'Close a dialog, or minimize the calculator' },
    ],
  },
  {
    title: 'Graph',
    items: [
      { keys: 'Scroll / pinch', action: 'Zoom at the pointer' },
      { keys: 'Drag', action: 'Pan the window' },
      { keys: '+ / −', action: 'Zoom in or out' },
      { keys: '0', action: 'Reset the window' },
      { keys: 'F', action: 'Fit all visible graphs' },
      { keys: 'Arrow keys (canvas focused)', action: 'Pan the window' },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { keys: 'F11', action: 'Maximize the calculator' },
      { keys: '[', action: 'Collapse or show the expressions panel' },
      { keys: ']', action: 'Collapse or show the analysis panel' },
      { keys: '?', action: 'Open this shortcut reference' },
    ],
  },
];

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      title="Keyboard shortcuts"
      note="Shortcuts never fire while you are typing in an expression field."
      onClose={onClose}
      wide
    >
      <div className="calc-shortcuts">
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title}>
            <h3>{group.title}</h3>
            <dl>
              {group.items.map((item) => (
                <div key={item.keys}>
                  <dt>
                    <kbd>{item.keys}</kbd>
                  </dt>
                  <dd>{item.action}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Modal>
  );
}

function formatSavedDate(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return 'Saved locally';
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function SaveDialog({
  savedGraphs,
  defaultName,
  onClose,
  onSave,
  onOpen,
  onDelete,
  onDuplicate,
  onRename,
}: {
  savedGraphs: SavedGraph[];
  defaultName: string;
  onClose: () => void;
  onSave: (name: string) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onRename: (id: string, name: string) => void;
}) {
  const [name, setName] = useState(defaultName);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  return (
    <Modal
      title="Saved graphs"
      note="Saved in this browser. Nothing is uploaded; deleting a saved graph cannot be undone."
      onClose={onClose}
      wide
    >
      <div className="calc-save-row">
        <label>
          <span>Save the current workspace as</span>
          <input
            className="calc-input"
            value={name}
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && name.trim()) onSave(name.trim());
            }}
            placeholder="Untitled graph"
          />
        </label>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!name.trim()}
          onClick={() => onSave(name.trim())}
        >
          Save
        </button>
      </div>

      <div className="calc-saved-list">
        {savedGraphs.length === 0 ? (
          <p className="calc-hint">No saved graphs yet. Save the current workspace to keep a copy.</p>
        ) : (
          savedGraphs.map((saved) => (
            <div className="calc-saved-item" key={saved.id}>
              <div className="calc-saved-item__main">
                {renamingId === saved.id ? (
                  <div className="row" style={{ gap: 8 }}>
                    <input
                      className="calc-input"
                      value={renameValue}
                      maxLength={100}
                      onChange={(event) => setRenameValue(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && renameValue.trim()) {
                          onRename(saved.id, renameValue.trim());
                          setRenamingId(null);
                        }
                        if (event.key === 'Escape') setRenamingId(null);
                      }}
                      aria-label="Saved graph name"
                    />
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        if (renameValue.trim()) onRename(saved.id, renameValue.trim());
                        setRenamingId(null);
                      }}
                    >
                      Save name
                    </button>
                  </div>
                ) : (
                  <>
                    <strong>{saved.name}</strong>
                    <span className="tiny muted">
                      {formatSavedDate(saved.savedAt)} · {saved.workspace.doc.expressions.length} expressions
                    </span>
                  </>
                )}
              </div>
              <div className="calc-saved-item__actions">
                <button type="button" className="btn btn-sm" onClick={() => onOpen(saved.id)}>
                  Open
                </button>
                <button type="button" className="btn btn-sm" onClick={() => onDuplicate(saved.id)}>
                  Duplicate
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setRenamingId(saved.id);
                    setRenameValue(saved.name);
                  }}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className="calc-textbtn calc-textbtn--danger"
                  onClick={() => {
                    if (window.confirm(`Delete "${saved.name}" from this browser?`)) onDelete(saved.id);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
}

export function ShareDialog({
  url,
  onClose,
}: {
  url: string | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <Modal
      title="Share this graph"
      note="The link carries the expressions, tables and window inside the address. No account or server is involved."
      onClose={onClose}
    >
      {url ? (
        <>
          <div className="calc-share-row">
            <input className="calc-input" readOnly value={url} aria-label="Share link" onFocus={(event) => event.target.select()} />
            <button
              type="button"
              className="btn btn-primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                  setFailed(false);
                } catch {
                  setCopied(false);
                  setFailed(true);
                }
              }}
            >
              {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>
          {failed ? (
            <p className="calc-hint">Copying was blocked by the browser. Select the address above and copy it manually.</p>
          ) : null}
          <p className="calc-hint">
            Anyone with this link can read the graph state. Do not include private information in expressions or tables.
          </p>
        </>
      ) : (
        <p className="calc-hint">
          This graph is too large for a share link. Save it in this browser or export the expressions instead.
        </p>
      )}
    </Modal>
  );
}
