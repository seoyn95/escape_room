import { useEffect, useRef, useState } from 'react';
import { groupNumber, MISSION_IDS, ROLES } from '../../../shared/constants';
import type { ApiResponse } from '../../../shared/api';
import type { SessionAnalytics } from '../../../shared/sessionAnalytics';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { teacherApi } from '../../lib/teacherApi';
import { ACTION_LABELS, EVENT_LABELS, GROUP_STATUS, OUTCOME_LABELS, connectionLabel, eventCsv, eventReason, groupCsv, saveActivityFile } from './activityExport';
import reportCss from './activityReport.css?inline';
import './activityReport.css';
import styles from './Teacher.module.css';

export function ActivityReport({ sessionId }: { sessionId: string }) {
  const [result, setResult] = useState<ApiResponse<SessionAnalytics> | null>(null);
  const [refresh, setRefresh] = useState(0);
  const report = useRef<HTMLElement>(null);

  useEffect(() => {
    let current = true;
    void teacherApi.analytics(sessionId).then((response) => { if (current) setResult(response); });
    return () => { current = false; };
  }, [sessionId, refresh]);

  const analysis = result?.ok ? result.data : null;
  const downloadHtml = () => {
    if (!report.current || !analysis) return;
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>방탈출 활동 및 장애 분석</title><style>${reportCss}</style></head><body>${report.current.outerHTML}</body></html>`;
    saveActivityFile(`방탈출-분석-${analysis.sessionRef}.html`, html, 'text/html;charset=utf-8');
  };

  return (
    <section id="teacher-activity-analysis" className={styles.panel} aria-label="활동 및 장애 분석">
      <div className={styles.actions}>
        <Button size="small" variant="secondary" disabled={!result} onClick={() => { setResult(null); setRefresh((value) => value + 1); }}>
          분석 새로 불러오기
        </Button>
        {analysis && (
          <>
            <Button size="small" onClick={downloadHtml}>HTML 저장</Button>
            <Button size="small" variant="secondary" onClick={() => saveActivityFile(`모둠별-분석-${analysis.sessionRef}.csv`, groupCsv(analysis), 'text/csv;charset=utf-8')}>모둠별 CSV</Button>
            <Button size="small" variant="secondary" onClick={() => saveActivityFile(`이벤트-로그-${analysis.sessionRef}.csv`, eventCsv(analysis), 'text/csv;charset=utf-8')}>이벤트 로그 CSV</Button>
          </>
        )}
      </div>
      {!result && <p role="status">활동 기록을 불러오는 중이에요.</p>}
      {result && !result.ok && (
        <Alert kind="error">
          {result.error.message}
          {result.error.traceId && <p>오류 추적 번호 {result.error.traceId}</p>}
        </Alert>
      )}
      {analysis && result?.ok && (
        <article className="activityReport" ref={report}>
          <header>
            <h2>방탈출 활동 및 장애 분석</h2>
            <p>수업 참조 <code>{analysis.sessionRef}</code> / 조회 {new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Seoul' }).format(result.serverNow)} (한국 시간)</p>
          </header>
          <ReportContent analysis={analysis} />
        </article>
      )}
    </section>
  );
}

function ReportContent({ analysis }: { analysis: SessionAnalytics }) {
  const { groups, events } = analysis;
  const started = groups.filter((group) => group.started).length;
  const escaped = groups.filter((group) => group.status === 'SUCCESS').length;
  const timedOut = groups.filter((group) => group.status === 'TIMEOUT').length;
  const joinCount = groups.reduce((count, group) => count + group.joins.A + group.joins.B, 0);
  const wrong = events.filter((event) => event.outcome === 'WRONG').length;
  const metrics = [
    ['누적 입장 기기', `${analysis.joinedDevices}대${analysis.joinedDevicesPartial ? ' 이상' : ''}`],
    ['조회 시 접속 기기', `${analysis.onlineDevices}대`],
    ['자리 배정 건수', `${joinCount}건`],
    ['제한 시간', `${analysis.durationSec}초`],
    ['시작 모둠', `${started}/${groups.length}`],
    ['탈출 성공 모둠', `${escaped}개`],
    ['시간 종료 모둠', `${timedOut}개`],
    ['로그에 기록된 오답', `${wrong}건`],
  ];

  return (
    <>
      <dl className="activity-metrics">
        {metrics.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <p>누적 입장은 이 수업에서 자리를 받은 브라우저 기기를 한 번씩 셉니다. 같은 화면을 함께 쓴 학생은 한 기기로 집계돼요. 자리 배정 건수에는 재입장이 포함돼요.</p>
      {(analysis.eventsPartial || analysis.joinedDevicesPartial) && <p className="activity-note">기능 추가 전의 수업이나 오래된 이력은 일부 시각 또는 기기 수가 빠질 수 있어요.</p>}

      <h3>조회 시 접속 진단</h3>
      <div className="activity-scroll">
        <table aria-label="조회 시 접속 진단">
          <thead><tr><th>모둠과 팀</th><th>현재 상태</th><th>마지막 신호 경과</th></tr></thead>
          <tbody>{groups.flatMap((group) => ROLES.map((role) => {
            const connection = group.connections[role];
            return <tr key={`${group.groupId}-${role}`}>
              <th scope="row">{groupNumber(group.groupId)}모둠 {role}팀</th>
              <td>{connectionLabel(connection)}</td><td>{timeLabel(connection.lastSeenAgoSec)}</td>
            </tr>;
          }))}</tbody>
        </table>
      </div>

      <h3>모둠별 진행</h3>
      <div className="activity-scroll">
        <table aria-label="모둠별 진행">
          <thead><tr><th>모둠</th><th>최종 상태</th><th>A팀 입장</th><th>B팀 입장</th><th>시작 지연</th><th>탈출 소요</th><th>열쇠</th></tr></thead>
          <tbody>{groups.map((group) => (
            <tr key={group.groupId}>
              <th scope="row">{groupNumber(group.groupId)}모둠</th><td>{GROUP_STATUS[group.status]}</td>
              <td>{group.joins.A}</td><td>{group.joins.B}</td><td>{timeLabel(group.startDelaySec)}</td><td>{timeLabel(group.escapeSec)}</td><td>{group.keys}/2</td>
            </tr>
          ))}</tbody>
        </table>
      </div>

      <h3>미션별 진행과 오답</h3>
      <div className="activity-scroll">
        <table aria-label="미션별 진행과 오답">
          <thead><tr><th>미션</th><th>진입 모둠</th><th>해결 모둠</th><th>문제 오답</th><th>암호 오답</th><th>힌트</th><th>학생 PASS</th><th>교사 PASS</th><th>교사 잠금 지원</th></tr></thead>
          <tbody>{MISSION_IDS.map((id) => {
            const missions = groups.map((group) => group.missions[id]);
            const total = (key: 'puzzleAttempts' | 'lockAttempts' | 'hints') => missions.reduce((sum, mission) => sum + mission[key], 0);
            return <tr key={id}>
              <th scope="row">{id}</th><td>{missions.filter((m) => m.status !== 'NOT_REACHED').length}</td><td>{missions.filter((m) => m.status === 'SOLVED').length}</td>
              <td>{total('puzzleAttempts')}</td><td>{total('lockAttempts')}</td><td>{total('hints')}</td>
              <td>{missions.filter((m) => m.passedBy === 'STUDENTS').length}</td><td>{missions.filter((m) => m.passedBy === 'TEACHER').length}</td>
              <td>{missions.filter((m) => m.assisted).length}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>

      <h3>이벤트 타임라인</h3>
      <p>수업을 만든 뒤의 경과 시간 순서예요. 입장, 자리 변경, 학생 행동, 교사 지원과 종료 사유를 확인할 수 있어요.</p>
      {events.length === 0 ? <p>아직 기록된 이벤트가 없어요.</p> : (
        <div className="activity-scroll activity-timeline" tabIndex={0} role="region" aria-label="이벤트 타임라인">
          <table aria-label="이벤트 로그">
            <thead><tr><th>경과(초)</th><th>모둠</th><th>팀</th><th>미션</th><th>이벤트</th><th>결과</th><th>사유</th></tr></thead>
            <tbody>{events.map((event, index) => (
              <tr key={index} data-attention={event.reason ? 'true' : undefined}>
                <td>{event.elapsedSec.toFixed(3)}</td><td>{groupNumber(event.groupId)}모둠</td><td>{event.role ?? '—'}</td><td>{event.mission ?? '—'}</td>
                <td>{event.action ? ACTION_LABELS[event.action] : EVENT_LABELS[event.kind]}</td>
                <td>{event.outcome ? OUTCOME_LABELS[event.outcome] : '—'}</td><td>{eventReason(event) || '—'}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      <h3>서버 장애 추적</h3>
      <p>Vercel Runtime Logs에서 <code>escape_room_request_failure</code>와 위 수업 참조 값을 검색하세요. 로그의 <code>reason</code>은 Redis 읽기 또는 쓰기 실패, 설정 누락, 저장 충돌 같은 원인을, <code>traceId</code>는 개별 요청을 찾는 데 쓰여요.</p>
      <p>서비스에 도달하지 못한 오프라인 요청은 브라우저 개발자 도구의 네트워크 탭에서 확인할 수 있어요.</p>
    </>
  );
}

function timeLabel(seconds: number | null): string {
  return seconds === null ? '—' : `${seconds}초`;
}
