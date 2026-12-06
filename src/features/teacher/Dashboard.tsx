import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ApiResponse } from '../../../shared/api';
import { groupNumber } from '../../../shared/constants';
import type { GroupId, Role } from '../../../shared/types';
import type { TeacherRoomView, TeacherSessionView } from '../../../shared/views';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { formatSeconds, useCountdown } from '../../hooks/useCountdown';
import { copyText } from '../../lib/clipboard';
import { teacherApi } from '../../lib/teacherApi';
import { ActivityReport } from './ActivityReport';
import { GroupCard, type GroupCommands } from './GroupCard';
import { GroupDetail } from './GroupDetail';
import { JoinQr, joinUrl } from './JoinQr';
import { MissionTable } from './MissionTable';
import { NeedsPanel } from './NeedsPanel';
import { ConfirmModal, PassReasonModal } from './TeacherModals';
import { StatCard, TeacherShell } from './TeacherShell';
import styles from './Teacher.module.css';

type Dialog =
  | { kind: 'pass'; room: TeacherRoomView }
  | { kind: 'confirm'; title: string; lines: string[]; confirmLabel: string; danger?: boolean; work: () => Promise<ApiResponse<unknown>>; done: string; after?: () => void };

const MISSION_LABEL = { M1: '미션 1 편지', M2: '미션 2 제어실', M3: '미션 3 기록' } as const;

