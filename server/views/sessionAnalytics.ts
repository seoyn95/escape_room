import { MISSION_IDS } from '../../shared/constants.js';
import type { ActivityEventView, GroupAnalytics, SessionAnalytics } from '../../shared/sessionAnalytics.js';
import type { Role } from '../../shared/types.js';
import { readParticipation } from '../domain/membership.js';
import { listRooms, type RoomState, type SessionDoc } from '../domain/model.js';
import { sessionReference } from '../http/sessionRef.js';
import type { GroupPresenceMap } from './teacherView.js';

function secondsBetween(start: number, end: number): number {
  return Math.max(0, Math.floor((end - start) / 1000));
}

function elapsed(start: number | null, end: number | null): number | null {
  return start === null || end === null ? null : secondsBetween(start, end);
}

function groupAnalytics(doc: SessionDoc, room: RoomState, presence: GroupPresenceMap): GroupAnalytics {
  let stageStart = room.startAt;
  const missions = {} as GroupAnalytics['missions'];
  for (const id of MISSION_IDS) {
    const progress = room.missions[id];
    missions[id] = {
      status: progress.status,
      puzzleAttempts: progress.puzzleAttempts,
      lockAttempts: progress.lockAttempts,
      hints: Number(progress.puzzleHintUsed) + Number(progress.lockHintUsed),
      assisted: progress.assisted,
      passedBy: progress.passedBy,
      decodedSec: elapsed(stageStart, progress.decodedAt),
      completedSec: elapsed(stageStart, progress.completedAt),
    };
    stageStart = progress.completedAt;
  }
  const connection = (role: Role) => ({
    joined: room.members[role] !== null,
    online: presence[room.groupId]?.[role].online ?? false,
    lastSeenAgoSec: presence[room.groupId]?.[role].agoSec ?? null,
  });
  return {
    groupId: room.groupId,
    status: room.status,
    // 자리 배정과 회수는 epoch를 각각 한 번 올린다. 이전 수업도 입장 건수는 집계할 수 있다.
    joins: { A: Math.ceil(room.slotEpoch.A / 2), B: Math.ceil(room.slotEpoch.B / 2) },
    connections: { A: connection('A'), B: connection('B') },
    started: room.startAt !== null,
    startDelaySec: elapsed(doc.startAt, room.startAt),
    escapeSec: room.status === 'SUCCESS' ? elapsed(room.startAt, room.lastTransition?.at ?? null) : null,
    keys: room.keys,
    missions,
  };
}

function activityEvents(doc: SessionDoc, room: RoomState): ActivityEventView[] {
  const events: ActivityEventView[] = [];
  function add(at: number, event: Omit<ActivityEventView, 'elapsedSec' | 'groupId'>) {
    events.push({ groupId: room.groupId, elapsedSec: Math.max(0, at - doc.createdAt) / 1000, ...event });
  }
  for (const { at, ...entry } of room.entryEvents ?? []) add(at, entry);
  if (room.startAt !== null) add(room.startAt, { kind: 'START', mission: 'M1' });
  for (const { event, result } of Object.values(room.processed)) {
    if (!event) continue;
    const reason = result.outcome === 'WRONG'
      ? (event.action === 'SUBMIT_LOCK' ? 'PIN_MISMATCH' : 'PUZZLE_MISMATCH')
      : undefined;
    const { at, ...action } = event;
    add(at, { kind: 'ACTION', outcome: result.outcome, reason, ...action });
  }
  for (const mission of MISSION_IDS) {
    const progress = room.missions[mission];
    if (progress.completedAt === null) continue;
    if (progress.passedBy === 'TEACHER') {
      add(progress.completedAt, { kind: 'TEACHER_PASS', mission, reason: progress.passReason ?? undefined });
    }
    if (progress.assisted) add(progress.completedAt, { kind: 'TEACHER_ASSIST', mission });
  }
  const latest = room.lastTransition;
  if (room.status === 'SUCCESS' && latest?.kind === 'SOLVE') {
    add(latest.at, { kind: 'ESCAPE', mission: latest.mission ?? undefined, reason: 'TWO_KEYS_COLLECTED' });
  }
  if (latest?.kind === 'TIMEOUT') {
    add(doc.deadlineAt ?? latest.at, { kind: 'TIMEOUT', mission: latest.mission ?? undefined, reason: 'TIME_LIMIT_REACHED' });
  }
  if (latest?.kind === 'END') {
    add(latest.at, { kind: 'END', mission: latest.mission ?? undefined, reason: 'TEACHER_ENDED_SESSION' });
  }
  return events;
}

export function buildSessionAnalytics(doc: SessionDoc, presence: GroupPresenceMap = {}): SessionAnalytics {
  const rooms = listRooms(doc);
  const participation = readParticipation(doc);
  const groups = rooms.map((room) => groupAnalytics(doc, room, presence));
  return {
    sessionRef: sessionReference(doc.sessionId),
    durationSec: doc.durationSec,
    joinedDevices: participation.deviceKeys.length,
    joinedDevicesPartial: participation.partial,
    onlineDevices: groups.reduce((sum, group) => sum + Number(group.connections.A.online) + Number(group.connections.B.online), 0),
    groups,
    events: rooms.flatMap((room) => activityEvents(doc, room)).sort((a, b) => a.elapsedSec - b.elapsedSec),
    eventsPartial: rooms.some((room) => (room.entryEvents?.length ?? 0) !== room.slotEpoch.A + room.slotEpoch.B
      || Object.values(room.processed).some(({ event }) => !event)),
  };
}
