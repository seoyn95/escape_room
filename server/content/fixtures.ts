// 모둠별 문제와 정답 원본 (명세 11.2 ~ 11.4절).
// 서버 전용 파일이다. src/ 화면 코드에서 절대 불러오지 않는다.
import type { ActionId, GroupId, ObjectId, PlaceId, RecordId, TokenId, VehicleId, WeatherLevel } from '../../shared/types.js';

export const CONTENT_VERSION = '2026-12-07-v1';

/** 화면 번들에 이 글자가 섞여 들어가면 scripts/check-bundle.mjs 가 실패시킨다. */
export const SERVER_ONLY_MARKER = 'SERVER_ONLY_CONTENT_DO_NOT_SHIP';

export interface M1Fixture {
  placeObject: ObjectId;
  actionObject: ObjectId;
  place: PlaceId;
  action: ActionId;
  /** 후보 카드를 화면에 놓는 순서 */
  candidates: TokenId[];
  code: string;
}

export interface M2Fixture {
  /** B가 펼치는 이동 기록 순서 */
  vehicles: VehicleId[];
  code: string;
}

export interface M3RecordFixture {
  id: RecordId;
  weather: WeatherLevel;
  place: PlaceId;
  action: ActionId;
  vehicle: VehicleId;
  code: string;
  correct: boolean;
}

export interface GroupFixture {
  m1: M1Fixture;
  m2: M2Fixture;
  m3: M3RecordFixture[];
}

export const FIXTURES: Record<GroupId, GroupFixture> = {
  g1: {
    m1: { placeObject: 'bag', actionObject: 'plant', place: 'park', action: 'soccer', candidates: ['borrow', 'park', 'soccer', 'library'], code: '318' },
    m2: { vehicles: ['bike', 'subway', 'ebike', 'bus'], code: '742' },
    m3: [
      { id: 'A', weather: 'normal', place: 'library', action: 'borrow', vehicle: 'subway', code: '624', correct: false },
      { id: 'B', weather: 'very', place: 'library', action: 'borrow', vehicle: 'subway', code: '293', correct: true },
      { id: 'C', weather: 'very', place: 'park', action: 'soccer', vehicle: 'subway', code: '761', correct: false },
    ],
  },
  g2: {
    m1: { placeObject: 'clock', actionObject: 'bag', place: 'library', action: 'borrow', candidates: ['library', 'play', 'riverside', 'borrow'], code: '506' },
    m2: { vehicles: ['bus', 'subway', 'bike', 'ebike'], code: '293' },
    m3: [
      { id: 'A', weather: 'very', place: 'park', action: 'soccer', vehicle: 'bike', code: '581', correct: true },
      { id: 'B', weather: 'normal', place: 'park', action: 'soccer', vehicle: 'bike', code: '426', correct: false },
      { id: 'C', weather: 'very', place: 'park', action: 'soccer', vehicle: 'bus', code: '739', correct: false },
    ],
  },
  g3: {
    m1: { placeObject: 'plant', actionObject: 'clock', place: 'riverside', action: 'play', candidates: ['soccer', 'riverside', 'play', 'park'], code: '861' },
    m2: { vehicles: ['ebike', 'bike', 'bus', 'subway'], code: '457' },
    m3: [
      { id: 'A', weather: 'normal', place: 'riverside', action: 'play', vehicle: 'bus', code: '842', correct: false },
      { id: 'B', weather: 'very', place: 'library', action: 'borrow', vehicle: 'bus', code: '165', correct: false },
      { id: 'C', weather: 'very', place: 'riverside', action: 'play', vehicle: 'bus', code: '397', correct: true },
    ],
  },
  g4: {
    m1: { placeObject: 'bag', actionObject: 'clock', place: 'park', action: 'soccer', candidates: ['play', 'riverside', 'park', 'soccer'], code: '234' },
    m2: { vehicles: ['subway', 'bike', 'bus', 'ebike'], code: '915' },
    m3: [
      { id: 'A', weather: 'very', place: 'park', action: 'soccer', vehicle: 'subway', code: '518', correct: true },
      { id: 'B', weather: 'very', place: 'park', action: 'soccer', vehicle: 'ebike', code: '673', correct: false },
      { id: 'C', weather: 'normal', place: 'park', action: 'soccer', vehicle: 'subway', code: '284', correct: false },
    ],
  },
  g5: {
    m1: { placeObject: 'plant', actionObject: 'bag', place: 'library', action: 'borrow', candidates: ['borrow', 'park', 'library', 'soccer'], code: '679' },
    m2: { vehicles: ['bike', 'bus', 'subway', 'ebike'], code: '138' },
    m3: [
      { id: 'A', weather: 'very', place: 'riverside', action: 'play', vehicle: 'ebike', code: '752', correct: false },
      { id: 'B', weather: 'very', place: 'library', action: 'borrow', vehicle: 'ebike', code: '419', correct: true },
      { id: 'C', weather: 'normal', place: 'library', action: 'borrow', vehicle: 'ebike', code: '836', correct: false },
    ],
  },
};
