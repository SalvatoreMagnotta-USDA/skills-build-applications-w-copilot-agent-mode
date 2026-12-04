import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../src/models/index.js';

describe('OctoFit data validation', () => {
  it('rejects whitespace-only required text', () => {
    const cases = [
      { document: new User({ name: ' ', email: ' ', fitnessGoal: ' ' }), fields: ['name', 'email', 'fitnessGoal'] },
      { document: new Team({ name: ' ', mascot: ' ' }), fields: ['name', 'mascot'] },
      { document: new Activity({ type: ' ' }), fields: ['type'] },
      { document: new Workout({ focus: ' ', difficulty: ' ' }), fields: ['focus', 'difficulty'] },
    ];
    for (const { document, fields } of cases) {
      const error = document.validateSync();
      for (const field of fields) expect(error?.errors[field], field).toBeDefined();
    }
  });

  it.each(['not-an-email', 'mona@', '@example.com', 'mona@example', 'mona name@example.com'])(
    'rejects malformed email %s',
    (email) => {
      const user = new User({ name: 'Mona', email, fitnessGoal: 'endurance' });
      expect(user.validateSync()?.errors.email).toBeDefined();
    },
  );

  it.each([0, -1, Infinity, -Infinity, NaN])('rejects invalid duration %s in activities and workouts', (minutes) => {
    const activity = new Activity({
      user: new mongoose.Types.ObjectId(), team: new mongoose.Types.ObjectId(),
      type: 'run', minutes, points: 1, occurredAt: new Date(),
    });
    const workout = new Workout({ focus: 'endurance', minutes, difficulty: 'moderate' });
    expect(activity.validateSync()?.errors.minutes).toBeDefined();
    expect(workout.validateSync()?.errors.minutes).toBeDefined();
  });

  it.each([-1, Infinity, -Infinity, NaN])('rejects invalid activity points %s', (points) => {
    const activity = new Activity({
      user: new mongoose.Types.ObjectId(), team: new mongoose.Types.ObjectId(),
      type: 'run', minutes: 1, points, occurredAt: new Date(),
    });
    expect(activity.validateSync()?.errors.points).toBeDefined();
  });

  it('trims text and accepts fractional durations, zero points, and open-ended labels', () => {
    const user = new User({ name: ' Mona ', email: ' Mona@example.com ', fitnessGoal: ' balance ' });
    const team = new Team({ name: ' Octocats ', mascot: ' Mona ' });
    const activity = new Activity({
      user: user._id, team: team._id, type: ' dance ', minutes: 0.5, points: 0, occurredAt: new Date(),
    });
    const workout = new Workout({ title: ' Balance ', focus: ' balance ', minutes: 0.5, difficulty: ' custom ' });
    for (const document of [user, team, activity, workout]) expect(document.validateSync()).toBeUndefined();
    expect(user.toObject()).toMatchObject({ name: 'Mona', email: 'Mona@example.com', fitnessGoal: 'balance' });
    expect(team.toObject()).toMatchObject({ name: 'Octocats', mascot: 'Mona' });
    expect(activity.type).toBe('dance');
    expect(workout.toObject()).toMatchObject({ title: 'Balance', focus: 'balance', difficulty: 'custom' });
    activity.points = 0.5;
    expect(activity.validateSync()).toBeUndefined();
  });
});
