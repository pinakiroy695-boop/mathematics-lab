import { CSSProperties, PointerEvent, useRef, useState, useEffect } from 'react';
import { Link, navigate } from '../app/router';
import { runThemeTransition } from '../app/themeTransition';
import { ALL_MODULES } from '../content/curriculum';
import LetterGlitch from '../components/backgrounds/LetterGlitch';
import { BrandMark } from '../components/brand/BrandMark';
import BounceCards from '../components/ui/BounceCards';
import GooeyNav, { type GooeyNavItem } from '../components/ui/GooeyNav';
import bulbArtwork from '../assets/bulb.png';
import chalkGeometry from '../assets/landing/chalk-geometry.jpg';
import chalkParabola from '../assets/landing/chalk-parabola.jpg';
import chalkSolids from '../assets/landing/chalk-solids.jpg';
import './landing.css';

const MODULE_TONES_DARK = [
  '#fafafa', '#d4d4d4', '#a3a3a3', '#e5e5e5', '#8a8a8a', '#c4c4c4',
  '#f5f5f5', '#bdbdbd', '#737373', '#d9d9d9', '#9e9e9e', '#cfcfcf',
];
const MODULE_TONES_LIGHT = [
  '#0a0a0a', '#404040', '#525252', '#171717', '#737373', '#262626',
  '#333333', '#5c5c5c', '#4d4d4d', '#1f1f1f', '#2e2e2e', '#616161',
];

const CLASS7_MODULES = ALL_MODULES.filter((m) => m.classId === '7');
const CLASS8_MODULES = ALL_MODULES.filter((m) => m.classId !== '7');

const countTopics = (modules: typeof ALL_MODULES) =>
  modules.reduce((sum, module) => sum + module.topics.length, 0);

const CLASS_GUIDES = [
  {
    id: '7',
    name: 'Class 7',
    headline: 'Where the language is built',
    body: 'This is the year arithmetic turns into structure: integers and rational numbers, ratio and percentages, the first equations, angles and triangles, perimeter, area, data and chance.',
    modules: CLASS7_MODULES,
  },
  {
    id: '8',
    name: 'Class 8',
    headline: 'Where it becomes a tool',
    body: 'This is the year you start using it: rational numbers in more depth, linear equations, quadrilaterals, algebraic identities, solids, and exponents together with the mathematics of money.',
    modules: CLASS8_MODULES,
  },
];

const MODULE_DECKS = [
  { classLabel: 'Class 7', modules: CLASS7_MODULES },
  { classLabel: 'Class 8', modules: CLASS8_MODULES },
];

/** Items without an href scroll to a section on this page instead of routing. */
type LandingNavItem = GooeyNavItem & { target?: string };

const NAV_ITEMS: LandingNavItem[] = [
  { label: 'Home', href: '#/' },
  { label: 'Overview', href: '#/overview' },
  { label: 'Tools', target: 'instruments' },
  { label: 'Modules', target: 'modules' },
  { label: 'Practice', href: '#/practice' },
];

const STATS = [
  { value: '82', label: 'topics in the two year groups' },
  { value: '19', label: 'experiments you can change' },
  { value: '26', label: 'tools in the Class 8 board' },
];

const METHOD = [
  {
    title: 'Understand',
    body: 'A short explanation, with the rule and the formula you need.',
  },
  {
    title: 'Explore',
    body: 'Nineteen experiments. Drag a vertex, split a bar or tilt a solid, and the numbers follow.',
  },
  {
    title: 'Construct',
    body: 'Build the figure yourself, first in the laboratory and later on the Class 8 board or calculator. Every point keeps its definition.',
  },
  {
    title: 'Practise',
    body: 'Questions that adjust to you, mock papers marked as soon as you submit, and a revision list built from what you got wrong.',
  },
];

const LAB_CATEGORIES = [
  'Number systems',
  'Commercial mathematics',
  'Algebra',
  'Geometry',
  'Mensuration',
  'Data handling',
  'Rational numbers',
  'Linear equations',
  'Algebraic expressions',
  'Quadrilaterals',
  'Exponents & comparing quantities',
];

/** Reveal once when the section first comes into view; no scroll listeners. */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, revealed };
}

