// 문제 데이터 검사 (명세 11.5절, 20.4절 C-01 ~ C-10)
import { describe, expect, it } from 'vitest';
import { GROUP_IDS } from '../../shared/constants';
import { FIXTURES } from '../../server/content/fixtures';
import { getGroupContent } from '../../server/content/groupContent';
import { validateAllContent } from '../../server/content/validateContent';

describe('문제 데이터', () => {
  it('11.5절 자동 검사 규칙을 모두 통과한다 (C-01, C-03, C-04, C-10)', () => {
    expect(validateAllContent()).toEqual([]);
  });

  it('C-02 장소와 할 일을 거꾸로 놓은 조합은 정답 데이터와 다르다', () => {
    for (const id of GROUP_IDS) {
      const { place, action } = FIXTURES[id].m1;
      expect([action, place]).not.toEqual([place, action]);
    }
  });

  it('명세 문장과 병음이 그대로 만들어진다 (C-05)', () => {
    const g1 = getGroupContent('g1');
    expect(g1.m1Sentence).toEqual({ hanzi: '我们去公园踢足球。', pinyin: 'Wǒmen qù gōngyuán tī zúqiú.' });
    expect(g1.m3Messages.map((m) => m.sentence.hanzi)).toEqual([
      '今天天气好极了。',
      '我们去图书馆借书。',
      '我们坐地铁去吧。',
    ]);
    expect(g1.m3Messages[2].sentence.pinyin).toBe('Wǒmen zuò dìtiě qù ba.');

    const g3 = getGroupContent('g3');
    expect(g3.m1Sentence.pinyin).toBe('Wǒmen qù hé biān wánr.');
    expect(getGroupContent('g2').reviewMoveSentence.hanzi).toBe('我们骑自行车去吧。');
  });

  it('M2 정답 동사는 전동 이륜차를 뺀 세 교통수단의 순서와 일치한다', () => {
    const expected = {
      g1: ['RIDE', 'SIT', 'SIT'],
      g2: ['SIT', 'SIT', 'RIDE'],
      g3: ['RIDE', 'SIT', 'SIT'],
      g4: ['SIT', 'RIDE', 'SIT'],
      g5: ['RIDE', 'SIT', 'SIT'],
    };
    for (const id of GROUP_IDS) {
      expect(getGroupContent(id).m2Verbs).toEqual(expected[id]);
    }
  });

  it('M3 정답은 장부 A 또는 B에 있고 3모둠은 B가 정답이다', () => {
    const expected = { g1: 'B', g2: 'A', g3: 'B', g4: 'A', g5: 'B' };
    for (const id of GROUP_IDS) {
      expect(getGroupContent(id).m3Correct.id).toBe(expected[id]);
    }
  });
});
