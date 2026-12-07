import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };
type LeaderboardState =
  | { status: 'loading' }
  | { status: 'success'; entries: LeaderboardEntry[] }
  | { status: 'error' };

export default function Leaderboard() {
  const [state, setState] = useState<LeaderboardState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    getJson<LeaderboardResponse>('/api/leaderboard')
      .then(({ leaderboard }) => {
        if (active) setState({ status: 'success', entries: leaderboard });
      })
      .catch(() => {
        if (active) setState({ status: 'error' });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals.">
      {state.status === 'loading' && <p role="status">Loading leaderboard...</p>}
      {state.status === 'error' && <p role="alert">Unable to load leaderboard.</p>}
      {state.status === 'success' && state.entries.length === 0 && (
        <p role="status">No leaderboard rankings yet.</p>
      )}
      {state.status === 'success' && state.entries.length > 0 && (
        <ol>
          {state.entries.map((entry, index) => (
            <li key={`${entry.teamName}-${index}`}>
              {entry.teamName}: {entry.totalPoints} points (rank {entry.rank})
            </li>
          ))}
        </ol>
      )}
    </CapabilityCard>
  );
}
