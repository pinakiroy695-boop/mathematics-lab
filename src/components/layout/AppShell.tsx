import { ReactNode, useEffect, useState } from 'react';
import { Link, Route } from '../../app/router';
import { runThemeTransition } from '../../app/themeTransition';
import { useClass } from '../../classes/ClassProvider';
import { Icon } from '../ui';
import GooeyNav from '../ui/GooeyNav';
import { useProgress } from '../../progress/ProgressProvider';
import LetterGlitch from '../backgrounds/LetterGlitch';
import { useResolvedTheme } from '../../app/useResolvedTheme';
import { BrandMark } from '../brand/BrandMark';

const COLLAPSE_KEY = 'mathematics-lab:sidebar-collapsed';

function isActive(route: Route, name: Route['name'], moduleId?: string): boolean {
  if (name === 'lab' && route.name === 'experiment') return true;
  if (route.name === name) {
    if (moduleId && 'moduleId' in route) return route.moduleId === moduleId;
    return true;
  }
  if (name === 'module' && route.name === 'lesson' && moduleId) return route.moduleId === moduleId;
  return false;
}

function useThemeControl() {
  const { preferences, updatePreferences } = useProgress();
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const dark = preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark);

  const toggle = (event?: React.MouseEvent) => {
    const next = dark ? 'light' : 'dark';
    runThemeTransition(event, () => updatePreferences({ theme: next }));
  };

  return { dark, toggle };
}

function NavLink({
  to,
  icon,
  label,
  active,
  onNavigate,
  className = '',
  badge,
}: {
  to: string;
  icon: string;
  label: string;
  active: boolean;
  onNavigate: () => void;
  className?: string;
  badge?: ReactNode;
}) {
  return (
    <Link
      to={to}
      className={`nav-link ${active ? 'active' : ''} ${className}`.trim()}
      onClick={onNavigate}
      ariaCurrent={active ? 'page' : undefined}
      ariaLabel={label}
    >
      <span className="nav-icon" aria-hidden="true"><Icon name={icon} size={16} /></span>
      <span className="nav-label">{label}</span>
      {badge ? <span className="nav-badge">{badge}</span> : null}
    </Link>
  );
}

