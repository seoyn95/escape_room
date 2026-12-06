import { GAME_RULES } from '../../shared/constants.js';
import type { MissionId, Role, TokenId } from '../../shared/types.js';
import type {
  CandidateView,
  EntryState,
  ObjectView,
  RoleView,
  RoomSharedView,
  StudentState,
} from '../../shared/views.js';
import { OBJECT_IDS } from '../../shared/constants.js';
import { TOKENS } from '../../shared/vocabulary.js';
import { getGroupContent, type GroupContent } from '../content/groupContent.js';
import { isGateOpen } from '../domain/actions/puzzle.js';
import { lockCode } from '../domain/actions/lock.js';
import { m1CluesFound } from '../domain/actions/explore.js';
import { LOCK_HINT, PUZZLE_HINTS } from '../domain/feedback.js';
import { findMember } from '../domain/membership.js';
import { listRooms, type RoomState, type SessionDoc } from '../domain/model.js';
import { isTimeOver } from '../domain/progress.js';
import { activePassRequest, MISSION_ROLES } from '../domain/rules.js';

export type OnlineMap = Record<Role, boolean>;

export function buildStudentState(doc: SessionDoc, uid: string, online: OnlineMap, now: number): StudentState {
  const found = findMember(doc, uid);
  const base = { sessionId: doc.sessionId, title: doc.title, sessionStatus: doc.status };
  if (!found) return { ...base, me: null, room: null, view: null };

  const { room, role } = found;
  const content = getGroupContent(room.groupId);
  return {
    ...base,
    me: { groupId: room.groupId, role, epoch: found.epoch },
    room: buildSharedView(room, online, now),
    view: buildRoleView(room, role, content),
  };
}

export function buildSharedView(room: RoomState, online: OnlineMap, now: number): RoomSharedView {
  const pass = activePassRequest(room, now);
  return {
    revision: room.revision,
    status: room.status,
    phase: room.phase,
    mission: room.currentMission,
    keys: room.keys,
    passUsed: room.passUsed,
    startAt: room.startAt,
    deadlineAt: room.deadlineAt,
    progress: {
      M1: room.missions.M1.status,
      M2: room.missions.M2.status,
      M3: room.missions.M3.status,
    },
    joined: { A: room.members.A !== null, B: room.members.B !== null },
    ready: { A: Boolean(room.members.A?.ready), B: Boolean(room.members.B?.ready) },
    online,
    passRequest: pass ? { id: pass.id, requester: pass.requester, expiresAt: pass.expiresAt } : null,
    endReason: room.endReason,
  };
}

export function buildRoleView(room: RoomState, role: Role, content: GroupContent): RoleView {
  if (room.status === 'LOBBY') return { screen: 'WAITING' };
  if (room.status !== 'ACTIVE' || room.currentMission === null) return buildResultView(room, content);

  const mission = room.currentMission;
  const roles = MISSION_ROLES[mission];

  if (room.phase === 'LOCK') {
    if (role === roles.decoder) {
      return { screen: 'RELAY', mission, code: lockCode(content, mission), solved: solvedSummary(mission, content) };
    }
    const progress = room.missions[mission];
    return {
      screen: 'LOCK',
      mission,
      attempts: progress.lockAttempts,
      hintAvailable: progress.lockAttempts >= GAME_RULES.hintAfterWrong,
      hint: progress.lockHintUsed ? LOCK_HINT : null,
    };
  }

  if (role === roles.explorer) return buildExplorerView(room, mission, content);
  return buildDecoderView(room, mission, content);
}

function buildExplorerView(room: RoomState, mission: MissionId, content: GroupContent): RoleView {
  const progress = room.missions[mission];
  if (mission === 'M1') {
    const { placeObject, actionObject, place, action } = content.fixture.m1;
    const objects: ObjectView[] = OBJECT_IDS.map((id) => {
      const examined = progress.discoveredObjects.includes(id);
      if (!examined) return { id, examined, result: null };
      if (id === 'chest') return { id, examined, result: { kind: 'chest' } };
      if (id === placeObject) return { id, examined, result: { kind: 'clue', token: place } };
      if (id === actionObject) return { id, examined, result: { kind: 'clue', token: action } };
      return { id, examined, result: { kind: 'none' } };
    });
    return { screen: 'M1_EXPLORE', objects, cluesFound: m1CluesFound({ room, content }) };
  }
  if (mission === 'M2') {
    return {
      screen: 'M2_RECORD',
      opened: progress.recordOpened,
      vehicles: progress.recordOpened ? [...content.fixture.m2.vehicles] : null,
    };
  }
  return {
    screen: 'M3_MESSAGES',
    opened: progress.messagesOpened,
    messages: progress.messagesOpened ? content.m3Messages.map((m) => ({ topic: m.topic, sentence: m.sentence })) : null,
  };
}

function buildDecoderView(room: RoomState, mission: MissionId, content: GroupContent): RoleView {
  const progress = room.missions[mission];
  const status = {
    gateOpen: isGateOpen({ room, content }, mission),
    attempts: progress.puzzleAttempts,
    hintAvailable: progress.puzzleAttempts >= GAME_RULES.hintAfterWrong,
    hint: progress.puzzleHintUsed ? PUZZLE_HINTS[mission] : null,
  };

  if (mission === 'M1') {
    const candidates: CandidateView[] = content.fixture.m1.candidates.map((id: TokenId) => ({
      id,
      category: progress.puzzleHintUsed ? (TOKENS[id].category === 'place' ? 'place' : 'action') : null,
    }));
    return { screen: 'M1_BUILD', candidates, cluesFound: m1CluesFound({ room, content }), ...status };
  }
  if (mission === 'M2') {
    return { screen: 'M2_PANEL', ...status };
  }
  return {
    screen: 'M3_LEDGER',
    records: content.fixture.m3.map((r) => ({ id: r.id, weather: r.weather, place: r.place, vehicle: r.vehicle, code: r.code })),
    ...status,
  };
}

function solvedSummary(mission: MissionId, content: GroupContent) {
  if (mission === 'M1') return { kind: 'M1' as const, sentence: content.m1Sentence };
  if (mission === 'M2') {
    return {
      kind: 'M2' as const,
      phrases: content.fixture.m2.vehicles.map((vehicle, i) => ({ vehicle, verb: content.m2Verbs[i] })),
    };
  }
  const r = content.m3Correct;
  return { kind: 'M3' as const, recordId: r.id, record: { id: r.id, weather: r.weather, place: r.place, vehicle: r.vehicle, code: r.code } };
}

function buildResultView(room: RoomState, content: GroupContent): RoleView {
  return {
    screen: 'RESULT',
    review: [
      { sentence: content.m1Sentence, mission: 'M1', missionStatus: room.missions.M1.status },
      { sentence: content.reviewMoveSentence, mission: 'M3', missionStatus: room.missions.M3.status },
    ],
  };
}

export function buildEntryState(doc: SessionDoc, uid: string, now: number): EntryState {
  const found = findMember(doc, uid);
  return {
    sessionId: doc.sessionId,
    title: doc.title,
    sessionStatus: doc.status,
    timeOver: doc.status === 'RUNNING' && isTimeOver(doc, now),
    groups: listRooms(doc).map((room) => ({
      groupId: room.groupId,
      status: room.status,
      taken: { A: room.members.A !== null, B: room.members.B !== null },
    })),
    me: found ? { groupId: found.room.groupId, role: found.role, epoch: found.epoch } : null,
  };
}
