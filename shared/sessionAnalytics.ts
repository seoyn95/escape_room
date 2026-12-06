import type { GroupId, MissionId, Role, RoomStatus } from './types.js';
import type { TeacherMissionView } from './views.js';
import type { ActionOutcome, StudentAction } from './api.js';

export type EntryEventKind = 'JOIN' | 'LEAVE' | 'REVOKE';

export type ActivityEventKind = EntryEventKind | 'ACTION' | 'START' | 'TEACHER_PASS' | 'TEACHER_ASSIST' | 'ESCAPE' | 'TIMEOUT' | 'END';

export interface ActivityEventView {
  groupId: GroupId;
  role?: Role;
  mission?: MissionId;
  kind: ActivityEventKind;
  elapsedSec: number;
  action?: StudentAction['type'];
  outcome?: ActionOutcome;
  reason?: string;
}

export interface MissionAnalytics extends Omit<TeacherMissionView, 'hintUsed'> {
  hints: number;
  decodedSec: number | null;
  completedSec: number | null;
}

export interface GroupAnalytics {
  groupId: GroupId;
  status: RoomStatus;
  joins: Record<Role, number>;
  connections: Record<Role, { joined: boolean; online: boolean; lastSeenAgoSec: number | null }>;
  started: boolean;
  startDelaySec: number | null;
  escapeSec: number | null;
  keys: number;
  missions: Record<MissionId, MissionAnalytics>;
}

export interface SessionAnalytics {
  sessionRef: string;
  durationSec: number;
  joinedDevices: number;
  joinedDevicesPartial: boolean;
  onlineDevices: number;
  groups: GroupAnalytics[];
  events: ActivityEventView[];
  eventsPartial: boolean;
}
