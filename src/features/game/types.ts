import type { RoleView, RoomSharedView, StudentState } from '../../../shared/views';
import type { SendAction } from '../../hooks/useGameActions';

export type ViewOf<S extends RoleView['screen']> = Extract<RoleView, { screen: S }>;

export interface ScreenProps<S extends RoleView['screen']> {
  view: ViewOf<S>;
  room: RoomSharedView;
  state: StudentState;
  send: SendAction;
}
