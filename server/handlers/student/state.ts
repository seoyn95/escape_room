// 학생 화면이 1초마다 가져가는 최신 상태. 이 요청이 "접속 중" 신호도 겸한다.
import { findMember } from '../../domain/membership.js';
import { markOnline, readOnline, type RepoDeps } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';
import { buildStudentState } from '../../views/studentView.js';
import { ensureNotExpired, loadWithTimeouts } from '../common.js';

export async function handleState(deps: RepoDeps, uid: string, sessionId: string): Promise<Response> {
  const { doc, now } = await loadWithTimeouts(deps, sessionId);
  ensureNotExpired(doc, now);

  const found = findMember(doc, uid);
  let online = { A: false, B: false };
  if (found) {
    await markOnline(deps, sessionId, found.room.groupId, found.role, found.epoch);
    const slots = (['A', 'B'] as const).map((role) => ({
      groupId: found.room.groupId,
      role,
      epoch: found.room.members[role]?.epoch ?? 0,
    }));
    const [a, b] = await readOnline(deps, sessionId, slots);
    online = {
      A: found.room.members.A !== null && a,
      B: found.room.members.B !== null && b,
    };
  }

  const state = buildStudentState(doc, uid, online, now);
  return okResponse(state, now, state.room?.revision);
}
