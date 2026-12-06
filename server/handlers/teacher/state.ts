// 교사 관제 화면 상태 (S-18). 모든 모둠의 진행, 접속, 정답표.
import { listRooms } from '../../domain/model.js';
import { readPresence, type RepoDeps, type SlotRef } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';
import { buildTeacherState, type GroupPresenceMap } from '../../views/teacherView.js';
import { loadWithTimeouts } from '../common.js';

export async function handleTeacherState(deps: RepoDeps, sessionId: string): Promise<Response> {
  const { doc, now } = await loadWithTimeouts(deps, sessionId);

  const slots: SlotRef[] = [];
  for (const room of listRooms(doc)) {
    for (const role of ['A', 'B'] as const) {
      const member = room.members[role];
      if (member) slots.push({ groupId: room.groupId, role, epoch: member.epoch });
    }
  }
  const results = await readPresence(deps, sessionId, slots);

  const presence: GroupPresenceMap = {};
  for (const room of listRooms(doc)) presence[room.groupId] = { A: { online: false, agoSec: null }, B: { online: false, agoSec: null } };
  slots.forEach((slot, index) => {
    presence[slot.groupId][slot.role] = results[index];
  });

  return okResponse(buildTeacherState(doc, presence, now), now, doc.revision);
}
