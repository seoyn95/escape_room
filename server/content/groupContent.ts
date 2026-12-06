import type { GroupId, Verb, VehicleId } from '../../shared/types.js';
import { goSentence, rideSentence, WEATHER_SENTENCE, type Sentence } from '../../shared/vocabulary.js';
import { FIXTURES, type GroupFixture, type M3RecordFixture } from './fixtures.js';

export const VERB_FOR_VEHICLE: Record<VehicleId, Verb> = {
  bike: 'RIDE',
  ebike: 'RIDE',
  bus: 'SIT',
  subway: 'SIT',
};

export interface GroupContent {
  fixture: GroupFixture;
  m1Sentence: Sentence;
  m2Verbs: Verb[];
  m3Correct: M3RecordFixture;
  m3Messages: { topic: 'weather' | 'promise' | 'move'; sentence: Sentence }[];
  reviewMoveSentence: Sentence;
}

export function getGroupContent(groupId: GroupId): GroupContent {
  const fixture = FIXTURES[groupId];
  const m3Correct = fixture.m3.find((record) => record.correct);
  if (!m3Correct) {
    throw new Error(`${groupId}: M3 정답 기록이 없습니다`);
  }
  const moveSentence = rideSentence(VERB_FOR_VEHICLE[m3Correct.vehicle], m3Correct.vehicle);

  return {
    fixture,
    m1Sentence: goSentence(fixture.m1.place, fixture.m1.action),
    m2Verbs: fixture.m2.vehicles.map((vehicle) => VERB_FOR_VEHICLE[vehicle]),
    m3Correct,
    m3Messages: [
      { topic: 'weather', sentence: WEATHER_SENTENCE },
      { topic: 'promise', sentence: goSentence(m3Correct.place, m3Correct.action) },
      { topic: 'move', sentence: moveSentence },
    ],
    reviewMoveSentence: moveSentence,
  };
}