export function Dashboard({ session, refresh }: { session: TeacherSessionView; refresh: () => Promise<void> }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [detailId, setDetailId] = useState<GroupId | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const remaining = useCountdown(session.status === 'RUNNING' ? session.deadlineAt : null);
  const timeOver = remaining === 0;
  const sid = session.sessionId;

  const run = async (work: () => Promise<ApiResponse<unknown>>, doneText: string) => {
    setBusy(true);
    setMessage(null);
    const result = await work();
    setBusy(false);
    setMessage(result.ok ? { tone: 'success', text: doneText } : { tone: 'error', text: result.error.message });
    await refresh();
    return result;
  };

  const commandsFor = (room: TeacherRoomView): GroupCommands => {
    const label = `${groupNumber(room.groupId)}모둠`;
    return {
      startGroup: () => run(() => teacherApi.startGroup(sid, room.groupId), `${label}을 시작했어요.`),
      forcePass: () => setDialog({ kind: 'pass', room }),
      assistLock: () =>
        setDialog({
          kind: 'confirm',
          title: `${label} 잠금 지원`,
          lines: ['학생이 정답을 맞힌 것을 확인했나요?', '잠금장치를 대신 열면 열쇠가 지급돼요.', '기록에 "교사 지원"으로 남아요.'],
          confirmLabel: '잠금 열어 주기',
          work: () => teacherApi.assistLock(sid, room.groupId),
          done: `${label} 잠금을 열었어요.`,
        }),
      revoke: (role: Role) =>
        setDialog({
          kind: 'confirm',
          title: `${label} ${role}팀 자리 회수`,
          lines: ['진행 상황(단서, 열쇠, PASS)은 그대로 남아요.', '새 기기로 같은 모둠, 같은 팀에 다시 입장하면 이어서 해요.', '지금 그 자리의 기기는 더 이상 조작할 수 없어요.'],
          confirmLabel: '자리 비우기',
          danger: true,
          work: () => teacherApi.revokeSlot(sid, room.groupId, role),
          done: `${label} ${role}팀 자리를 비웠어요.`,
        }),
      openDetail: () => setDetailId(room.groupId),
    };
  };

  const endSession = () =>
    setDialog({
      kind: 'confirm',
      title: '수업을 종료할까요?',
      lines: ['진행 중인 모둠은 그 자리에서 끝나요.', '이미 성공한 모둠과 모은 열쇠는 그대로 남아요.', '학생 화면은 결과와 복습 화면으로 바뀌어요.'],
      confirmLabel: '수업 종료하기',
      danger: true,
      work: () => teacherApi.endSession(sid),
      done: '수업을 종료했어요.',
    });
  const deleteSession = () =>
    setDialog({
      kind: 'confirm',
      title: '수업 기록을 지울까요?',
      lines: ['이 수업의 학생 기록이 모두 지워져요.', '되돌릴 수 없어요.'],
      confirmLabel: '수업 기록 삭제',
      danger: true,
      work: () => teacherApi.deleteSession(sid),
      done: '삭제했어요.',
      after: () => navigate('/teacher'),
    });
  const copyLink = async () => {
    if (await copyText(joinUrl(sid))) {
      setMessage({ tone: 'success', text: '학생 입장 링크를 복사했어요.' });
    } else {
      setShowQr(true);
      setMessage({ tone: 'error', text: '자동 복사가 차단됐어요. 아래 입장 링크를 길게 누르거나 선택해서 복사해 주세요.' });
    }
  };

  const rooms = session.rooms;
  const slotsTotal = rooms.length * 2;
  const online = rooms.reduce((n, r) => n + (r.slots.A.online ? 1 : 0) + (r.slots.B.online ? 1 : 0), 0);
  const readyRooms = rooms.filter((r) => r.status === 'LOBBY' && r.slots.A.ready && r.slots.B.ready).length;
  const success = rooms.filter((r) => r.status === 'SUCCESS').length;
  const passRooms = rooms.filter((r) => r.passUsed).length;
  const keysTotal = rooms.reduce((n, r) => n + r.keys, 0);
  const detailRoom = detailId ? rooms.find((r) => r.groupId === detailId) ?? null : null;

  const title = detailRoom ? `${groupNumber(detailRoom.groupId)}모둠 상세` : session.status === 'LOBBY' ? '학생 접속 대기' : session.status === 'RUNNING' ? '실시간 관제' : '활동 결과';
  const sub = detailRoom
    ? '연결 상태와 미션 진행, 정답을 확인해요.'
    : session.status === 'LOBBY'
      ? 'A팀과 B팀이 모두 준비를 누르면 그 모둠을 시작할 수 있어요.'
      : session.status === 'RUNNING'
        ? '2초마다 새로 고쳐져요. 접속 표시는 몇 초 늦을 수 있어요.'
        : '모둠별 결과를 보고, 오늘 배운 표현을 반 전체가 함께 읽어요.';

  const right = (
    <>
      {detailRoom ? (
        <Chip color="red">정답이 보여요. 프로젝터에 띄우지 마세요</Chip>
      ) : (
        <Chip color={session.status === 'RUNNING' ? (timeOver ? 'orange' : 'green') : session.status === 'LOBBY' ? 'beige' : 'gray'}>
          {session.status === 'RUNNING' ? (timeOver ? '시간 종료' : '진행 중') : session.status === 'LOBBY' ? '시작 전' : '수업 종료'}
        </Chip>
      )}
      {session.status !== 'ENDED' && (
        <>
          <Button size="small" variant="secondary" aria-expanded={showQr} onClick={() => setShowQr(!showQr)}>
            {showQr ? 'QR 접기' : 'QR 보기'}
          </Button>
          <Button size="small" variant="secondary" onClick={copyLink}>
            링크 복사
          </Button>
          <Button size="small" variant="secondary" onClick={() => window.open(`/present/${sid}`, '_blank')}>
            프로젝터 화면
          </Button>
        </>
      )}
      <Button size="small" variant="secondary" aria-expanded={showAnalysis} onClick={() => setShowAnalysis(!showAnalysis)}>
        {showAnalysis ? '분석 접기' : '활동 및 장애 분석'}
      </Button>
      <Button size="small" variant="secondary" onClick={() => navigate('/teacher')}>
        수업 재시작
      </Button>
      {session.status !== 'ENDED' && (
        <Button size="small" variant="soft-danger" disabled={busy} onClick={endSession}>
          수업 종료
        </Button>
      )}
      {session.status === 'ENDED' && (
        <Button size="small" variant="soft-danger" disabled={busy} onClick={deleteSession}>
          수업 기록 삭제
        </Button>
      )}
    </>
  );

  return (
    <TeacherShell title={title} sub={sub} right={right}>
      {message && <Alert kind={message.tone === 'error' ? 'error' : 'success'}>{message.text}</Alert>}
      {showQr && (
        <div className={styles.qrPanel}>
          <JoinQr sessionId={sid} size={640} />
        </div>
      )}
      {showAnalysis && <ActivityReport key={sid} sessionId={sid} />}

      {detailRoom ? (
        <GroupDetail room={detailRoom} sessionStatus={session.status} commands={commandsFor(detailRoom)} busy={busy} onBack={() => setDetailId(null)} />
      ) : session.status === 'LOBBY' ? (
        <>
          <div className={styles.stats}>
            <StatCard label="준비 완료" value={`${readyRooms} / ${rooms.length} 모둠`} />
            <StatCard label="접속한 기기" value={`${online} / ${slotsTotal} 대`} />
            <StatCard label="제한 시간" value={formatSeconds(session.durationSec)} />
            <section className={`${styles.stat} ${styles.startCard} rise-in`} aria-label="시작">
              <Button wide disabled={busy || readyRooms === 0} onClick={() => run(() => teacherApi.startAll(sid), '준비된 모둠을 시작했어요.')}>
                {readyRooms > 0 ? `준비된 ${readyRooms}모둠 시작` : '준비된 모둠이 없어요'}
              </Button>
              <span className={styles.statNote}>준비가 안 된 모둠은 나중에 그 모둠만 따로 시작할 수 있어요 (남은 시간 동안).</span>
            </section>
          </div>
          <div className={styles.groups}>
            {rooms.map((room) => (
              <GroupCard key={room.groupId} room={room} sessionStatus={session.status} timeOver={timeOver} commands={commandsFor(room)} busy={busy} />
            ))}
          </div>
        </>
      ) : session.status === 'RUNNING' ? (
        <>
          <div className={styles.stats}>
            <StatCard label="남은 시간" value={remaining !== null ? formatSeconds(remaining) : '-'} note={timeOver ? '시간이 끝났어요. 수업 종료를 눌러 정리해요.' : undefined} />
            <StatCard label="탈출 성공" value={`${success} / ${rooms.length} 모둠`} />
            <StatCard label="접속한 기기" value={`${online} / ${slotsTotal} 대`} />
            <StatCard label="PASS 쓴 모둠" value={`${passRooms} 모둠`} />
          </div>
          <div className={styles.groups}>
            {rooms.map((room) => (
              <GroupCard key={room.groupId} room={room} sessionStatus={session.status} timeOver={timeOver} commands={commandsFor(room)} busy={busy} />
            ))}
          </div>
          <div className={styles.twoCols}>
            <MissionTable rooms={rooms} title="모둠별 미션 진행" />
            <NeedsPanel session={session} onOpen={setDetailId} />
          </div>
        </>
      ) : (
        <>
          <div className={styles.stats}>
            <StatCard label="탈출 성공" value={`${success} / ${rooms.length} 모둠`} />
            <StatCard label="모은 열쇠" value={`${keysTotal} / ${rooms.length * 2} 개`} />
            <StatCard label="PASS 쓴 모둠" value={`${passRooms} 모둠`} />
            <StatCard label="활동 시간" value={formatSeconds(session.durationSec)} />
          </div>
          <div className={styles.twoCols}>
            <div className={styles.column}>
              <MissionTable rooms={rooms} title="모둠별 결과" />
              <p className={styles.muted}>교사 지표는 협동 문제 해결 결과예요. 학생 개인의 중국어 성취를 뜻하지 않아요.</p>
              <section className={`${styles.panel} rise-in`} aria-label="학생 기록 보관">
                <h2 className={styles.panelTitle}>학생 기록 보관</h2>
                <p>수업 기록은 만든 날로부터 7일 뒤 자동으로 지워져요. 지금 바로 지우려면 오른쪽 위 "수업 기록 삭제"를 눌러요.</p>
              </section>
            </div>
            <ReviewPanel />
          </div>
        </>
      )}

      {dialog?.kind === 'pass' && (
        <PassReasonModal
          groupLabel={`${groupNumber(dialog.room.groupId)}모둠`}
          missionLabel={dialog.room.mission ? MISSION_LABEL[dialog.room.mission] : ''}
          onCancel={() => setDialog(null)}
          onPick={(reason) => {
            const room = dialog.room;
            setDialog(null);
            void run(() => teacherApi.forcePass(sid, room.groupId, reason), `${groupNumber(room.groupId)}모둠 교사 PASS를 했어요.`);
          }}
        />
      )}
      {dialog?.kind === 'confirm' && (
        <ConfirmModal
          title={dialog.title}
          lines={dialog.lines}
          confirmLabel={dialog.confirmLabel}
          danger={dialog.danger}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            const d = dialog;
            setDialog(null);
            const result = await run(d.work, d.done);
            if (result.ok) d.after?.();
          }}
        />
      )}
    </TeacherShell>
  );
}

function ReviewPanel() {
  const groups = [
    { title: '이동 목적: 去 + 장소 + 할 일', items: [['我们去公园踢足球。', 'Wǒmen qù gōngyuán tī zúqiú.'], ['我们去图书馆借书。', 'Wǒmen qù túshūguǎn jiè shū.']] },
    { title: '이동 제안: 骑/坐 + 교통수단 + 去吧', items: [['我们骑自行车去吧。', 'Wǒmen qí zìxíngchē qù ba.'], ['我们坐地铁去吧。', 'Wǒmen zuò dìtiě qù ba.']] },
  ];
  return (
    <section className={`${styles.panel} rise-in`} aria-label="오늘의 표현 복습">
      <h2 className={styles.panelTitle}>오늘의 표현 복습</h2>
      {groups.map((g) => (
        <div key={g.title} className={styles.answer}>
          <Chip color="beige">{g.title}</Chip>
          {g.items.map(([hz, py]) => (
            <span key={hz} className={styles.reviewLine}>
              <span lang="zh-Hans" className={styles.answerZh}>
                {hz}
              </span>
              <span className={styles.muted}>{py}</span>
            </span>
          ))}
        </div>
      ))}
    </section>
  );
}
