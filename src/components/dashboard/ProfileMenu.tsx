import { useEffect, useRef, useState } from 'react';
import { Link } from '../../app/router';
import { useProgress } from '../../progress/ProgressProvider';
import { useClass } from '../../classes/ClassProvider';
import { displayName } from '../../dashboard/derive';
import { Icon } from '../ui';

/** Profile dropdown available from the dashboard header. */
export function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data, overall } = useProgress();
  const { info } = useClass();
  const name = displayName(data);
  const initials =
    name
      .split(/\s+/)
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'S';

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="profile-menu" ref={ref}>
      <button
        type="button"
        className="profile-trigger"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="profile-avatar" aria-hidden="true">{initials}</span>
        <span className="profile-trigger-text">
          <strong>{name}</strong>
          <span>{info.label} · {info.board}</span>
        </span>
        <Icon name="chevron" size={13} />
      </button>

      {open ? (
        <div className="profile-popover" aria-label="Student profile">
          <div className="profile-summary">
            <span className="profile-avatar profile-avatar--lg" aria-hidden="true">{initials}</span>
            <span>
              <strong>{name}</strong>
              <span className="tiny muted">{info.label} · {info.board} Mathematics</span>
            </span>
          </div>
          <div className="profile-progress">
            <div className="row between tiny muted">
              <span>Topics completed</span>
              <span className="tabular">{overall.completedTopics} of {overall.totalTopics}</span>
            </div>
          </div>
          <div className="profile-links">
            <Link to="/settings" className="profile-link" onClick={close}>
              <Icon name="user" size={15} /> Student profile and preferences
            </Link>
            <Link to="/progress" className="profile-link" onClick={close}>
              <Icon name="trend" size={15} /> Progress and statistics
            </Link>
            <Link to="/help" className="profile-link" onClick={close}>
              <Icon name="help" size={15} /> Help and support
            </Link>
          </div>
          <p className="profile-note tiny muted">
            Progress is stored in this browser. There is no account or sign-in, so there is nothing to sign out of.
          </p>
        </div>
      ) : null}
    </div>
  );
}
