# 숲속 비밀의 방 (중국어 협동 미니 방탈출)

9과 2차시 수업용 웹앱. `mini_escape_room_spec.md`(통합 기능, 화면 명세서)를 따라 만들었다.
모둠마다 기기 2대(A팀, B팀)가 서로 다른 단서를 보고, 중국어로 말해 주며 문제 3개 중 2개를 풀면 탈출한다.

- 화면: React + TypeScript + Vite
- 서버: Vercel 서버 함수 (`api/` 폴더)
- 저장소: Upstash Redis (Vercel 대시보드 Storage에서 연결, 무료 플랜)

---

## 1. 폴더 구조

```text
escape-room/
├─ api/                      Vercel 서버 함수 입구 (파일 2개뿐)
│  ├─ student.ts             POST /api/student  학생 요청
│  └─ teacher.ts             POST /api/teacher  교사 요청
├─ server/                   서버 전용 코드. src(화면)에서 절대 불러오지 않는다
│  ├─ content/               모둠별 문제와 정답 원본 (명세 11절), 자동 검사
│  ├─ domain/                게임 규칙: 입장, 미션, 비밀번호, PASS, 힌트, 시간, 교사 조작
│  │  └─ actions/            학생 행동을 종류별로 나눈 파일 (탐색, 정답, 잠금, PASS, 힌트)
│  ├─ views/                 역할별로 "보여 줘도 되는 것만" 골라 화면 정보를 만든다
│  ├─ db/                    저장소 (개발용 메모리, 배포용 Upstash) 와 수업 문서 읽기/쓰기
│  ├─ auth/                  학생 익명 토큰, 교사 비밀번호 로그인
│  ├─ handlers/              요청 종류별 처리 (student/, teacher/)
│  └─ http/                  요청 읽기, 형식 검사, 응답 만들기, 라우터
├─ shared/                   화면과 서버가 같이 쓰는 타입, 어휘 사전 (정답 없음)
├─ src/                      학생, 교사 화면
│  ├─ app/                   주소별 화면 연결
│  ├─ screens/               페이지 (입장, 게임, 교사 홈, 관제, 프로젝터)
│  ├─ features/              기능별 화면 부품
│  │  ├─ entry/              S-01 입장, S-02 준비 대기
│  │  ├─ game/               상단 정보판, 화면 고르기, 힌트, 전환 연출
│  │  ├─ mission1/           S-03 방 탐색, S-04 편지 복원
│  │  ├─ mission2/           S-07 이동 기록, S-08 제어 장치
│  │  ├─ mission3/           S-09 메시지 수신, S-10 장부
│  │  ├─ lock/               S-05 비밀번호 입력, S-06 비밀번호 전달
│  │  ├─ pass/               S-11 PASS 요청과 동의
│  │  ├─ result/             S-13 성공, S-14 활동 종료
│  │  └─ teacher/            S-16 로그인과 수업 만들기, S-17 QR, S-18 관제판
│  ├─ components/            공통 부품 (버튼, 중국어 표시, 키패드, 팝업 등)
│  ├─ hooks/                 1초마다 상태 가져오기, 타이머, 행동 보내기
│  ├─ lib/                   서버 요청 함수, 기기 토큰, 서버 시계
│  ├─ content/               화면 이름표와 아이콘, 방 그림 속 사물 위치
│  └─ styles/                색깔 토큰(tokens.css), 공통 스타일
├─ tests/                    자동 테스트 (규칙, 정보 공개, 서버 요청, 폴더 경계)
└─ scripts/                  개발 서버 연결, 서버 실행 확인, 번들 검사
```

### 피그마 디자인이 오면 고칠 곳

게임 동작 코드는 건드리지 않고 아래 파일만 바꾸면 된다.

| 바꿀 것 | 파일 |
|---|---|
| 색깔, 글자 크기, 모서리 | `src/styles/tokens.css` |
| 사물, 교통수단 아이콘을 그림으로 | `src/content/labels.ts` |
| 방 그림 위 사물 버튼 위치 | `src/content/roomLayout.ts` (숫자 % 만 수정) |
| 방 배경 그림 | `src/features/mission1/RoomExplore.module.css` 의 `.room` |
| 각 화면 모양 | 해당 `features/*/*.module.css` |

---

## 2. 내 컴퓨터에서 실행

```bash
npm install
npm run dev        # http://localhost:5173 (포트가 사용 중이면 npm run dev -- --port 5180)
```

- 교사 화면: `/teacher` (개발용 기본 비밀번호 `teacher1234`, 배포 환경에서는 쓰이지 않음)
- 저장소 설정이 없으면 메모리 저장소를 쓴다. 개발 서버를 끄면 수업 기록이 사라진다.
- 한 컴퓨터에서 A팀, B팀을 같이 시험하려면 한쪽은 `http://localhost:5173`, 다른 쪽은 `http://127.0.0.1:5173` 으로 연다 (브라우저 저장소가 달라 다른 기기로 인식됨). 시크릿 창을 써도 된다.

## 3. 검사 명령

