import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Suggestion = { title: string; reason: string };
type SuggestionsResponse = { suggestions: Suggestion[] };
type SuggestionsState =
  | { status: 'loading' }
  | { status: 'success'; suggestions: Suggestion[] }
  | { status: 'error' };

const userEmail = 'mona@example.com';

export default function Workouts() {
  const [state, setState] = useState<SuggestionsState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    getJson<SuggestionsResponse>(`/api/workouts/suggestions/${encodeURIComponent(userEmail)}`)
      .then(({ suggestions }) => {
        if (active) setState({ status: 'success', suggestions });
      })
      .catch(() => {
        if (active) setState({ status: 'error' });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
    >
      {state.status === 'loading' && <p role="status">Loading workout suggestions...</p>}
      {state.status === 'error' && <p role="alert">Unable to load workout suggestions.</p>}
      {state.status === 'success' && state.suggestions.length === 0 && (
        <p role="status">No workout suggestions yet.</p>
      )}
      {state.status === 'success' && state.suggestions.length > 0 && (
        <ul>
          {state.suggestions.map((suggestion, index) => (
            <li key={`${suggestion.title}-${index}`}>
              {suggestion.title}: {suggestion.reason}
            </li>
          ))}
        </ul>
      )}
    </CapabilityCard>
  );
}
