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


export interface PassRequestView {
  id: string;
  requester: Role;
  expiresAt: number;
}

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

export interface PuzzleStatus {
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


export interface TeacherSlotView {
  joined: boolean;
  ready: boolean;
  online: boolean;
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
