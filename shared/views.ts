// 서버가 화면에 보내 주는 정보의 모양. 역할마다 볼 수 있는 것만 담긴다 (명세 13.4절).
import type {
  EndReason,
  GroupId,
  MissionId,
  MissionStatus,
  ObjectId,
  Phase,
  PlaceId,
  RecordId,
  Role,
  RoomStatus,
  SessionStatus,
  TokenId,
  Verb,
  VehicleId,
  WeatherLevel,
} from './types';
import type { Sentence } from './vocabulary';

// ---------- 학생 화면 ----------

export interface PassRequestView {
  id: string;
  requester: Role;
  expiresAt: number;
}

/** 모둠 두 역할이 똑같이 보는 정보 */
export interface RoomSharedView {
  revision: number;
  status: RoomStatus;
  phase: Phase;
  mission: MissionId | null;
  keys: number;
  passUsed: boolean;
  startAt: number | null;
  deadlineAt: number | null;
  progress: Record<MissionId, MissionStatus>;
  joined: Record<Role, boolean>;
  ready: Record<Role, boolean>;
  online: Record<Role, boolean>;
  passRequest: PassRequestView | null;
  endReason: EndReason | null;
}

export type ObjectResult = { kind: 'none' } | { kind: 'clue'; token: TokenId } | { kind: 'chest' };

export interface ObjectView {
  id: ObjectId;
  examined: boolean;
  result: ObjectResult | null;
}

export interface CandidateView {
  id: TokenId;
  /** 힌트를 연 뒤에만 채워진다 */
  category: 'place' | 'action' | null;
}

export interface LedgerRecordView {
  id: RecordId;
  weather: WeatherLevel;
  place: PlaceId;
  vehicle: VehicleId;
  code: string;
}

export interface MessageView {
  topic: 'weather' | 'promise' | 'move';
  sentence: Sentence;
}

/** 문제를 푸는 쪽이 공통으로 갖는 정보 */
export interface PuzzleStatus {
  /** 상대가 준비를 마쳐 제출할 수 있는가 */
  gateOpen: boolean;
  attempts: number;
  hintAvailable: boolean;
  hint: string | null;
}

export type RoleView =
  | { screen: 'WAITING' }
  | { screen: 'M1_EXPLORE'; objects: ObjectView[]; cluesFound: number }
  | ({ screen: 'M1_BUILD'; candidates: CandidateView[]; cluesFound: number } & PuzzleStatus)
  | { screen: 'M2_RECORD'; opened: boolean; vehicles: VehicleId[] | null }
  | ({ screen: 'M2_PANEL' } & PuzzleStatus)
  | { screen: 'M3_MESSAGES'; opened: boolean; messages: MessageView[] | null }
  | ({ screen: 'M3_LEDGER'; records: LedgerRecordView[] } & PuzzleStatus)
  | { screen: 'LOCK'; mission: MissionId; attempts: number; hintAvailable: boolean; hint: string | null }
  | { screen: 'RELAY'; mission: MissionId; code: string; solved: RelaySolved }
  | { screen: 'RESULT'; review: ReviewSentence[] };

export type RelaySolved =
  | { kind: 'M1'; sentence: Sentence }
  | { kind: 'M2'; phrases: { vehicle: VehicleId; verb: Verb }[] }
  | { kind: 'M3'; recordId: RecordId; record: LedgerRecordView };

export interface ReviewSentence {
  sentence: Sentence;
  /** 이 문장이 나온 미션과 그 미션의 결과 */
  mission: MissionId;
  missionStatus: MissionStatus;
}

export interface Membership {
  groupId: GroupId;
  role: Role;
  epoch: number;
}

export interface StudentState {
  sessionId: string;
  title: string;
  sessionStatus: SessionStatus;
  me: Membership | null;
  room: RoomSharedView | null;
  view: RoleView | null;
}

export interface EntryState {
  sessionId: string;
  title: string;
  sessionStatus: SessionStatus;
  timeOver: boolean;
  groups: { groupId: GroupId; status: RoomStatus; taken: Record<Role, boolean> }[];
  me: Membership | null;
}

// ---------- 교사 화면 ----------

export interface TeacherSlotView {
  joined: boolean;
  ready: boolean;
  online: boolean;
  /** 마지막 신호 뒤 지난 초. 한 번도 신호가 없었으면 null (명세 26.5절) */
  lastSeenAgoSec: number | null;
}

export interface TeacherMissionView {
  status: MissionStatus;
  puzzleAttempts: number;
  lockAttempts: number;
  hintUsed: boolean;
  assisted: boolean;
  passedBy: 'STUDENTS' | 'TEACHER' | null;
}

export interface TeacherAnswerView {
  m1: { sentence: Sentence; clueObjects: ObjectId[]; code: string };
  m2: { phrases: { vehicle: VehicleId; verb: Verb }[]; code: string };
  m3: { correctRecord: RecordId; code: string };
}

export interface TeacherRoomView {
  groupId: GroupId;
  status: RoomStatus;
  phase: Phase;
  mission: MissionId | null;
  keys: number;
  passUsed: boolean;
  passPending: boolean;
  endReason: EndReason | null;
  slots: Record<Role, TeacherSlotView>;
  missions: Record<MissionId, TeacherMissionView>;
  /** 서버가 실제로 아는 진행 정보 (명세 10.0절, 26.5절) */
  cluesFound: number;
  recordOpened: boolean;
  messagesOpened: boolean;
  answers: TeacherAnswerView;
}

export interface TeacherSessionView {
  sessionId: string;
  title: string;
  status: SessionStatus;
  groupCount: number;
  durationSec: number;
  createdAt: number;
  startAt: number | null;
  deadlineAt: number | null;
  endedAt: number | null;
  expiresAt: number;
  rooms: TeacherRoomView[];
}

export interface SessionListItem {
  sessionId: string;
  title: string;
  createdAt: number;
}
