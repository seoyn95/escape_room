// 교사 관제 화면 정보 (명세 S-18, 10.0절, 26.5절). 정답표도 함께 담는다. 교사 인증을 통과한 요청에만 보낸다.
import { MISSION_IDS } from '../../shared/constants.js';
import type { MissionId, Role } from '../../shared/types.js';
import type { TeacherMissionView, TeacherRoomView, TeacherSessionView } from '../../shared/views.js';
import { getGroupContent } from '../content/groupContent.js';
import { m1CluesFound } from '../domain/actions/explore.js';
import { listRooms, type RoomState, type SessionDoc } from '../domain/model.js';
import { activePassRequest } from '../domain/rules.js';

/** 자리 하나의 접속 상태: 지금 접속 중인지, 마지막 신호 뒤 몇 초가 지났는지 */
export interface SlotPresence {
  online: boolean;
  agoSec: number | null;
}
export type GroupPresenceMap = Record<string, Record<Role, SlotPresence>>;

const NO_SIGNAL: SlotPresence = { online: false, agoSec: null };

export function buildTeacherState(doc: SessionDoc, presence: GroupPresenceMap, now: number): TeacherSessionView {
  return {
    sessionId: doc.sessionId,
    title: doc.title,
    status: doc.status,
    groupCount: doc.groupCount,
    durationSec: doc.durationSec,
    createdAt: doc.createdAt,
    startAt: doc.startAt,
    deadlineAt: doc.deadlineAt,
    endedAt: doc.endedAt,
    expiresAt: doc.expiresAt,
    rooms: listRooms(doc).map((room) => buildTeacherRoom(room, presence[room.groupId] ?? { A: NO_SIGNAL, B: NO_SIGNAL }, now)),
  };
}

function buildTeacherRoom(room: RoomState, presence: Record<Role, SlotPresence>, now: number): TeacherRoomView {
  const content = getGroupContent(room.groupId);
  const { m1, m2 } = content.fixture;
  const missions = {} as Record<MissionId, TeacherMissionView>;
  for (const id of MISSION_IDS) {
    const p = room.missions[id];
    missions[id] = {
      status: p.status,
      puzzleAttempts: p.puzzleAttempts,
      lockAttempts: p.lockAttempts,
      hintUsed: p.puzzleHintUsed || p.lockHintUsed,
      assisted: p.assisted,
      passedBy: p.passedBy,
    };
  }
  const slot = (role: Role) => ({
    joined: room.members[role] !== null,
    ready: Boolean(room.members[role]?.ready),
    online: room.members[role] !== null && presence[role].online,
    lastSeenAgoSec: room.members[role] !== null ? presence[role].agoSec : null,
  });

  return {
    groupId: room.groupId,
    status: room.status,
    phase: room.phase,
    mission: room.currentMission,
    keys: room.keys,
    passUsed: room.passUsed,
    passPending: activePassRequest(room, now) !== null,
    endReason: room.endReason,
    slots: { A: slot('A'), B: slot('B') },
    missions,
    cluesFound: m1CluesFound({ room, content }),
    recordOpened: room.missions.M2.recordOpened,
    messagesOpened: room.missions.M3.messagesOpened,
    answers: {
      m1: { sentence: content.m1Sentence, clueObjects: [m1.placeObject, m1.actionObject], code: m1.code },
      m2: { phrases: m2.vehicles.map((vehicle, i) => ({ vehicle, verb: content.m2Verbs[i] })), code: m2.code },
      m3: { correctRecord: content.m3Correct.id, code: content.m3Correct.code },
    },
  };
}
