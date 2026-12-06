import type { ActionId, GroupId, ObjectId, PlaceId, RecordId, TokenId, VehicleId, WeatherLevel } from '../../shared/types.js';

export const CONTENT_VERSION = '2026-12-07-v1';

export const SERVER_ONLY_MARKER = 'SERVER_ONLY_CONTENT_DO_NOT_SHIP';

export interface M1Fixture {
  placeObject: ObjectId;
  actionObject: ObjectId;
  place: PlaceId;
  action: ActionId;
  candidates: TokenId[];
  code: string;
}

export interface M2Fixture {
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
    m2: { vehicles: ['bike', 'subway', 'bus'], code: '742' },
    m3: [
      { id: 'A', weather: 'normal', place: 'library', action: 'borrow', vehicle: 'bus', code: '624', correct: false },
      { id: 'B', weather: 'very', place: 'library', action: 'borrow', vehicle: 'subway', code: '293', correct: true },
    ],
  },
  g2: {
    m1: { placeObject: 'clock', actionObject: 'bag', place: 'library', action: 'borrow', candidates: ['library', 'play', 'riverside', 'borrow'], code: '506' },
    m2: { vehicles: ['bus', 'subway', 'bike'], code: '293' },
    m3: [
      { id: 'A', weather: 'very', place: 'park', action: 'soccer', vehicle: 'bike', code: '581', correct: true },
      { id: 'B', weather: 'normal', place: 'park', action: 'soccer', vehicle: 'bus', code: '426', correct: false },
    ],
  },
  g3: {
    m1: { placeObject: 'plant', actionObject: 'clock', place: 'riverside', action: 'play', candidates: ['soccer', 'riverside', 'play', 'park'], code: '861' },
    m2: { vehicles: ['bike', 'bus', 'subway'], code: '457' },
    m3: [
      { id: 'A', weather: 'normal', place: 'riverside', action: 'play', vehicle: 'subway', code: '842', correct: false },
      { id: 'B', weather: 'very', place: 'riverside', action: 'play', vehicle: 'bus', code: '397', correct: true },
    ],
  },
  g4: {
    m1: { placeObject: 'bag', actionObject: 'clock', place: 'park', action: 'soccer', candidates: ['play', 'riverside', 'park', 'soccer'], code: '234' },
    m2: { vehicles: ['subway', 'bike', 'bus'], code: '915' },
    m3: [
      { id: 'A', weather: 'very', place: 'park', action: 'soccer', vehicle: 'subway', code: '518', correct: true },
      { id: 'B', weather: 'very', place: 'park', action: 'soccer', vehicle: 'ebike', code: '673', correct: false },
    ],
  },
  g5: {
    m1: { placeObject: 'plant', actionObject: 'bag', place: 'library', action: 'borrow', candidates: ['borrow', 'park', 'library', 'soccer'], code: '679' },
    m2: { vehicles: ['bike', 'bus', 'subway'], code: '138' },
    m3: [
      { id: 'A', weather: 'very', place: 'riverside', action: 'play', vehicle: 'bike', code: '752', correct: false },
      { id: 'B', weather: 'very', place: 'library', action: 'borrow', vehicle: 'ebike', code: '419', correct: true },
    ],
  },
};
