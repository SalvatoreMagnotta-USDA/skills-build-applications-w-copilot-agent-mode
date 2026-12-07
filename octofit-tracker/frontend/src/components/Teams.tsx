import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; members: string[] };
type TeamsResponse = { teams: Team[] };
type TeamsState =
  | { status: 'loading' }
  | { status: 'success'; teams: Team[] }
  | { status: 'error' };

export default function Teams() {
  const [state, setState] = useState<TeamsState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    getJson<TeamsResponse>('/api/teams')
      .then(({ teams }) => {
        if (active) setState({ status: 'success', teams });
      })
      .catch(() => {
        if (active) setState({ status: 'error' });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members.">
      {state.status === 'loading' && <p role="status">Loading teams...</p>}
      {state.status === 'error' && <p role="alert">Unable to load teams.</p>}
      {state.status === 'success' && state.teams.length === 0 && (
        <p role="status">No teams yet.</p>
      )}
      {state.status === 'success' && state.teams.length > 0 && (
        <ul>
          {state.teams.map((team, index) => (
            <li key={`${team.name}-${index}`}>
              {team.name} - Members: {team.members.join(', ')}
            </li>
          ))}
        </ul>
      )}
    </CapabilityCard>
  );
}
