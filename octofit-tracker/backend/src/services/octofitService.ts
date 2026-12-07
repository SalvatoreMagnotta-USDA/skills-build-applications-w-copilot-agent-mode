import { isObjectIdOrHexString } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || !('userId' in input) || !('teamId' in input) || !('type' in input) || !('minutes' in input)) {
    throw Object.assign(new Error('Activity requires userId, teamId, type, and minutes'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input;
  if (typeof userId !== 'string' || !isObjectIdOrHexString(userId)
    || typeof teamId !== 'string' || !isObjectIdOrHexString(teamId)
    || typeof type !== 'string' || !type.trim()
    || typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw Object.assign(new Error('Activity requires valid IDs, a nonempty type, and positive numeric minutes'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity user or team was not found'), { status: 404 });
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || !('name' in input) || !('mascot' in input)) {
    throw Object.assign(new Error('Team requires a name and mascot'), { status: 400 });
  }

  const { name, mascot } = input;
  const members = 'members' in input ? input.members : [];
  if (typeof name !== 'string' || !name.trim()
    || typeof mascot !== 'string' || !mascot.trim()
    || !Array.isArray(members)
    || !members.every((member: unknown): member is string => typeof member === 'string' && isObjectIdOrHexString(member))) {
    throw Object.assign(new Error('Team requires a nonempty name, mascot, and an array of valid member IDs'), { status: 400 });
  }

  const memberIds = [...new Set(members.map((member) => member.toLowerCase()))];
  if (memberIds.length && await User.countDocuments({ _id: { $in: memberIds } }) !== memberIds.length) {
    throw Object.assign(new Error('Team member was not found'), { status: 404 });
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members });
}

export async function getLeaderboard() {
  const teams = await Team.find().select('_id name').lean();
  const totals = await Activity.aggregate<{ _id: typeof teams[number]['_id']; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));

  return teams
    .map((team) => {
      if (!team.name) throw new Error(`Team ${team._id.toString()} is missing a name`);
      return {
        teamName: team.name,
        totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
      };
    })
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User was not found'), { status: 404 });
  }

  const [recentActivities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5).select('type').lean(),
    Workout.find().lean(),
  ]);
  const goal = user.fitnessGoal?.trim();
  const activityTypes = [...new Set(
    recentActivities.map(({ type }) => type?.trim()).filter((type): type is string => Boolean(type)),
  )];
  const reason = [
    goal ? `Matches your ${goal} goal` : undefined,
    activityTypes.length ? `and recent ${activityTypes.join(', ')} activity` : undefined,
  ].filter(Boolean).join(' ');

  return workouts
    .map((workout) => ({
      ...workout,
      reason: reason || 'Recommended based on your fitness profile',
      score: (goal && workout.focus?.toLowerCase() === goal.toLowerCase() ? 2 : 0)
        + (activityTypes.some((type) => workout.focus?.toLowerCase() === type.toLowerCase()) ? 1 : 0),
    }))
    .sort((left, right) => right.score - left.score || (left.title ?? '').localeCompare(right.title ?? ''))
    .map(({ score: _score, ...suggestion }) => suggestion);
}

export { User };
