import { useMemo, useState } from 'react';
import { useClass } from '../classes/ClassProvider';
import { useProgress } from '../progress/ProgressProvider';
import { Link } from '../app/router';
import { Badge, EmptyState, TextField } from '../components/ui';

type Filter = 'all' | 'in-progress' | 'not-started' | 'complete';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All topics' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'not-started', label: 'Not started' },
  { id: 'complete', label: 'Complete' },
];

export function TopicsPage() {
  const { info, modules } = useClass();
  const { topics } = useProgress();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return modules
      .map((module) => ({
        module,
        topics: module.topics.filter((topic) => {
          const stat = topics.find((entry) => entry.topicId === `${module.id}:${topic.id}`);
          const status: Filter = stat?.completed
            ? 'complete'
            : stat?.attempted
              ? 'in-progress'
              : 'not-started';
          const matchesQuery =
            !needle ||
            topic.title.toLowerCase().includes(needle) ||
            topic.summary.toLowerCase().includes(needle) ||
            module.name.toLowerCase().includes(needle);
          return matchesQuery && (filter === 'all' || filter === status);
        }),
      }))
      .filter((group) => group.topics.length > 0);
  }, [modules, topics, query, filter]);

  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> {info.label} {info.board}</div>
        <h1>Topics</h1>
        <p>Every topic in this class, with what you have recorded so far. Open one to read, explore and practise it.</p>
      </header>

      <div className="topics-toolbar">
        <TextField
          label="Search topics"
          value={query}
          onChange={setQuery}
          placeholder="Search by topic, summary or module"
        />
        <div className="segmented" role="group" aria-label="Filter topics">
          {FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={filter === option.id ? 'active' : ''}
              aria-pressed={filter === option.id}
              onClick={() => setFilter(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {groups.length === 0 ? (
        <EmptyState title="No topics match those filters">
          Try a different search term or choose “All topics”.
        </EmptyState>
      ) : (
        <div className="topics-groups">
          {groups.map(({ module, topics: moduleTopics }) => (
            <section key={module.id} className="topics-group" aria-labelledby={`topics-${module.id}`}>
              <div className="topics-group__head">
                <div>
                  <span className="tiny muted">Module {module.index} · {module.subtitle}</span>
                  <h2 id={`topics-${module.id}`}>{module.name}</h2>
                </div>
                <Link to={`/module/${module.id}`} className="tiny">Open module</Link>
              </div>
              <ul className="topic-table">
                {moduleTopics.map((topic) => {
                  const stat = topics.find((entry) => entry.topicId === `${module.id}:${topic.id}`);
                  return (
                    <li key={topic.id} className="topic-table__row">
                      <Link to={`/module/${module.id}/${topic.id}`} className="topic-table__title">
                        {topic.title}
                        <span className="tiny muted">{topic.summary}</span>
                      </Link>
                      <span className="topic-table__meta">
                        {stat?.completed ? (
                          <Badge tone="success">Complete</Badge>
                        ) : stat?.studied ? (
                          <Badge tone="outline">Studied</Badge>
                        ) : (
                          <Badge tone="outline">Not started</Badge>
                        )}
                        <span className="tiny tabular">
                          {stat?.attempted ? `${stat.attempted} attempted · ${stat.accuracy}%` : `${topic.estimatedMinutes} min`}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
