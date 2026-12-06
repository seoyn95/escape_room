// 게임 화면 부품들이 받는 공통 입력.
import type { RoleView, RoomSharedView, StudentState } from '../../../shared/views';
import type { SendAction } from '../../hooks/useGameActions';

/** 화면 종류(screen)에 맞는 역할 정보만 골라낸 타입 */
export type ViewOf<S extends RoleView['screen']> = Extract<RoleView, { screen: S }>;

export interface ScreenProps<S extends RoleView['screen']> {
  view: ViewOf<S>;
  room: RoomSharedView;
  state: StudentState;
  send: SendAction;
}
