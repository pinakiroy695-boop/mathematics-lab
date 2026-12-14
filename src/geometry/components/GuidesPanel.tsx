import { GUIDES, GuideLevel } from '../guides/guides';
import { Badge, Button } from '../../components/ui';

export function GuidesPanel({
  activeGuideId,
  onOpen,
}: {
  activeGuideId: string | null;
  onOpen: (id: string) => void;
}) {
  const levels: Array<{ id: GuideLevel; label: string; note: string }> = [
    { id: 'core', label: 'Class 7–8 constructions', note: 'Straightedge and compass constructions from the middle-school syllabus.' },
    { id: 'advanced', label: 'Advanced constructions', note: 'Triangle centres and circles. Useful extension work, not required for Class 7–8.' },
  ];

  return (
    <div className="geometry-guides">
      <div className="geometry-panel-head">
        <h2>Construction guides</h2>
      </div>
      <p className="small muted">
        Each guide gives an objective, the instruments to use and the classical steps. The board checks your
        construction against the definition — it never completes a step for you.
      </p>
      {levels.map((level) => (
        <section key={level.id} className="geometry-guide-group" aria-labelledby={`guides-${level.id}`}>
          <div className="geometry-guide-group__head">
            <h3 id={`guides-${level.id}`}>{level.label}</h3>
            <Badge tone={level.id === 'advanced' ? 'accent' : 'outline'}>{level.id === 'advanced' ? 'Advanced' : 'Core'}</Badge>
          </div>
          <p className="tiny muted">{level.note}</p>
          <ul className="geometry-guide-list">
            {GUIDES.filter((guide) => guide.level === level.id).map((guide) => (
              <li key={guide.id}>
                <div>
                  <strong>{guide.title}</strong>
                  <p className="tiny muted">{guide.objective}</p>
                </div>
                <Button
                  size="sm"
                  variant={activeGuideId === guide.id ? 'primary' : 'secondary'}
                  onClick={() => onOpen(guide.id)}
                >
                  {activeGuideId === guide.id ? 'Open' : 'Start'}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
