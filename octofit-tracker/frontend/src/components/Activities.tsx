import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { type: string; minutes: number; points: number };
type ActivityResponse = { activities: Activity[] };
type ActivitiesState =
  | { status: 'loading' }
  | { status: 'success'; activities: Activity[] }
  | { status: 'error' };

export default function Activities() {
  const [state, setState] = useState<ActivitiesState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    getJson<ActivityResponse>('/api/activities')
      .then(({ activities }) => {
        if (active) setState({ status: 'success', activities });
      })
      .catch(() => {
        if (active) setState({ status: 'error' });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points.">
      {state.status === 'loading' && <p role="status">Loading activities...</p>}
      {state.status === 'error' && <p role="alert">Unable to load activities.</p>}
      {state.status === 'success' && state.activities.length === 0 && (
        <p role="status">No activities yet.</p>
      )}
      {state.status === 'success' && state.activities.length > 0 && (
        <ul>
          {state.activities.map((activity, index) => (
            <li key={`${activity.type}-${index}`}>
              {activity.type}: {activity.minutes} minutes, {activity.points} points
            </li>
          ))}
        </ul>
      )}
    </CapabilityCard>
  );
}
