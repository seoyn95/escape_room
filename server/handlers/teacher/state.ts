import { listRooms, type SessionDoc } from '../../domain/model.js';
import { readPresence, type RepoDeps, type SlotRef } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';
import { buildTeacherState, type GroupPresenceMap } from '../../views/teacherView.js';
import { loadWithTimeouts } from '../common.js';

export async function handleTeacherState(deps: RepoDeps, sessionId: string): Promise<Response> {
  const { doc, now } = await loadWithTimeouts(deps, sessionId);
  return okResponse(buildTeacherState(doc, await loadTeacherPresence(deps, doc), now), now, doc.revision);
}

export async function loadTeacherPresence(deps: RepoDeps, doc: SessionDoc): Promise<GroupPresenceMap> {
  const slots: SlotRef[] = [];
  for (const room of listRooms(doc)) {
    for (const role of ['A', 'B'] as const) {
      const member = room.members[role];
      if (member) slots.push({ groupId: room.groupId, role, epoch: member.epoch });
    }
  }
  const results = await readPresence(deps, doc.sessionId, slots);

  const presence: GroupPresenceMap = {};
  for (const room of listRooms(doc)) presence[room.groupId] = { A: { online: false, agoSec: null }, B: { online: false, agoSec: null } };
  slots.forEach((slot, index) => {
    presence[slot.groupId][slot.role] = results[index];
  });

  return presence;
}
