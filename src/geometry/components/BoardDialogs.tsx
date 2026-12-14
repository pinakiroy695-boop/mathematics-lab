import { useEffect, useState } from 'react';
import { BoardFolder, SavedBoard } from '../state/storage';
import { Badge, Button, Modal, TextField } from '../../components/ui';

export function SaveBoardDialog({
  open,
  currentName,
  folders,
  onSave,
  onClose,
}: {
  open: boolean;
  currentName: string;
  folders: BoardFolder[];
  onSave: (name: string, folderId: string | null) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(currentName);
  const [folder, setFolder] = useState('');

  useEffect(() => {
    if (open) {
      setName(currentName);
      setFolder('');
    }
  }, [open, currentName]);

  return (
    <Modal
      open={open}
      title="Save construction"
      onClose={onClose}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => onSave(name.trim() || currentName, folder || null)}>Save</Button>
        </>
      }
    >
      <TextField label="Construction name" value={name} onChange={setName} placeholder="e.g. Perpendicular bisector practice" />
      <div className="field">
        <label htmlFor="save-folder">Folder</label>
        <select id="save-folder" className="select" value={folder} onChange={(event) => setFolder(event.target.value)}>
          <option value="">No folder</option>
          {folders.map((entry) => (
            <option key={entry.id} value={entry.id}>{entry.name}</option>
          ))}
        </select>
      </div>
      <p className="small muted">
        The complete construction is saved — objects, dependencies, constraints, labels, measurements, visibility and
        canvas settings — so reopening it restores an editable board, not a picture.
      </p>
    </Modal>
  );
}

