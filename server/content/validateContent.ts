// 문제 데이터 자동 검사 (명세 11.5절). 문제가 있으면 설명 문장 목록을 돌려준다.
import { GROUP_IDS } from '../../shared/constants.js';
import type { GroupId } from '../../shared/types.js';
import { TOKENS, VEHICLE_IDS, PLACE_ACTION_LABEL } from '../../shared/vocabulary.js';
import { FIXTURES, type M3RecordFixture } from './fixtures.js';
import { VERB_FOR_VEHICLE } from './groupContent.js';

export function validateAllContent(): string[] {
  const problems: string[] = [];
  for (const groupId of GROUP_IDS) {
    problems.push(...validateGroup(groupId));
  }
  return problems;
}

function validateGroup(groupId: GroupId): string[] {
  const problems: string[] = [];
  const add = (text: string) => problems.push(`${groupId}: ${text}`);
  const { m1, m2, m3 } = FIXTURES[groupId];

  // ----- M1 -----
  if (m1.placeObject === m1.actionObject) add('M1 단서 사물 두 개가 같습니다');
  if (m1.placeObject === 'chest' || m1.actionObject === 'chest') add('M1 단서를 상자에 둘 수 없습니다');
  if (TOKENS[m1.place].category !== 'place') add('M1 장소 단어가 장소가 아닙니다');
  if (TOKENS[m1.action].category !== 'action') add('M1 할 일 단어가 할 일이 아닙니다');
  if (PLACE_ACTION_LABEL[m1.place].actionId !== m1.action) add('M1 장소와 할 일 조합이 정해진 짝이 아닙니다');
  if (m1.candidates.length !== 4) add('M1 후보가 4개가 아닙니다');
  if (new Set(m1.candidates).size !== m1.candidates.length) add('M1 후보가 중복됩니다');
  if (!m1.candidates.includes(m1.place) || !m1.candidates.includes(m1.action)) add('M1 후보에 정답이 빠졌습니다');
  const places = m1.candidates.filter((id) => TOKENS[id].category === 'place');
  const actions = m1.candidates.filter((id) => TOKENS[id].category === 'action');
  if (places.length !== 2 || actions.length !== 2) add('M1 후보는 장소 2개, 할 일 2개여야 합니다');

  // ----- M2 -----
  if (m2.vehicles.length !== 4) add('M2 기록이 4개가 아닙니다');
  if (new Set(m2.vehicles).size !== 4) add('M2 교통수단이 중복됩니다');
  if (!VEHICLE_IDS.every((id) => m2.vehicles.includes(id))) add('M2 교통수단 4개가 모두 나오지 않습니다');
  const rideCount = m2.vehicles.filter((id) => VERB_FOR_VEHICLE[id] === 'RIDE').length;
  if (rideCount !== 2) add('M2 정답은 骑 2개, 坐 2개여야 합니다');

  // ----- M3 -----
  if (m3.length !== 3) add('M3 기록이 3개가 아닙니다');
  if (new Set(m3.map((r) => r.id)).size !== m3.length) add('M3 기록 ID가 중복됩니다');
  const correct = m3.filter((r) => r.correct);
  if (correct.length !== 1) {
    add('M3 정답 기록은 정확히 1개여야 합니다');
  } else {
    const answer = correct[0];
    if (answer.weather !== 'very') add('M3 정답 기록의 날씨는 "매우 좋다"여야 합니다');
    const wrong = m3.filter((r) => !r.correct);
    const weatherOnly = wrong.filter((r) => differences(r, answer).join() === 'weather');
    const otherOne = wrong.filter((r) => {
      const diff = differences(r, answer);
      return diff.length === 1 && (diff[0] === 'promise' || diff[0] === 'vehicle');
    });
    if (weatherOnly.length !== 1) add('M3 오답 중 날씨만 다른 기록이 1개여야 합니다');
    if (otherOne.length !== 1) add('M3 오답 중 약속 또는 교통수단 한 가지만 다른 기록이 1개여야 합니다');
  }
  for (const record of m3) {
    if (PLACE_ACTION_LABEL[record.place].actionId !== record.action) add(`M3 기록 ${record.id}의 장소와 할 일이 짝이 아닙니다`);
  }

  // ----- 비밀번호 -----
  const codes = [m1.code, m2.code, ...m3.map((r) => r.code)];
  for (const code of codes) {
    if (!/^[1-9][0-9]{2}$/.test(code)) add(`비밀번호 ${code}는 100~999 사이 세 자리 숫자여야 합니다`);
  }
  if (new Set(codes).size !== codes.length) add('모둠 안에서 비밀번호가 중복됩니다');

  return problems;
}

function differences(a: M3RecordFixture, b: M3RecordFixture): string[] {
  const diff: string[] = [];
  if (a.weather !== b.weather) diff.push('weather');
  if (a.place !== b.place || a.action !== b.action) diff.push('promise');
  if (a.vehicle !== b.vehicle) diff.push('vehicle');
  return diff;
}