| 명령 | 하는 일 |
|---|---|
| `npm run typecheck` | 타입 검사 |
| `npm test` | 자동 테스트 97개 (게임 규칙, 정보 누출, 동시 요청, 폴더 경계, 가운뎃점 금지) |
| `npm run check:server` | 서버 코드를 JavaScript로 바꿔 Node.js에서 실제로 실행해 본다 |
| `npm run build` | 배포용 화면 파일 만들기 |
| `npm run check:bundle` | 화면 파일에 서버 정답 데이터가 섞이지 않았는지 검사 |
| `npm run check` | 위 전부를 차례대로 |

---

## 4. 배포 (Vercel 무료 플랜 + Upstash Redis 무료)

1. 이 폴더를 GitHub 저장소에 올리고, Vercel에서 **Add New > Project** 로 가져온다.
   - Root Directory: `escape-room` (저장소 최상위가 이 폴더가 아니라면)
   - Framework Preset: Vite (vercel.json에 이미 지정)
2. Vercel 프로젝트의 **Storage** 탭 > **Create Database** > **Upstash for Redis** 를 고르고 이 프로젝트에 연결한다.
   - 지역은 한국과 가까운 곳(도쿄 등)을 고른다.
   - 연결하면 `KV_REST_API_URL`, `KV_REST_API_TOKEN` 환경변수가 자동으로 들어간다.
3. **Settings > Environment Variables** 에 `TEACHER_PASSWORD` 를 추가한다 (학생이 추측하기 어려운 값).
4. **Settings > Functions** 에서 함수 지역을 저장소와 가까운 곳으로 맞춘다.
5. 다시 배포(Redeploy)한 뒤 Production 주소로 `/teacher` 에 들어가 수업을 만들어 본다.
6. 휴대폰 2대로 QR 입장부터 성공까지 한 번 끝까지 해 본다 (명세 18.1절).

무료 한도 참고 (2026-12 확인): Vercel Hobby 서버 함수 호출 월 10만 회, Upstash 무료 월 50만 명령.
학생 기기는 1초마다 상태를 묻기 때문에 수업 한 번(기기 9대, 6분)에 약 4천~5천 회를 쓴다.
화면이 꺼져 있거나 게임이 끝나면 묻는 간격을 늘리거나 멈춘다.

---

## 5. 명세와 다르게 구현한 부분

명세 22.1절 4번("다른 백엔드를 선택하더라도 서버 권위, 접근 권한, 원자적 전이 계약을 유지한다")에 따라 바꿨다.

| 명세 기본값 | 실제 구현 | 이유 |
|---|---|---|
| Firebase RTDB 실시간 구독 | Upstash Redis + 1초 간격 상태 조회 | Vercel 계정 하나로 운영, 코드 단순화. 반영 지연은 최대 약 1초 |
| Firebase 익명 인증 | 기기가 만든 무작위 토큰을 서버가 해시해 학생 번호로 사용 | 별도 인증 서비스 없이 같은 효과 |
| Firebase 교사 계정 | 환경변수 비밀번호 + 서버 서명 토큰(12시간) | 교사 한 명 운영 |
| RTDB 보안 규칙 | 학생은 DB에 직접 접근하지 않음. 서버가 역할별 정보만 골라 보냄 | 규칙 실수로 정답이 새는 위험이 없음 |
| 모둠 단위 transaction | 수업 하나를 문서 하나로 저장, "읽은 뒤 바뀌지 않았을 때만 쓰기" 후 재시도 | 모둠 최대 5개라 충분하고 코드가 단순 |
| 여러 REST 주소 (15.2절) | `/api/student`, `/api/teacher` 두 주소 + 요청 본문의 `op` | 명세 15.2절이 허용한 단일 진입점 방식 |
| expectedRevision 불일치 시 STALE_STATE | 같은 미션 안에서는 revision이 달라도 허용 (미래 revision만 거절) | 명세 14.5절이 허용한 예외. 두 기기가 동시에 움직이는 협동 게임에서 불필요한 재시도를 줄임. 미션이 바뀌면 MISSION_MISMATCH로 거절 |
| 입장, 준비, 교사 조작의 requestId 기록 | 같은 요청을 다시 보내도 결과가 같도록 규칙 자체를 만듦 | 게임 행동(정답, 비밀번호, PASS)은 requestId로 중복 처리 방지 |
| MP3 음성 버튼 | 음원 파일이 없어 버튼을 숨김 | 명세 20.5절 P1 규정 |
| 비밀번호 | 명세 11절 고정 값 사용 | 종이 대체 카드와 같은 번호를 쓰기 위해 |

## 6. 아직 직접 확인해야 하는 것

- Vercel 첫 배포와 Upstash 연결 (계정이 필요해 개발 중에는 실행하지 못함. 서버 코드는 Node.js 실행 확인까지 통과)
- iOS Safari, Android Chrome 실기기, 학교 와이파이 (명세 18.1절)
- 실제 학생 4분 안에 풀 수 있는지 리허설
- 종이 대체 카드와 교사용 정답표 인쇄 (정답은 관제판 "정답 보기"에서 확인)
