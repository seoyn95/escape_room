// 게임에서 쓰는 기본 이름표(타입). 화면과 서버가 같이 쓴다.
import type { GROUP_IDS, MISSION_IDS, OBJECT_IDS, RECORD_IDS, ROLES, VERBS } from './constants';

export type Role = (typeof ROLES)[number];
export type GroupId = (typeof GROUP_IDS)[number];
export type MissionId = (typeof MISSION_IDS)[number];
export type ObjectId = (typeof OBJECT_IDS)[number];
export type Verb = (typeof VERBS)[number];
export type RecordId = (typeof RECORD_IDS)[number];

export type SessionStatus = 'LOBBY' | 'RUNNING' | 'ENDED';
export type RoomStatus = 'LOBBY' | 'ACTIVE' | 'SUCCESS' | 'TIMEOUT' | 'ENDED';
export type MissionStatus = 'NOT_REACHED' | 'IN_PROGRESS' | 'SOLVED' | 'PASSED';
export type Phase = 'WAITING' | 'PUZZLE' | 'LOCK' | 'TERMINAL';
export type EndReason = 'TIMEOUT' | 'TEACHER';

export type PlaceId = 'park' | 'library' | 'riverside';
export type ActionId = 'soccer' | 'borrow' | 'play';
export type VehicleId = 'bike' | 'ebike' | 'bus' | 'subway';
export type TokenId = PlaceId | ActionId | VehicleId;
export type WeatherLevel = 'normal' | 'very';

export type PassReason = 'technical_issue' | 'time_management';
