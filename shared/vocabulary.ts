// 공통 어휘 사전 (명세 11.1절). 단어 자체는 비밀이 아니다.
import type { ActionId, PlaceId, TokenId, Verb, VehicleId, WeatherLevel } from './types';

export type TokenCategory = 'place' | 'action' | 'vehicle';

export interface Token {
  id: TokenId;
  hanzi: string;
  pinyin: string;
  meaning: string;
  category: TokenCategory;
}

export const TOKENS: Record<TokenId, Token> = {
  park: { id: 'park', hanzi: '公园', pinyin: 'gōngyuán', meaning: '공원', category: 'place' },
  library: { id: 'library', hanzi: '图书馆', pinyin: 'túshūguǎn', meaning: '도서관', category: 'place' },
  riverside: { id: 'riverside', hanzi: '河边', pinyin: 'hé biān', meaning: '강변', category: 'place' },
  soccer: { id: 'soccer', hanzi: '踢足球', pinyin: 'tī zúqiú', meaning: '축구하다', category: 'action' },
  borrow: { id: 'borrow', hanzi: '借书', pinyin: 'jiè shū', meaning: '책을 빌리다', category: 'action' },
  play: { id: 'play', hanzi: '玩儿', pinyin: 'wánr', meaning: '놀다', category: 'action' },
  bike: { id: 'bike', hanzi: '自行车', pinyin: 'zìxíngchē', meaning: '자전거', category: 'vehicle' },
  ebike: { id: 'ebike', hanzi: '电动车', pinyin: 'diàndòngchē', meaning: '전동 이륜차', category: 'vehicle' },
  bus: { id: 'bus', hanzi: '公交车', pinyin: 'gōngjiāochē', meaning: '버스', category: 'vehicle' },
  subway: { id: 'subway', hanzi: '地铁', pinyin: 'dìtiě', meaning: '지하철', category: 'vehicle' },
};

export const VERB_TEXT: Record<Verb, { hanzi: string; pinyin: string }> = {
  RIDE: { hanzi: '骑', pinyin: 'qí' },
  SIT: { hanzi: '坐', pinyin: 'zuò' },
};

/** 장부(M3)에 쓰는 한국어 표현 */
export const PLACE_ACTION_LABEL: Record<PlaceId, { place: string; action: string; actionId: ActionId }> = {
  park: { place: '공원', action: '축구하기', actionId: 'soccer' },
  library: { place: '도서관', action: '책 빌리기', actionId: 'borrow' },
  riverside: { place: '강변', action: '놀기', actionId: 'play' },
};

export const WEATHER_LABEL: Record<WeatherLevel, string> = {
  normal: '날씨가 좋다',
  very: '날씨가 매우 좋다',
};

export const VEHICLE_IDS: VehicleId[] = ['bike', 'ebike', 'bus', 'subway'];

export interface Sentence {
  hanzi: string;
  pinyin: string;
}

/** 我们去 + 장소 + 할 일。 */
export function goSentence(place: PlaceId, action: ActionId): Sentence {
  return {
    hanzi: `我们去${TOKENS[place].hanzi}${TOKENS[action].hanzi}。`,
    pinyin: `Wǒmen qù ${TOKENS[place].pinyin} ${TOKENS[action].pinyin}.`,
  };
}

/** 我们 + 骑/坐 + 교통수단 + 去吧。 */
export function rideSentence(verb: Verb, vehicle: VehicleId): Sentence {
  return {
    hanzi: `我们${VERB_TEXT[verb].hanzi}${TOKENS[vehicle].hanzi}去吧。`,
    pinyin: `Wǒmen ${VERB_TEXT[verb].pinyin} ${TOKENS[vehicle].pinyin} qù ba.`,
  };
}

/** 骑自行车 같은 짧은 표현 */
export function verbPhrase(verb: Verb, vehicle: VehicleId): Sentence {
  return {
    hanzi: `${VERB_TEXT[verb].hanzi}${TOKENS[vehicle].hanzi}`,
    pinyin: `${VERB_TEXT[verb].pinyin} ${TOKENS[vehicle].pinyin}`,
  };
}

export const WEATHER_SENTENCE: Sentence = {
  hanzi: '今天天气好极了。',
  pinyin: 'Jīntiān tiānqì hǎojí le.',
};
