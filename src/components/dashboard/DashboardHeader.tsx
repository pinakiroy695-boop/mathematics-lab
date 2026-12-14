import { useState } from 'react';
import { useProgress } from '../../progress/ProgressProvider';
import { displayName, greeting, headerDate } from '../../dashboard/derive';
import { Icon } from '../ui';
import { ProfileMenu } from './ProfileMenu';

export function DashboardHeader() {
  const { data } = useProgress();
  const [now] = useState(() => new Date());

  return (
    <header className="dash-header">
      <div className="dash-header-text">
        <div className="eyebrow"><span className="rule" /> Dashboard</div>
        <h1>Overview</h1>
        <p className="dash-greeting">
          {greeting(now)}, {displayName(data)}. Continue building your mathematical understanding.
        </p>
      </div>
      <div className="dash-header-side">
        <span className="dash-date">
          <Icon name="calendar" size={14} />
          {headerDate(now)}
        </span>
        <ProfileMenu />
      </div>
    </header>
  );
}