function SidebarContent({
  route,
  onNavigate,
  collapsed,
  onToggleCollapse,
}: {
  route: Route;
  onNavigate: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const { overall } = useProgress();
  const { dark, toggle } = useThemeControl();
  const { classId, switchClass, info, modules } = useClass();

  return (
    <>
      <div className="sidebar-top">
        <Link to="/" className="sidebar-brand" onClick={onNavigate} ariaLabel="Mathematics Lab home">
          <BrandMark />
          <span className="brand-text">
            <strong>Mathematics Lab</strong>
            <span>{info.label} · {info.board}</span>
          </span>
        </Link>
        <button
          type="button"
          className="sidebar-collapse icon-btn"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-pressed={collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggleCollapse}
        >
          <Icon name={collapsed ? 'expand' : 'collapse'} size={16} />
        </button>
      </div>

      <div className="class-switch" role="group" aria-label="Choose class">
        <span className="class-switch-label">Class</span>
        <GooeyNav
          items={[{ label: '7' }, { label: '8' }]}
          activeIndex={classId === '7' ? 0 : 1}
          onChange={(index) => {
            onNavigate();
            switchClass(index === 0 ? '7' : '8');
          }}
          theme={dark ? 'dark' : 'light'}
          size="sm"
          particleCount={10}
          spread={26}
          animationTime={420}
          timeVariance={160}
          gooeyness={0.55}
          wobble={0.45}
        />
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        <div className="nav-group">
          <div className="nav-group-label">Learning</div>
          <NavLink
            to="/overview"
            icon="dashboard"
            label="Dashboard"
            active={isActive(route, 'overview')}
            onNavigate={onNavigate}
          />
          <NavLink
            to="/classes"
            icon="users"
            label="My Classes"
            active={isActive(route, 'classes')}
            onNavigate={onNavigate}
          />
          <NavLink
            to="/topics"
            icon="book"
            label="Topics"
            active={isActive(route, 'topics')}
            onNavigate={onNavigate}
          />
          <NavLink
            to="/practice"
            icon="flask"
            label="Practice"
            active={isActive(route, 'practice')}
            onNavigate={onNavigate}
          />
          <NavLink
            to="/lab"
            icon="target"
            label="Interactive Lab"
            active={isActive(route, 'lab')}
            onNavigate={onNavigate}
          />
          <NavLink
            to="/revision"
            icon="history"
            label="Revision Centre"
            active={isActive(route, 'revision')}
            onNavigate={onNavigate}
          />
        </div>

        {classId === '8' ? (
          <div className="nav-group">
            <div className="nav-group-label">
              Instruments <span className="nav-group-tag">Class 8</span>
            </div>
            <NavLink
              to="/graphing-calculator"
              icon="trend"
              label="Graphing Calculator"
              active={isActive(route, 'graphingCalculator')}
              onNavigate={onNavigate}
            />
            <NavLink
              to="/geometry-board"
              icon="target"
              label="Geometry Board"
              active={isActive(route, 'geometryBoard')}
              onNavigate={onNavigate}
            />
          </div>
        ) : null}

        <details
          className="nav-group nav-details"
          open={
            modules.some((module) => isActive(route, 'module', module.id)) ||
            isActive(route, 'reference') ||
            isActive(route, 'olympiad')
          }
        >
          <summary className="nav-group-label">Mathematics Lab</summary>
          {modules.map((module) => (
            <NavLink
              key={module.id}
              to={`/module/${module.id}`}
              icon="book"
              label={module.name}
              active={isActive(route, 'module', module.id)}
              onNavigate={onNavigate}
              className="nav-link--module"
              badge={module.index}
            />
          ))}
          <NavLink
            to="/reference"
            icon="book"
            label="Formula library"
            active={isActive(route, 'reference')}
            onNavigate={onNavigate}
          />
          {classId === '7' ? (
            <NavLink
              to="/olympiad"
              icon="target"
              label="Olympiad foundation"
              active={isActive(route, 'olympiad')}
              onNavigate={onNavigate}
            />
          ) : null}
        </details>

        <div className="nav-group">
          <div className="nav-group-label">Assessment</div>
          <NavLink
            to="/exam"
            icon="clipboard"
            label="Mock Tests"
            active={isActive(route, 'exam')}
            onNavigate={onNavigate}
          />
          <NavLink
            to="/history"
            icon="history"
            label="Test History"
            active={isActive(route, 'history')}
            onNavigate={onNavigate}
          />
          <NavLink
            to="/progress"
            icon="trend"
            label="Performance"
            active={isActive(route, 'progress')}
            onNavigate={onNavigate}
          />
        </div>

      </nav>

      <div className="sidebar-footer">
        <nav className="sidebar-bottom sidebar-bottom--info" aria-label="Information navigation">
          <NavLink
            to="/faq"
            icon="help"
            label="FAQ"
            active={isActive(route, 'faq')}
            onNavigate={onNavigate}
          />
          <NavLink
            to="/terms"
            icon="book"
            label="Terms and Conditions"
            active={isActive(route, 'terms')}
            onNavigate={onNavigate}
          />
        </nav>
        <nav className="sidebar-bottom" aria-label="Account navigation">
          <NavLink
            to="/settings"
            icon="settings"
            label="Settings"
            active={isActive(route, 'settings')}
            onNavigate={onNavigate}
          />
          <NavLink
            to="/help"
            icon="help"
            label="Help and Support"
            active={isActive(route, 'help')}
            onNavigate={onNavigate}
          />
          <NavLink
            to="/settings"
            icon="user"
            label="Student Profile"
            active={false}
            onNavigate={onNavigate}
          />
        </nav>
        <button
          type="button"
          className="nav-link sidebar-theme"
          onClick={toggle}
          aria-pressed={dark}
          aria-label={dark ? 'Light mode' : 'Dark mode'}
          title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <span className="nav-icon" aria-hidden="true"><Icon name={dark ? 'sun' : 'moon'} size={15} /></span>
          <span className="nav-label">{dark ? 'Light mode' : 'Dark mode'}</span>
        </button>
        <div className="sidebar-progress">
          <div className="row between tiny">
            <span>{overall.completion}% of topics complete</span>
            <span className="tabular">{overall.attempted} attempted</span>
          </div>
          <div className="sidebar-progress__track" aria-hidden="true">
            <span style={{ width: `${overall.completion}%` }} />
          </div>
        </div>
      </div>
    </>
  );
}

export function AppShell({ route, children }: { route: Route; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const { saveError, dismissSaveError, preferences } = useProgress();
  const { dark, toggle: toggleTheme } = useThemeControl();
  const theme = useResolvedTheme();
  const reduceMotion = preferences.reduceMotion;

  useEffect(() => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      /* storage unavailable; the state still applies for this session */
    }
  }, [collapsed]);

  useEffect(() => {
    setOpen(false);
  }, [route]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <div className={`app-shell ${collapsed ? 'app-shell--collapsed' : ''}`.trim()}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          // The hash drives the router, so jump to the content without routing.
          event.preventDefault();
          const main = document.getElementById('main-content');
          main?.scrollIntoView();
          main?.focus();
        }}
      >
        Skip to main content
      </a>
      <div className="app-glitch" aria-hidden="true">
        <LetterGlitch
          lightMode={theme === 'light'}
          baseColor={theme === 'dark' ? '#a3a3a3' : '#b0b0b0'}
          glitchColors={
            theme === 'dark'
              ? ['#fafafa', '#d4d4d4', '#a3a3a3']
              : ['#a8a8a8', '#b8b8b8', '#c8c8c8']
          }
          fontSize={15}
          spacing={0.9}
          density={0.62}
          baseOpacity={0.14}
          glitchAmount={0.42}
          speed={reduceMotion ? 0 : 0.9}
          flow={0.6}
          edgeFade={0}
          centerFade={0.25}
          cursorRadius={190}
          interactive
          clickEffect="tear"
          intro={!reduceMotion}
          dpr={1.5}
        />
      </div>
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Sidebar">
        <SidebarContent
          route={route}
          onNavigate={() => setOpen(false)}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((value) => !value)}
        />
      </aside>
      {open ? (
        <button type="button" className="sidebar-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />
      ) : null}

      <div className="main-column">
        <div className="mobile-bar">
          <div className="row" style={{ gap: 10 }}>
            <BrandMark size={28} />
            <strong style={{ fontFamily: 'var(--serif)', fontWeight: 500 }}>Mathematics Lab</strong>
          </div>
          <div className="row" style={{ gap: 2 }}>
            <button
              type="button"
              className="icon-btn"
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={dark}
              onClick={toggleTheme}
            >
              <Icon name={dark ? 'sun' : 'moon'} size={17} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-expanded={open}
              aria-label={open ? 'Close navigation' : 'Open navigation'}
              onClick={() => setOpen((v) => !v)}
            >
              <Icon name={open ? 'close' : 'menu'} size={18} />
            </button>
          </div>
        </div>
        {saveError ? (
          <div style={{ padding: '10px 20px', background: 'var(--danger-wash)', borderBottom: '1px solid var(--line-strong)' }} role="alert">
            <div className="row between">
              <span className="small">{saveError}</span>
              <button type="button" className="icon-btn" onClick={dismissSaveError} aria-label="Dismiss">
                <Icon name="close" size={14} />
              </button>
            </div>
          </div>
        ) : null}
        <main className="content" id="main-content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
