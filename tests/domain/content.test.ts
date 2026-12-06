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
    const g2 = getGroupContent('g2');
    expect(g2.m3Messages[2].sentence.hanzi).toBe('我们骑自行车去吧。');
    expect(g2.reviewMoveSentence.hanzi).toBe('我们骑自行车去吧。');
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

  it('모든 모둠의 M3 장부에 서로 다른 교통수단이 나오고 이동 단서는 정답과 일치한다', () => {
    const expected = {
      g1: { vehicles: ['bus', 'subway'], answer: 'B', message: '我们坐地铁去吧。' },
      g2: { vehicles: ['bike', 'bus'], answer: 'A', message: '我们骑自行车去吧。' },
      g3: { vehicles: ['subway', 'bus'], answer: 'B', message: '我们坐公交车去吧。' },
      g4: { vehicles: ['subway', 'ebike'], answer: 'A', message: '我们坐地铁去吧。' },
      g5: { vehicles: ['bike', 'ebike'], answer: 'B', message: '我们骑电动车去吧。' },
    };
    for (const id of GROUP_IDS) {
      const content = getGroupContent(id);
      expect(content.fixture.m3.map(({ id }) => id)).toEqual(['A', 'B']);
      expect(content.fixture.m3.map(({ vehicle }) => vehicle)).toEqual(expected[id].vehicles);
      expect(content.m3Correct.id).toBe(expected[id].answer);
      expect(content.m3Messages[2].sentence.hanzi).toBe(expected[id].message);
    }
  });
});