function Arrow() {
  return (
    <svg className="lp-arrow" width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10h11M11 5l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LandingPage() {
  const heroRef = useRef<HTMLElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const spotFrame = useRef(0);
  const bench = useReveal<HTMLElement>();

  useEffect(() => () => cancelAnimationFrame(spotFrame.current), []);
  const [theme, setTheme] = useState(() => {
    if (typeof document !== 'undefined' && document.documentElement.dataset.theme) {
      return document.documentElement.dataset.theme;
    }
    return 'dark';
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const toggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    // The saved theme is applied after mount, so read the live mode rather
    // than close over state that may still be the pre-application value.
    const current = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    const next = current === 'light' ? 'dark' : 'light';
    runThemeTransition(event, () => {
      setTheme(next);
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
    });
  };

  const handlePointer = (event: PointerEvent<HTMLElement>) => {
    const hero = heroRef.current;
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    hero.style.setProperty('--pointer-x', x.toFixed(3));
    hero.style.setProperty('--pointer-y', y.toFixed(3));
  };

  const resetPointer = () => {
    const hero = heroRef.current;
    if (!hero) return;
    hero.style.setProperty('--pointer-x', '0');
    hero.style.setProperty('--pointer-y', '0');
  };

  const handleArtPointer = (event: PointerEvent<HTMLDivElement>) => {
    const art = artRef.current;
    if (!art) return;
    const rect = art.getBoundingClientRect();
    art.dataset.active = 'true';
    art.style.setProperty('--spot-dx', `${event.clientX - rect.left - rect.width / 2}px`);
    art.style.setProperty('--spot-dy', `${event.clientY - rect.top - rect.height / 2}px`);
  };

  const resetArtPointer = () => {
    if (artRef.current) artRef.current.dataset.active = 'false';
  };

  /** A soft light follows the cursor inside a card. One delegated handler for
   *  the whole page, one write per frame, and only on real pointers. */
  const handleSpotlight = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const card = (event.target as HTMLElement).closest<HTMLElement>('.lp-module, .lp-class-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = `${Math.round(event.clientX - rect.left)}px`;
    const y = `${Math.round(event.clientY - rect.top)}px`;
    cancelAnimationFrame(spotFrame.current);
    spotFrame.current = requestAnimationFrame(() => {
      card.style.setProperty('--mx', x);
      card.style.setProperty('--my', y);
    });
  };

  const scrollToSection = (id: string) => {
    const reduce =
      document.documentElement.dataset.reduceMotion === 'true' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  const scrollToBench = () => scrollToSection('instruments');

  const handleNavChange = (index: number) => {
    const target = NAV_ITEMS[index]?.target;
    if (target) scrollToSection(target);
  };

  const tones = theme === 'light' ? MODULE_TONES_LIGHT : MODULE_TONES_DARK;

  return (
    <div className="landing-page" onPointerMove={handleSpotlight}>
      <a
        className="lp-skip"
        href="#lp-main"
        onClick={(event) => {
          // The hash drives the router, so jump to the section without routing.
          event.preventDefault();
          const main = document.getElementById('lp-main');
          main?.scrollIntoView();
          main?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <Link to="/" className="lp-brand" ariaLabel="Mathematics Lab home">
            <BrandMark />
            <span>Mathematics Lab</span>
          </Link>
          <div className="lp-gooey">
            <GooeyNav
              items={NAV_ITEMS}
              onChange={handleNavChange}
              initialActiveIndex={0}
              theme={theme === 'light' ? 'light' : 'dark'}
              size="sm"
              frame
              particleCount={12}
              spread={48}
              animationTime={600}
              timeVariance={260}
              gooeyness={0.5}
              wobble={0.5}
              hoverEffect
            />
          </div>
          <div className="lp-nav-actions">
            <Link to="/overview" className="lp-nav-cta">
              Enter the lab
              <Arrow />
            </Link>
            <button
              type="button"
              className="lp-theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light' ? (
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 12.2A6.5 6.5 0 0 1 7.8 4a7 7 0 1 0 8.2 8.2z" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="10" cy="10" r="3.5" />
                  <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M15.7 4.3l-1.4 1.4M5.7 14.3l-1.4 1.4" />
                </svg>
              )}
            </button>
          </div>
        </div>
        <span className="lp-progress" aria-hidden="true" />
      </header>

      <main id="lp-main" tabIndex={-1}>
        <section
          className="lp-hero"
          ref={heroRef}
          onPointerMove={handlePointer}
          onPointerLeave={resetPointer}
        >
          <div className="lp-glitch" aria-hidden="true">
            <LetterGlitch
              key={theme}
              lightMode={theme === 'light'}
              baseColor={theme === 'light' ? '#737373' : '#a3a3a3'}
              glitchColors={theme === 'light' ? ['#171717', '#404040', '#525252'] : ['#e5e5e5', '#a3a3a3', '#d4d4d4']}
              fontSize={14}
              spacing={1.1}
              density={0.38}
              baseOpacity={theme === 'light' ? 0.08 : 0.18}
              glitchAmount={0.32}
              speed={0.55}
              flow={0.5}
              edgeFade={0.4}
              centerFade={0.45}
              cursorRadius={220}
              clickEffect="none"
              intro
              dpr={1.5}
            />
          </div>

          <div className="lp-aurora" aria-hidden="true">
            <span className="lp-orb lp-orb-a" />
            <span className="lp-orb lp-orb-b" />
            <span className="lp-orb lp-orb-c" />
          </div>

          <div className="lp-hero-grid">
            <div className="lp-hero-copy">
              <p className="lp-kicker">
                <span className="lp-kicker-mark" aria-hidden="true" />
                Class 7 and Class 8 mathematics, with room to try things
              </p>
              <h1 className="lp-title">
                <span className="lp-title-line"><span>Numbers</span></span>
                <span className="lp-title-line lp-title-accent"><span>come alive.</span></span>
              </h1>
              <p className="lp-lede">
                Twelve modules and nineteen experiments, across Class 7 and Class 8. Class 8 adds a
                geometry board, where every point keeps its definition, and a graphing calculator
                that works out each curve as you change it.
              </p>
              <p className="lp-lede-detail">
                Class 7 builds the language: numbers, ratio, first equations. Class 8 puts it to
                work. Practice adjusts to your answers, mock papers are marked as soon as you
                submit, and revision keeps the questions you missed.
              </p>
              <div className="lp-actions">
                <Link to="/overview" className="lp-cta">
                  Start learning
                  <Arrow />
                </Link>
                <button type="button" className="lp-ghost-cta" onClick={scrollToBench}>
                  See the instruments
                </button>
              </div>

              <dl className="lp-stats">
                {STATS.map((stat) => (
                  <div key={stat.value} className="lp-stat">
                    <dt>{stat.value}</dt>
                    <dd>{stat.label}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div
              className="lp-hero-art"
              ref={artRef}
              onPointerMove={handleArtPointer}
              onPointerLeave={resetArtPointer}
              aria-hidden="true"
            >
              <div className="lp-art-halo" />
              <div className="lp-art-spotlight" />
              <div className="lp-art-figure">
                <img
                  className="lp-art-image"
                  src={bulbArtwork}
                  alt=""
                  width="1024"
                  height="1536"
                  draggable={false}
                />
                <img
                  className="lp-art-image lp-art-age"
                  src={bulbArtwork}
                  alt=""
                  width="1024"
                  height="1536"
                  draggable={false}
                />
              </div>
              <div className="lp-art-note">
                <span>Every figure is calculated</span>
                <span>Live · in your browser</span>
              </div>
            </div>
          </div>

          <div className="lp-scroll-hint" aria-hidden="true">
            <span /> Scroll to look inside
          </div>
        </section>

        <section className="lp-classes">
          <div className="lp-chalk lp-chalk--classes" aria-hidden="true">
            <img src={chalkGeometry} alt="" width="1392" height="752" loading="lazy" decoding="async" />
          </div>
          <div className="lp-shell">
            <div className="lp-section-head lp-section-head-stack">
              <p className="lp-eyebrow">Two year groups</p>
              <h2 className="lp-classes-title">
                Class 7 starts the story.
                <br />
                Class 8 takes it further.
              </h2>
              <p className="lp-section-aside lp-classes-aside">
                The same laboratory, in two arcs: build the number system and first algebra in Class
                7, then carry it into identities, quadrilaterals, solids and compound interest in
                Class 8. Switch year groups at any time.
              </p>
            </div>

            <div className="lp-class-grid">
              {CLASS_GUIDES.map((guide, index) => (
                <article
                  key={guide.id}
                  className="lp-class-card"
                  style={{ '--i': index } as CSSProperties}
                >
                  <header className="lp-class-card-head">
                    <span className="lp-class-numeral" aria-hidden="true">
                      {guide.id}
                    </span>
                    <div>
                      <h3 className="lp-class-name">{guide.name}</h3>
                      <p className="lp-class-headline">{guide.headline}</p>
                    </div>
                  </header>
                  <p className="lp-class-body">{guide.body}</p>
                  <ul className="lp-class-modules">
                    {guide.modules.map((module) => (
                      <li key={module.id}>
                        <Link to={`/module/${module.id}`}>{module.name}</Link>
                      </li>
                    ))}
                  </ul>
                  <footer className="lp-class-foot">
                    <span>
                      {guide.modules.length} modules · {countTopics(guide.modules)} topics
                    </span>
                    <Link to="/overview" className="lp-class-link">
                      Open {guide.name}
                      <Arrow />
                    </Link>
                  </footer>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-method">
          <div className="lp-chalk lp-chalk--method" aria-hidden="true">
            <img src={chalkParabola} alt="" width="1392" height="752" loading="lazy" decoding="async" />
          </div>
          <div className="lp-shell">
            <div className="lp-section-head">
              <div>
                <p className="lp-eyebrow">How it teaches</p>
                <h2>Read a little, then try it.</h2>
              </div>
              <div className="lp-method-copy">
                <p className="lp-try-things-subtitle">
                  Each topic starts with the idea, becomes something you can move, then ends with
                  questions that show where you stand.
                </p>
                <p>
                  The laboratory stays open while you work, so you can go back and check a rule
                  with your own numbers.
                </p>
              </div>
            </div>
            <ol className="lp-method-list">
              {METHOD.map((step, index) => (
                <li key={step.title} className="lp-method-step">
                  <span className="lp-step-number">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          className={`lp-bench ${bench.revealed ? 'is-revealed' : ''}`.trim()}
          id="instruments"
          ref={bench.ref}
          aria-labelledby="bench-title"
        >
          <div className="lp-shell">
            <div className="lp-bench-head">
              <div>
                <p className="lp-eyebrow">Class 8 instruments</p>
                <h2 id="bench-title" className="lp-bench-title">
                  Two instruments you can rely on.
                </h2>
              </div>
              <p className="lp-bench-aside">
                The board and the calculator are working tools. Every point, line and curve is
                calculated from what you built, not drawn on afterwards. Both belong to Class 8.
              </p>
            </div>

            <div className="lp-bench-grid">
              <article className="lp-tool lp-tool--board" style={{ '--i': 0 } as CSSProperties}>
                <div className="lp-tool-core">
                  <header className="lp-tool-head">
                    <p className="lp-tool-kicker">Class 8 · Instrument 01</p>
                    <h3>Geometry Board</h3>
                    <p className="lp-tool-lede">
                      A construction board with the tools of a real geometry set, and a record of
                      why each object exists.
                    </p>
                  </header>

                  <figure className="lp-board">
                    <svg
                      className="lp-board-svg"
                      viewBox="0 0 420 312"
                      fill="none"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <g
                        className="lp-board-strokes"
                        stroke="currentColor"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M60 244H340" />
                        <path d="M60 244L200 70" />
                        <path d="M340 244L200 70" />
                        <path d="M200 70V240" strokeDasharray="4 7" opacity="0.5" />
                        <path d="M200 230H212V244" opacity="0.65" />
                        <path d="M104 244A44 44 0 0 0 86 210" opacity="0.8" />
                        <path d="M60 244A223 223 0 0 0 340 244" strokeDasharray="3 8" opacity="0.38" />
                      </g>
                      <g fill="currentColor">
                        <circle cx="60" cy="244" r="2.6" />
                        <circle cx="340" cy="244" r="2.6" />
                        <circle cx="200" cy="70" r="2.6" />
                        <circle cx="200" cy="244" r="2.2" opacity="0.7" />
                      </g>
                      <g className="lp-board-names" fill="currentColor">
                        <text x="40" y="268">A</text>
                        <text x="346" y="268">B</text>
                        <text x="184" y="56">C</text>
                        <text x="206" y="270" className="lp-board-small">D</text>
                        <text x="112" y="212" className="lp-board-measure">51.2°</text>
                      </g>
                    </svg>
                    <figcaption>∠CAB = 51.2° · CD ⊥ AB · compass arc c₁ from C</figcaption>
                  </figure>

                  <ul className="lp-tool-points">
                    <li>
                      <strong>26 tools</strong>: compass, straightedge, perpendiculars, angle
                      bisectors, regular polygons and locus.
                    </li>
                    <li>
                      <strong>Live dependencies</strong>: drag A and every segment, angle and arc
                      built on it follows.
                    </li>
                    <li>
                      <strong>Exam notation</strong>: points A, B, C; segment AB; angle ∠ACB; arcs
                      and lines numbered, ready to quote in a proof.
                    </li>
                    <li>
                      <strong>12 construction guides</strong>: the classical steps, checked against
                      your figure without doing it for you.
                    </li>
                  </ul>

                  <footer className="lp-tool-foot">
                    <span>SVG &amp; JSON export · share links · saved locally</span>
                    <Link to="/geometry-board" className="lp-tool-link">
                      Open the board
                      <Arrow />
                    </Link>
                  </footer>
                </div>
              </article>

              <article className="lp-tool lp-tool--calc" style={{ '--i': 1 } as CSSProperties}>
                <div className="lp-tool-core">
                  <p className="lp-tool-kicker">Class 8 · Instrument 02</p>
                  <h3>Graphing Calculator</h3>
                  <p className="lp-tool-lede">
                    Functions, equations, inequalities, parametric and polar curves, plotted
                    together and worked out as you type.
                  </p>
                  <ul className="lp-tool-points">
                    <li>Sliders, tables and numerical analysis sit beside the graph.</li>
                    <li>Its own tokeniser and parser, so nothing is passed to eval.</li>
                    <li>Share links encode the whole graph in the address.</li>
                  </ul>
                  <footer className="lp-tool-foot">
                    <span>Adaptive sampling · discontinuity breaks</span>
                    <Link to="/graphing-calculator" className="lp-tool-link">
                      Open the calculator
                      <Arrow />
                    </Link>
                  </footer>
                </div>
              </article>

              <article className="lp-tool lp-tool--assess" style={{ '--i': 2 } as CSSProperties}>
                <div className="lp-tool-core">
                  <p className="lp-tool-kicker">Assessment · both classes</p>
                  <h3>Practice that remembers what you missed.</h3>
                  <p className="lp-tool-lede">
                    Eight practice modes, three-section mock papers, and a revision centre that
                    keeps errors, bookmarks and formulas in one place.
                  </p>
                  <dl className="lp-tool-figures">
                    <div>
                      <dt>8</dt>
                      <dd>practice modes</dd>
                    </div>
                    <div>
                      <dt>3</dt>
                      <dd>exam sections</dd>
                    </div>
                    <div>
                      <dt>82</dt>
                      <dd>topics tracked</dd>
                    </div>
                  </dl>
                  <footer className="lp-tool-foot lp-tool-foot--links">
                    <Link to="/practice" className="lp-tool-link">Practice</Link>
                    <Link to="/exam" className="lp-tool-link">Mock papers</Link>
                    <Link to="/revision" className="lp-tool-link">Revision</Link>
                  </footer>
                </div>
              </article>

              <article className="lp-tool lp-tool--lab" style={{ '--i': 3 } as CSSProperties}>
                <div className="lp-tool-core lp-tool-core--lab">
                  <div className="lp-lab-copy">
                    <p className="lp-tool-kicker">The laboratory · 11 categories</p>
                    <h3>19 experiments, from number lines to compound interest.</h3>
                    <p className="lp-tool-lede">
                      Change one quantity, and the figure, the table and the answer move with it.
                    </p>
                    <Link to="/lab" className="lp-tool-link">
                      Open the laboratory
                      <Arrow />
                    </Link>
                  </div>
                  <ul className="lp-lab-chips">
                    {LAB_CATEGORIES.map((category) => (
                      <li key={category}>{category}</li>
                    ))}
                  </ul>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="lp-modules" id="modules">
          <div className="lp-shell">
            <div className="lp-section-head lp-section-head-row">
              <div>
                <p className="lp-eyebrow">The curriculum</p>
                <h2>Twelve modules, in order.</h2>
              </div>
              <p className="lp-section-aside">
                Every module has its laboratory, worked examples, practice that adapts to your
                answers, and a paper in the exam style. Class 7 and Class 8 sit side by side.
              </p>
            </div>

            <div className="lp-module-decks">
              {MODULE_DECKS.map((deck) => (
                <section
                  key={deck.classLabel}
                  className="lp-deck"
                  aria-label={`${deck.classLabel} module cards`}
                >
                  <div className="lp-deck-head">
                    <h3 className="lp-deck-title">{deck.classLabel}</h3>
                    <span className="lp-deck-meta">
                      {deck.modules.length} modules · {countTopics(deck.modules)} topics
                    </span>
                  </div>
                  <div className="lp-fan-frame">
                    <BounceCards
                      contents={deck.modules.map((module) => (
                        <div className="lp-deck-face">
                          <span className="lp-deck-number">Module {module.index}</span>
                          <span className="lp-deck-name">{module.name}</span>
                          <span className="lp-deck-sub">{module.subtitle}</span>
                          <span className="lp-deck-topics">
                            {module.topics.length} topics
                            {module.topics.some((t) => t.optional) ? ' · optional' : ''}
                          </span>
                        </div>
                      ))}
                      labels={deck.modules.map(
                        (module) => `Module ${module.index}, ${module.name}, ${module.topics.length} topics`,
                      )}
                      containerWidth={520}
                      containerHeight={320}
                      cardSize={190}
                      spread={64}
                      rotation={10}
                      arc={28}
                      pushDistance={110}
                      hoverScale={1.06}
                      bounciness={0.55}
                      animationDelay={0.2}
                      animationStagger={0.07}
                      borderWidth={5}
                      borderColor={theme === 'light' ? '#e5e5e5' : 'rgba(250, 250, 250, 0.18)'}
                      radius={16}
                      shadow
                      onCardClick={(index) => navigate(`/module/${deck.modules[index].id}`)}
                    />
                  </div>
                  <p className="lp-showcase-caption">Hover to fan · click a card to open</p>
                </section>
              ))}
            </div>

            {[CLASS7_MODULES, CLASS8_MODULES].map((group, groupIndex) => (
              <div key={groupIndex} className="lp-class-group">
                <div className="lp-class-group-head">
                  <h3 className="lp-class-group-title">
                    <span className="lp-class-chip">Class {groupIndex === 0 ? '7' : '8'}</span>
                    {groupIndex === 0
                      ? 'Numbers, algebra and shape'
                      : 'Algebra, geometry and money'}
                  </h3>
                  <span className="lp-class-group-meta">
                    {group.length} modules · {countTopics(group)} topics
                  </span>
                </div>

                <div className="lp-module-grid">
                  {group.map((module, index) => (
                    <Link
                      key={module.id}
                      to={`/module/${module.id}`}
                      className="lp-module"
                      style={
                        {
                          '--tone': tones[(groupIndex * 6 + index) % tones.length],
                          '--i': index,
                        } as CSSProperties
                      }
                    >
                      <span className="lp-module-meta">
                        <span>Module {module.index}</span>
                        <span>
                          {module.topics.length} topics
                          {module.topics.some((t) => t.optional) ? ' *' : ''}
                        </span>
                      </span>
                      <h3>{module.name}</h3>
                      <p>{module.subtitle}</p>
                      <span className="lp-module-link">
                        Open module
                        <Arrow />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <p className="lp-module-footnote">
              * includes optional topics some schools extend beyond the core syllabus.
            </p>
          </div>
        </section>

        <section className="lp-close">
          <div className="lp-shell">
            <div className="lp-close-card">
              <div className="lp-close-glow" aria-hidden="true" />
              <div className="lp-chalk lp-chalk--close" aria-hidden="true">
                <img src={chalkSolids} alt="" width="1392" height="752" loading="lazy" decoding="async" />
              </div>
              <div>
                <p className="lp-eyebrow">Ready when you are</p>
                <h2>
                  Start with one topic.
                  <br />
                  See where it leads.
                </h2>
                <p className="lp-close-note">
                  Start in Class 7 or Class 8. Your progress, bookmarks, saved graphs and
                  constructions stay on this device, in the year group you made them.
                </p>
              </div>
              <div className="lp-close-actions">
                <Link to="/overview" className="lp-cta">
                  Start learning
                  <Arrow />
                </Link>
                <Link to="/geometry-board" className="lp-ghost-cta">
                  Open the geometry board
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-shell lp-footer-inner">
          <Link to="/" className="lp-brand">
            <BrandMark size={30} />
            <span>Mathematics Lab</span>
          </Link>
          <p>Class 7 &amp; 8 mathematics · ICSE · built for curious minds</p>
          <nav aria-label="Footer navigation">
            <Link to="/overview">Overview</Link>
            <Link to="/geometry-board">Geometry board</Link>
            <Link to="/graphing-calculator">Graphing calculator</Link>
            <Link to="/progress">Progress</Link>
            <Link to="/help">Help</Link>
            <Link to="/faq">FAQ</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/settings">Settings</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