export function OpenBoardDialog({
  open,
  boards,
  folders,
  activeId,
  onOpen,
  onDelete,
  onDuplicate,
  onRename,
  onCreateFolder,
  onClose,
}: {
  open: boolean;
  boards: SavedBoard[];
  folders: BoardFolder[];
  activeId: string | null;
  onOpen: (board: SavedBoard) => void;
  onDelete: (board: SavedBoard) => void;
  onDuplicate: (board: SavedBoard) => void;
  onRename: (board: SavedBoard, name: string) => void;
  onCreateFolder: (name: string) => void;
  onClose: () => void;
}) {
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [folderName, setFolderName] = useState('');
  const [confirming, setConfirming] = useState<string | null>(null);

  return (
    <Modal open={open} title="Saved constructions" onClose={onClose} actions={<Button variant="ghost" onClick={onClose}>Close</Button>}>
      {boards.length === 0 ? (
        <p className="small muted">No saved constructions yet. Use Save to keep one in this browser.</p>
      ) : (
        <ul className="geometry-saved-list">
          {boards.map((board) => (
            <li key={board.id}>
              <div className="geometry-saved-row">
                <div>
                  {renaming === board.id ? (
                    <input
                      className="input"
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onBlur={() => {
                        onRename(board, draft);
                        setRenaming(null);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          onRename(board, draft);
                          setRenaming(null);
                        }
                      }}
                      autoFocus
                    />
                  ) : (
                    <strong>{board.name}</strong>
                  )}
                  <p className="tiny muted">
                    {board.doc.objects.length} objects · {new Date(board.savedAt).toLocaleString()}
                    {board.folderId ? ` · ${folders.find((folder) => folder.id === board.folderId)?.name ?? 'Folder'}` : ''}
                  </p>
                </div>
                <div className="row" style={{ gap: 4, flexWrap: 'wrap' }}>
                  {board.id === activeId ? <Badge tone="success">Open</Badge> : null}
                  <Button size="sm" onClick={() => onOpen(board)}>Open</Button>
                  <Button size="sm" variant="ghost" onClick={() => onDuplicate(board)}>Duplicate</Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setRenaming(board.id);
                      setDraft(board.name);
                    }}
                  >
                    Rename
                  </Button>
                  {confirming === board.id ? (
                    <>
                      <Button size="sm" variant="danger" onClick={() => { onDelete(board); setConfirming(null); }}>
                        Confirm delete
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setConfirming(null)}>Keep</Button>
                    </>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setConfirming(board.id)}>Delete</Button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="geometry-folder-create">
        <TextField label="New folder" value={folderName} onChange={setFolderName} placeholder="e.g. Constructions" />
        <Button
          size="sm"
          disabled={!folderName.trim()}
          onClick={() => {
            onCreateFolder(folderName.trim());
            setFolderName('');
          }}
        >
          Create folder
        </Button>
      </div>
      <p className="tiny muted">
        Deleting a saved construction asks for confirmation first. Saved constructions stay in this browser only.
      </p>
    </Modal>
  );
}

export function ExportDialog({
  open,
  name,
  shareUrl,
  onPng,
  onSvg,
  onCsv,
  onJson,
  onPrint,
  onShare,
  onClose,
  message,
}: {
  open: boolean;
  name: string;
  shareUrl: string | null;
  onPng: () => void;
  onSvg: () => void;
  onCsv: () => void;
  onJson: () => void;
  onPrint: () => void;
  onShare: () => void;
  onClose: () => void;
  message?: string;
}) {
  return (
    <Modal open={open} title="Export and share" onClose={onClose} actions={<Button variant="ghost" onClick={onClose}>Close</Button>}>
      <p className="small muted">
        PNG and SVG are drawn from the same construction as the canvas. SVG stays vector, so it can be enlarged or
        printed without losing precision.
      </p>
      <div className="geometry-export-grid">
        <Button onClick={onPng}>Canvas PNG</Button>
        <Button onClick={onSvg}>Vector SVG</Button>
        <Button onClick={onCsv}>Measurements CSV</Button>
        <Button onClick={onJson}>Construction JSON</Button>
        <Button onClick={onPrint}>Print</Button>
        <Button onClick={onShare} disabled={!shareUrl}>Copy share link</Button>
      </div>
      {shareUrl ? (
        <p className="tiny muted" style={{ wordBreak: 'break-all' }}>
          Share link: {shareUrl.slice(0, 120)}{shareUrl.length > 120 ? '…' : ''}
        </p>
      ) : (
        <p className="tiny muted">A share link is unavailable: this construction is too large to encode in a URL.</p>
      )}
      <p className="tiny muted">
        The export is named from the board title: {name}. Measurements are exported with an exact/approximate column so
        a rounded decimal is never presented as exact.
      </p>
      {message ? <p className="small" role="status">{message}</p> : null}
    </Modal>
  );
}

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const rows = [
    ['V', 'Select tool'],
    ['P', 'Point tool'],
    ['S', 'Segment tool'],
    ['C', 'Circle tool'],
    ['L', 'Perpendicular tool'],
    ['A', 'Angle tool'],
    ['M', 'Midpoint tool'],
    ['Enter', 'Close the polygon in progress'],
    ['Esc', 'Cancel the current construction or clear the selection'],
    ['Delete / Backspace', 'Delete the selection'],
    ['Ctrl/⌘ Z', 'Undo'],
    ['Ctrl/⌘ Y or Shift Ctrl Z', 'Redo'],
    ['Ctrl/⌘ C / V', 'Copy and paste the selection'],
    ['Ctrl/⌘ D', 'Duplicate the selection'],
    ['Shift + click', 'Add to the selection'],
    ['Scroll', 'Zoom about the pointer'],
    ['Drag with Pan or middle button', 'Pan the plane'],
  ];
  return (
    <Modal open={open} title="Keyboard and pointer" onClose={onClose} actions={<Button variant="ghost" onClick={onClose}>Close</Button>}>
      <dl className="geometry-shortcuts">
        {rows.map(([key, action]) => (
          <div key={key}>
            <dt><kbd>{key}</kbd></dt>
            <dd>{action}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <p className="small">{message}</p>
    </Modal>
  );
}
