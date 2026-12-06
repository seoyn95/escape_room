// 문제 데이터 자동 검사 (명세 11.5절). 문제가 있으면 설명 문장 목록을 돌려준다.
import { GROUP_IDS, RECORD_IDS } from '../../shared/constants.js';
import type { GroupId } from '../../shared/types.js';
import { M2_VEHICLES, TOKENS, PLACE_ACTION_LABEL } from '../../shared/vocabulary.js';
import { FIXTURES } from './fixtures.js';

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
  if (m2.vehicles.length !== M2_VEHICLES.length || !M2_VEHICLES.every((id) => m2.vehicles.includes(id))) {
    add('M2 기록에는 자전거, 버스, 지하철이 하나씩 있어야 합니다');
  }

  // ----- M3 -----
  if (m3.length !== RECORD_IDS.length || !RECORD_IDS.every((id) => m3.some((r) => r.id === id))) {
    add('M3 장부에는 기록 A와 B가 하나씩 있어야 합니다');
  }
  const correct = m3.filter((r) => r.correct);
  if (correct.length !== 1) {
    add('M3 정답 기록은 정확히 1개여야 합니다');
  } else {
    const answer = correct[0];
    if (answer.weather !== 'very') add('M3 정답 기록의 날씨는 "매우 좋다"여야 합니다');
    const wrong = m3.find((r) => !r.correct);
    if (wrong) {
      const differences = [wrong.weather !== answer.weather, wrong.place !== answer.place || wrong.action !== answer.action, wrong.vehicle !== answer.vehicle];
      if (differences.filter(Boolean).length !== 1) add('M3 오답은 날씨, 약속, 교통수단 중 한 항목만 달라야 합니다');
    }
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
