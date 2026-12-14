import { useMemo, useRef, useState } from 'react';
import { Link } from '../app/router';
import { EmptyState, Icon } from '../components/ui';
import { FAQ_CATEGORIES, countFaqEntries, searchFaq } from '../content/faq';

export function FaqPage() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => searchFaq(FAQ_CATEGORIES, query), [query]);
  const resultCount = useMemo(() => countFaqEntries(filtered), [filtered]);
  const searching = query.trim().length > 0;

  const isOpen = (id: string) => (searching ? true : open.includes(id));

  const toggle = (id: string) => {
    setOpen((previous) =>
      previous.includes(id) ? previous.filter((entry) => entry !== id) : [...previous, id],
    );
  };

  const allIds = useMemo(
    () => filtered.flatMap((category) => category.entries.map((entry) => entry.id)),
    [filtered],
  );
  const allOpen = allIds.length > 0 && allIds.every((id) => open.includes(id));

  const expandAll = () => setOpen(allIds);
  const collapseAll = () => setOpen([]);

  const clearSearch = () => {
    setQuery('');
    searchRef.current?.focus();
  };

  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> Reference</div>
        <h1>Frequently asked questions</h1>
        <p>Answers about the workspace, the modules and how practice works.</p>
      </header>

      <div className="faq-toolbar">
        <div className="faq-search">
          <label className="sr-only" htmlFor="faq-search-input">Search the frequently asked questions</label>
          <Icon name="search" size={16} />
          <input
            id="faq-search-input"
            ref={searchRef}
            type="search"
            className="faq-search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search questions and answers"
            autoComplete="off"
            aria-describedby="faq-search-status"
          />
          {query ? (
            <button type="button" className="faq-search-clear" onClick={clearSearch} aria-label="Clear search">
              <Icon name="close" size={13} />
            </button>
          ) : null}
        </div>
        <div className="faq-toolbar-actions">
          <span id="faq-search-status" className="tiny muted" aria-live="polite">
            {searching
              ? `${resultCount} of ${countFaqEntries(FAQ_CATEGORIES)} questions match`
              : `${countFaqEntries(FAQ_CATEGORIES)} questions in ${FAQ_CATEGORIES.length} categories`}
          </span>
          {searching ? null : (
            <div className="row" style={{ gap: 6 }}>
              <button type="button" className="btn btn-sm" onClick={expandAll} disabled={allOpen}>
                Expand all
              </button>
              <button type="button" className="btn btn-sm" onClick={collapseAll} disabled={open.length === 0}>
                Collapse all
              </button>
            </div>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No questions match your search"
          mark="?"
          action={<button type="button" className="btn" onClick={clearSearch}>Clear search</button>}
        >
          Try a shorter phrase, or browse the categories by clearing the search field.
        </EmptyState>
      ) : (
        <div className="faq-sections">
          {filtered.map((category) => (
            <section key={category.id} className="faq-section" aria-labelledby={`faq-${category.id}`}>
              <div className="faq-section-head">
                <h2 id={`faq-${category.id}`}>{category.title}</h2>
                <p className="tiny muted">{category.note}</p>
              </div>
              <div className="faq-list">
                {category.entries.map((entry) => {
                  const expanded = isOpen(entry.id);
                  const buttonId = `faq-q-${entry.id}`;
                  const panelId = `faq-a-${entry.id}`;
                  return (
                    <div key={entry.id} className={`faq-item ${expanded ? 'open' : ''}`.trim()}>
                      <h3 className="faq-question">
                        <button
                          id={buttonId}
                          type="button"
                          className="faq-question-button"
                          aria-expanded={expanded}
                          aria-controls={panelId}
                          onClick={() => toggle(entry.id)}
                        >
                          <span>{entry.question}</span>
                          <span className="faq-chevron" aria-hidden="true">
                            <Icon name="chevron" size={14} />
                          </span>
                        </button>
                      </h3>
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        className="faq-answer"
                        aria-hidden={expanded ? undefined : true}
                      >
                        <div className="faq-answer-inner">
                          {entry.answer.map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                          ))}
                          {entry.points?.length ? (
                            <ul>
                              {entry.points.map((point) => (
                                <li key={point}>{point}</li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="faq-footnote">
        <p>
          Still stuck? The <Link to="/help">Help and Support</Link> page explains how progress is calculated and where
          your data lives. The <Link to="/terms">Terms and Conditions</Link> page explains acceptable use.
        </p>
      </div>
    </>
  );
}
