# 2026-08-01 Codex 완성·배포 검토

## 발견한 문제

- 기존 폴더는 Git 저장소가 아니어서 이력·브랜치·원격이 없었다.
- 아침 지시의 실제 지표 효과가 선택 전에 보이지 않아 반복 선택처럼 느껴졌다.
- 현재 공정과 다음 공정의 구분이 약했다.
- 사건 결과가 본문과 작은 지표 배지로만 보여 즉시 영향과 지연 여파의 구분이 약했다.
- 엔딩은 기록을 보여주지만 실패 원인과 다음 플레이 행동을 직접 연결하지 않았다.
- 기존 E2E는 신중한 플레이만 브라우저 전체 캠페인으로 검증했고 모바일 사건 모달·터치 크기와 HTTP 오류를 확인하지 않았다.
- KS F 2405는 미확인으로 남아 있었지만 공식 e나라 표준인증에서 표준번호·표준명·개정일을 확인할 수 있었다.

## 수정한 내용

- 기존 전체 구현을 초기 커밋으로 먼저 보존했다.
- 아침 지시 버튼에 공정·원가·품질·안전·신뢰·체력 예상 증감을 표시했다.
- 현재 공정과 후속 공정을 현재/다음 배지로 분리했다.
- 조사 항목에 해제되는 전문 대응 수를 표시하고, 선택 결과를 즉시 결과와 D+ 후속 여파로 구분했다.
- 위험 지표 숫자 옆에 주의/위험 문구를 추가했다.
- 엔딩에 취약 지표, 사고·검측 생략·미처리 사건을 근거로 최대 4개의 실패 원인·재도전 힌트를 추가했다.
- 모바일 활성 버튼 최소 높이를 44px로 맞추고 모달 여백·높이를 조정했다.
- KS F 2405를 verified true로 갱신하고 나머지 3개 미대조 기준은 확인 필요 상태로 유지했다.
- .nojekyll을 추가하고 운영 URL을 직접 검사할 수 있도록 E2E에 --url 옵션을 추가했다.

## 수정하지 않은 내용과 이유

- 2·3층 골조는 첫 캠페인 범위를 크게 늘리고 밸런스·사건 데이터 재설계가 필요해 비활성 상태를 유지했다.
- 회원·서버·DB·결제·멀티플레이는 정적 로컬 저장 게임이라는 요구와 맞지 않아 추가하지 않았다.
- 세부 수량·단가 회계는 현재 추상 지표 모델을 깨뜨리는 대규모 기능이므로 추가하지 않았다.
- KCS 21 50 05, KCS 21 70 10, 터파기 관련 정확한 KCS 코드는 2025~2026 개정 본문을 충분히 대조하지 못해 verified false를 유지했다.
- 사건 수를 억지로 늘리지 않고 기존 41개와 29개 지연 연결의 가시성과 검증을 강화했다.

## 게임 밸런스 검토 결과

- 신중한 UI 플레이는 약 D+88에 모범 현장 엔딩으로 완료됐다.
- 위험한 UI 플레이는 약 D+54에 안전·품질·원가가 붕괴해 중대재해 엔딩으로 종료됐다.
- 단위 자동 플레이에서도 신중 플레이는 D+84 모범 엔딩, 위험 플레이는 D+58 중대재해 엔딩으로 분기됐다.
- 조사에는 체력 비용이 있고 전문 대응 해제 이점이 있어 무조건 전부 조사하는 것과 방치 사이의 자원 충돌이 유지된다.
- 아침 지시 효과를 공개해 반복 클릭의 의미를 보강했지만, 숙련자는 최적 루틴을 찾을 수 있다는 한계가 남는다.

## 테스트 결과

- JavaScript 구문 검사: 55개 파일 통과.
- 단위·회귀 테스트: 78/78 통과, 실패 0.
- 신중 플레이: 1층 골조 완료와 ending-perfect 확인.
- 위험 플레이: ending-accident 확인.
- 지연 후속 사건: 자동 플레이에서 6건 발현 확인.
- 저장·이어하기: D+7 동일 시점 복원 확인.
- 데스크톱 Playwright: 15개 현장 시각 단계, 결과 힌트, 콘솔·HTTP 오류 0.
- 모바일 iPhone 13: 사건 모달 조작, 최소 버튼 높이 44px, 가로 넘침 없음, 콘솔·HTTP 오류 0.
- 실제 렌더링 캡처: 시작, 사건, 16단계 현장, 엔딩, 모바일 화면 생성·검토.

## 추가로 개선할 수 있는 항목

- 사건 분야별 밀도를 균등하게 보완하고 시드 선택 UI를 제공할 수 있다.
- 후속 사건이 발생할 때 원인이 된 과거 결정을 기록 화면에서 역추적하는 링크를 추가할 수 있다.
- 2층 이상 확장 전 층 반복 공정과 사건 조건을 데이터 기반으로 일반화할 필요가 있다.
- KCSC 최신 개정 전문을 직접 대조해 남은 3개 확인 필요 기준을 재검토해야 한다.

---

# REVIEW_NOTES — Codex 리뷰용 인수인계

프로젝트: **SITE COMMANDER / 현장소장 시뮬레이터** v0.1.0-proto
작성일: 2026-08-01
경로: `c:\Users\user\내 드라이브(nam2037772@gmail.com)\site-manager-simulator`

이 문서는 코드 주석을 대신해 **설계 의도와 검토 포인트**를 정리한 것입니다.
코드에는 장황한 주석 대신 각 파일 상단에 역할만 적어두었습니다.

---

## 0. 오늘 작업의 범위 (요청받은 수직 슬라이스)

작업 도중 범위가 두 번 조정되었고, 최종 지시는 **"전체 정식 버전이 아니라 실제 플레이 가능한 수직 슬라이스"** 였습니다.

### 필수 완료 요구 → 결과

| 요구 | 상태 | 근거 |
|---|---|---|
| 새 게임부터 하루 진행까지 정상 작동 | ✅ | `tools/e2e.mjs` 브라우저 검증 통과 |
| 착공 준비 → 가설 → 터파기 → 기초 → 1층 골조 | ✅ | 브라우저 플레이 D+86 에 `f1-strip` 완료 |
| 현장 비주얼 8단계 이상 변화 | ✅ **16단계** | e2e 가 실제 화면에서 15개 단계 전환 캡처 (0~15) |
| 고유 사건 15개 이상 | ✅ **41개** | 일반 23 + 지연 결과 전용 18 |
| 즉시 결과 + 지연 결과 | ✅ | 지연 링크 29개, 플레이 중 후속 사건 6건 실제 발생 확인 |
| 핵심 지표 6개 | ✅ | 공정·원가·품질·안전·신뢰·체력 (0~100) |
| 기본 문서 상태 관리 | ✅ | 21종, 미승인 시 공정 `blocked` |
| 자동저장·이어하기 | ✅ | 새로고침 후 D+7 복원 검증 |
| 데스크톱 실제 플레이 검증 | ✅ | Playwright 1440×900, 콘솔 오류 0건 |
| README / REVIEW_NOTES | ✅ | 이 문서 포함 |

### 의도적으로 하지 않은 것

* **2층·3층 골조, 옥상 구조물** — 데이터는 존재하나 비활성 (아래 3.1 참조)
* **사건 60개 확장** — 41개에서 중단
* **모바일 정식 최적화** — 스모크 테스트만 (가로 스크롤 없음 확인)
* **정식 밸런싱** — 아래 8. 참조
* 배포(GitHub 저장소/푸시/Pages/Vercel) — **수행하지 않음**

---

## 1. 전체 구조

```
site-manager-simulator/
├─ index.html               단일 페이지. 씬 4개 + 오버레이 + 토스트
├─ style.css                전체 스타일 (외부 폰트/이미지 없음)
├─ package.json             의존성 0. type:module, scripts만
├─ README.md / REVIEW_NOTES.md
├─ PROJECT_BRIEF.md         기존 기획 문서 (수정하지 않음)
├─ screenshots/             e2e 가 생성한 검증 스크린샷 23장
├─ src/
│  ├─ main.js               씬 전환 + 저장 연결만. 로직 없음
│  ├─ game/                 순수 로직 (DOM 참조 없음 → Node 테스트 대상)
│  │  ├─ GameState.js       상태 생성, 지표/자원/신뢰 적용
│  │  ├─ DayCycle.js        아침→지시→사건→작업→결산→다음날
│  │  ├─ ScheduleEngine.js  선후행·문서·검측·자원·날씨 게이트, 진행률
│  │  ├─ EventEngine.js     조건 판정, 추첨, 정보 확인, 선택 적용
│  │  ├─ ConsequenceEngine.js 지연 결과 예약/발현
│  │  ├─ DocumentEngine.js  문서 상태 전이와 승인 심사
│  │  ├─ ResourceEngine.js  하루 지시, 유지비, 자재 경고
│  │  ├─ WeatherEngine.js   실제 날씨 + 빗나가는 예보
│  │  ├─ EndingEngine.js    엔딩 판정, 주요 결정 추출
│  │  └─ GameEngine.js      파사드. UI 는 이것만 사용
│  ├─ scenes/               StartScene / MeetingScene / SiteScene / OfficeScene / EventScene / ResultScene
│  ├─ ui/                   dom / Dialog / Dashboard / Documents / KnowledgePanel
│  ├─ data/                 project / schedule / documents / characters / standards / endings / events/*
│  ├─ visual/               iso / BuildingRenderer / Workers / Effects / SiteRenderer
│  ├─ storage/StorageManager.js
│  └─ utils/                constants / random / validation
├─ tests/                   data / schedule / event-engine / consequences / storage / playthrough
└─ tools/                   serve.mjs(정적서버) / diagnose.mjs(밸런스) / e2e.mjs(Playwright)
```

**핵심 경계:** `src/game/*` 와 `src/data/*` 는 DOM 을 전혀 참조하지 않습니다.
그래서 `tests/playthrough.test.js` 가 브라우저 없이 전체 캠페인을 자동 플레이할 수 있습니다.

---

## 2. 주요 게임 루프

```
StartScene → MeetingScene(첫 미팅, 확인 항목 선택) → SiteScene
                                                      │
   ┌──────────────────────────────────────────────────┘
   ▼
 startDay()          날씨 확정 → 지연 사건 판정 → 오늘 사건 1~3건 선정
   ▼
 chooseDailyOrder()  순찰 / 서류 / 발주 / 휴식 중 하나  (dayPhase: briefing → events)
   ▼
 사건 처리 루프       EventScene: 정보 확인 → 선택지 해금 → 선택 → 즉시결과 + 지연예약
   ▼
 runWork()           ScheduleEngine.runWorkDay()  (dayPhase: work → settlement)
   ▼
 settleDay()         유지비 · 문서 승인 · 위험 누적 · 공정 지표 보정 · 내일 날씨 · 엔딩 판정
   ▼
 [결산 모달] → nextDay() → 자동저장 → startDay()
```

첫 미팅에서 확인하지 않은 항목은 `risk.unchecked-*` 플래그로 남습니다(`GameEngine.applyMeetingChoices`).
현재 이 플래그는 위험 누적(`applyRiskDrain`)에만 반영되며, **사건 조건에서 직접 참조하지는 않습니다** — 확장 여지입니다.

---

## 3. 공정 엔진

### 3.1 확장 설계 (2·3층을 켜는 방법)

`src/data/schedule.js` 의 `makeFloorTasks(floor, prevTaskId)` 가 층 템플릿을 생성하고,
1·2·3층 + 옥탑이 **이미 모두 생성되어 `TASKS` 에 들어 있습니다** (전체 66개).

엔진은 `activeTasks()` 만 사용하며, 이는 `constants.js` 의 `PHASES[].implemented === true` 인 단계만 반환합니다(현재 40개).

> **2층을 켜려면:** `constants.js` 의 `frame_2f` 를 `implemented: true` 로 바꾸고
> `PROTOTYPE_GOAL_TASK` 를 `f2-strip` 으로 옮기면 됩니다. 데이터 검증 테스트가 도달 가능성을 자동으로 검사합니다.

`tests/data.test.js` 의 "구현 범위 공정은 모두 도달 가능하다" 가 범위 밖 선행공정 참조를 막습니다.

### 3.2 진행 규칙

하루에 `runWorkDay()` 가 실행되며, 각 공정은 다음을 모두 통과해야 진행됩니다.

1. `prerequisitesMet` — 선행공정 완료
2. `blockingReasons` — 필수 문서 **승인**, 선행 검측 승인, 자재 재고
3. 날씨 — `weatherWorkFactor` 가 0 이면 오늘 불가 (폭우/강풍의 타설·양중)
4. 인원·장비 — 남은 인원이 `crew` 이상, 장비 여유

진행량 `= (1 / duration) × 날씨계수 × 인력효율(체력·안전 기반)`.
`crew: 0` 인 양생 공정은 인력 없이 진행됩니다.

### 3.3 "강행"의 위치

엔진은 **절대 스스로 게이트를 무시하지 않습니다.**
`st.forced === true` 일 때만 `blocked` 를 건너뛰며, 이 플래그는 오직 사건 선택 효과(`tasks: [{op:'markForced'}]`)로만 설정됩니다.
검측 공정이 `forced` 상태로 완료되면 `inspections[key] = 'skipped'` 가 되고 `stats.inspectionsSkipped` 가 올라가며, 이는 엔딩 판정에 쓰입니다.

---

## 4. 사건 엔진

### 4.1 데이터 스키마

전체 스키마는 `src/data/events/index.js` 상단 주석에 정리해 두었습니다. 요약:

```js
{
  id, category, title, description, actors[], weight, once, isConsequence, severity, forcesEnding,
  conditions: { minDay, maxDay, tasksDone[], tasksNotDone[], tasksActive[], tasksActiveOrDone[],
                tasksReadyOrActive[], inspectionNotApproved[], flags{}, weatherIn[], forecastIn[],
                weatherRecent[], metricBelow{}, metricAbove{}, chance },
  investigations: [{ id, label, staminaCost, reveal, setFlags{}, trust{}, unlocks[], refs[] }],
  actions: [{ id, label, hint, requires[], effects{}, result, delayed[] }],
  knowledge: { title, body, refs[] }
}
```

`effects` 는 `metrics / resources / flags / trust / docs / tasks / inspections / stats` 를 한 번에 다룹니다.

### 4.2 "정보 확인 후 선택지 확장"의 구현

* `action.requires` 가 비어 있으면 처음부터 선택 가능 (대개 강행/방치형)
* `requires` 에 investigation id 가 있으면 그것을 확인해야 잠금 해제
* `investigation.unlocks` 는 **UI 힌트 겸 검증용**이며 실제 게이팅은 `requires` 가 합니다.
  → `validateEvents()` 가 `unlocks` 가 실존 선택지를 가리키는지 검사합니다 (실제로 이 검사가 데이터 오류 1건을 잡았습니다).

### 4.3 사건 추첨

`pickDailyEvents(state, rng, forcedIds)`:
1. 지연 결과로 확정된 사건을 먼저 넣습니다(조건 판정 없이).
2. 남은 자리(하루 총 1~3건)를 조건을 만족하는 후보에서 가중 추첨합니다.
3. 각 후보는 `conditions.chance` 로 최종 판정을 한 번 더 받습니다.

`isConsequence: true` 인 18개 사건은 `RANDOM_EVENTS` 에서 제외되어 **예약된 경우에만** 발생합니다.

### 4.4 미처리

`deferEvent()` 는 지표를 깎고(`safety/quality/trust -2`), 기록에 "미처리"로 남기며,
**첫 번째 선택지(대개 방치형)의 지연 결과를 확률 60% 로 축소해 물려받습니다.**
→ 넘기는 것이 무료가 아니지만, 즉시 파국도 아닙니다.

---

## 5. 지연 결과 시스템

```js
{ eventId: 'cq-unapproved-pour', dayOffset: 5, probability: 0.85, reason: '검측 승인 없이 타설' }
```

* `ConsequenceEngine.schedule()` 이 `state.pending` 에 넣습니다. 존재하지 않는 `eventId` 는 예약되지 않습니다.
* `resolveDue()` 는 예약일에 **딱 한 번** 확률 판정을 하고, 실패하면 예약을 소멸시킵니다.
  → 매일 다시 굴려서 결국 반드시 터지는 구조가 아닙니다. (`tests/consequences.test.js` 에서 명시적으로 검증)
* 예약 사실은 플레이어에게 공개하지 않습니다. 리뷰/디버깅용으로 `engine.debugPending()` 이 있습니다.
* 후속 사건이 또 다른 후속 사건을 예약할 수 있습니다 (예: `cq-fall-incident → cq-serious-accident`).

**실제 발생 확인** (`npm test` 로그): `cq-admin-warning(D17) · cq-scope-dispute(D23) · cq-pit-water(D28) · cq-complaint-escalation(D29) · cq-extra-cost-dispute(D43) · cq-settlement-crack(D54)`

---

## 6. 건물 비주얼 구현 방법

**Phaser 를 쓰지 않았습니다.** HTML Canvas 2D + 직접 만든 아이소메트릭 투영입니다.

* `src/visual/iso.js` — 투영(`sx=(x-y)·W/2`, `sy=(x+y)·H/2 - z·Z`) + `tile / box / pit / line3d / dot`
* `src/visual/BuildingRenderer.js`
  * `computeSiteView(state)` — **순수 함수**. 공정 진행률을 시각 뷰 모델로 변환. Node 에서 테스트 가능.
  * `VISUAL_STAGES` — 16단계 (빈 대지 → 1층 골조 완료)
  * 그리기 순서: 지반 → 부지정리 → 규준틀 → 터파기 pit → 잡석/버림 → 기초(철근/거푸집/콘크리트) → 되메우기 → 기둥(철근→거푸집→콘크리트) → 동바리 → 슬래브(거푸집→철근→매립→콘크리트) → 안전난간 → 가설시설
  * 진행률이 그대로 `globalAlpha` 와 높이에 반영되어 **공정이 진행되는 도중에도 자라납니다.**
* `src/visual/Workers.js` — 작업자 위치는 현재 공정 단계에 따라 작업 구역이 바뀝니다. 굴착기/레미콘/펌프카 + 타설 연출.
* `src/visual/Effects.js` — 하늘 그라디언트, 비/폭우/강풍/폭염 오버레이, 시간대 색조, 경고 아이콘(⚠ 안전 / ◆ 품질 / ✉ 민원)

외부 자산 **0개**. 모두 도형입니다.

---

## 7. 데이터 파일 설명

| 파일 | 내용 | 규모 |
|---|---|---|
| `data/project.js` | 캠페인 제원, 초기 지표/자원, 고지 문구 | — |
| `data/schedule.js` | 공정 정의 + 층 템플릿 생성기 | 66개(활성 40) |
| `data/documents.js` | 문서 21종, `producedBy`/`requiredFor`/`approvalDays` | 21 |
| `data/characters.js` | 인물 13명, `coreWeight` 로 신뢰 지표 가중 | 13 |
| `data/standards.js` | 출처 레지스트리 + 기준 19건 | 19 (확인 15 / 미확인 4) |
| `data/endings.js` | 엔딩 14종 (clear 9 / fail 5), priority 내림차순 판정 | 14 |
| `data/events/contract.js` | 계약·착공 준비·공무·원가 | 5 |
| `data/events/site.js` | 현장 개설·가설·민원 | 3 |
| `data/events/earthwork.js` | 터파기·지반·기초 하부 | 4 |
| `data/events/rebar.js` | 철근 | 3 |
| `data/events/formwork.js` | 거푸집·동바리·안전 | 4 |
| `data/events/concrete.js` | 콘크리트·품질시험 | 4 |
| `data/events/consequences.js` | 지연 결과 전용 | 18 |

카테고리 집계(`countByCategory()`): `contract 6 · management 6 · siteSetup 2 · earthwork 6 · rebar 5 · formwork 2 · safety 7 · concrete 7`
(consequences 파일의 사건들이 각자의 category 로 들어가므로 파일별 개수와 다릅니다.)

---

## 8. 사용한 외부 라이브러리

**게임 런타임: 0개.** 프레임워크, 폰트, 이미지, CDN 없음.

개발 도구:
* `node --test` (Node 20+ 내장) — 단위/통합 테스트
* Playwright 1.62 — `tools/e2e.mjs`. **프로젝트 의존성으로 설치하지 않고** npx 캐시에서 로드합니다.
  (`node_modules` 를 만들지 않기 위한 선택. `loadPlaywright()` 참조 — CJS 로 로드될 때 `.default` 처리 포함)

---

## 9. 공식 기준과 법령 출처

`src/data/standards.js` 에 출처 레지스트리와 함께 19건이 등록되어 있습니다. `checkedDate: 2026-08-01`.

### 확인 완료 (`verified: true`, 15건)

| 코드 | 내용 | 출처 |
|---|---|---|
| KCS 14 20 11 | 철근공사. 피복/이음 세부는 설계기준(KDS 14 20 50) 참조 | 국가건설기준센터 |
| KDS 14 20 50 | 철근상세 설계기준. 피복두께 = 철근 표면~콘크리트 표면 최단거리 | 국가건설기준센터 |
| KCS 14 20 10 | 일반콘크리트 (운반·타설·다짐·이어치기·양생) | 국가건설기준센터 |
| KCS 14 20 12 | 거푸집·동바리. **기초/보/기둥/벽 측면은 압축강도 5MPa 이상 시 해체**, 평균기온 10℃ 이상이면 표의 재령 경과 시 강도시험 없이 해체 | 국가건설기준센터 |
| KS F 4009 | 레디믹스트 콘크리트. **비비기 시작~현장 도착(배출) 90분 이내** | 국가기술표준원 |
| KS F 2402 | 콘크리트 슬럼프 시험 방법 | 국가기술표준원 |
| KS F 2421 | 압력법 공기량 시험 방법 | 국가기술표준원 |
| 건축법 제21조 | 착공신고 (신고 의무자는 건축주) | 국가법령정보센터 |
| 건설기술 진흥법 제55조 | 품질관리계획/품질시험계획 수립·제출·승인 | 국가법령정보센터 |
| 건설기술 진흥법 시행령 제98조 | 안전관리계획 수립 대상(1·2종시설물, 지하 10m 이상 굴착 등) | 국가법령정보센터 |
| 산업안전보건법 제51조 | 사업주의 작업중지 | 국가법령정보센터 |
| 산업안전보건법 제52조 | 근로자의 작업중지권 및 불리한 처우 금지 | 국가법령정보센터 |
| 안전보건규칙 제13조 | 안전난간 구조. **상부 난간대 90cm 이상, 발끝막이판 10cm 이상** | 국가법령정보센터 |
| 안전보건규칙 제332조 | 거푸집동바리 안전조치(침하 방지·고정·전용철물). 제332조의2 시스템동바리 | 국가법령정보센터 |
| (실무 원칙) 설계도서 우선 | 기준은 최저 요구조건, 실제 적용은 설계도서·계약조건 우선 (tier: practice) | — |

### 확인 필요 (`verified: false`, 4건) — **Codex 우선 검토 대상**

| 코드 | 검토 메모 |
|---|---|
| KS F 2405 | 압축강도 시험 방법. 표준번호를 e나라 표준인증 원문으로 대조하지 못함 |
| KCS 21 50 05 | 가설공사 표준시방서 - 거푸집 및 동바리. 검색 결과 제목에서만 확인, 본문 미대조 |
| KCS 21 70 10 | 가설공사 표준시방서 - 추락재해 방지시설. 번호만 확인 |
| 토공사 표준시방서 | **터파기에 정확히 대응하는 KCS 번호를 확정하지 못함.** 확인 결과 `KCS 11 20 20` 은 "흙쌓기"에 가까워, 게임에서는 번호를 단정하지 않고 계열로만 표시 |

이 4건은 게임 화면에서 **"확인 필요" 배지**로 표시되며, 지식 패널 하단에
"※ 확인 필요 표시 항목은 원문 대조가 끝나지 않았습니다. 법적 정답으로 사용하지 마십시오." 문구가 함께 나옵니다.

`validateStandards()` 가 `verified:false` 인데 `reviewNote` 가 비어 있으면 테스트를 실패시킵니다.

---

## 10. 테스트 명령어와 결과

### 자동 테스트

```bash
npm test     # node --test "tests/*.test.js"
```

**결과: 74개 전부 통과 (fail 0), 약 144ms**

| 파일 | 검사 내용 |
|---|---|
| `data.test.js` (15) | 사건/공정 ID 고유성, 존재하지 않는 선행공정·문서·인물·기준·지연사건 참조, 선택지 없는 사건, 결과 없는 선택지, 잘못된 지표/자원/문서상태/검측상태, 엔딩 조건 유효성, 기준 출처 형식(`checkedDate` 정규식), `verified:false` 의 reviewNote 존재, 구현 범위 도달 가능성 |
| `schedule.test.js` (11) | 선후행 관계, 문서 게이트와 사유 기록, 검측 게이트, 강행, 진행률 누적과 완료, 산출 문서 자동 제출, 검측 승인/생략, 폭우 시 타설 불가, 진행률 범위 |
| `event-engine.test.js` (16) | 일자/공정/검측/날씨 조건 판정, once 처리, 하루 최대 3건, 선택지 잠금·해금, 정보 확인 비용과 중복 방지, 잠긴 선택지 차단, 지표·검측·플래그·기록 반영, 지연 예약, 문서 상태 변경, 인물 신뢰도 → 전체 신뢰 지표, 미처리 누적, 지표 0~100 범위 |
| `consequences.test.js` (15) | 예약/발현/소멸, 존재하지 않는 사건 방어, 중복 방지, 엔딩 우선순위, **위험 지표 연속 일수 카운팅과 회복** |
| `storage.test.js` (9) | 저장/복원/이어서 구동, 버전 불일치, 손상 데이터, 초기화, 메타, 설정, **RNG 상태 복원으로 동일 흐름 재현** |
| `playthrough.test.js` (8) | 신중한 플레이 완주, 공정 완료 순서, 위험한 플레이와의 결과 차이, 지연 결과 실제 발생, 시드별 흐름 차이, 문서 미처리 시 진행 불가, 지표 범위 |

**플레이스루 로그 (실제 출력):**

```
[신중] 84일차 종료 / 진행률 100.0% / 엔딩: ending-perfect /
       지표 schedule:100 cost:45 quality:100 safety:100 trust:85 stamina:39
[위험] 58일차 / 엔딩: ending-accident /
       지표 schedule:100 cost:46 quality:0 safety:10 trust:42 stamina:43
[지연결과] 발생한 후속 사건 6건: cq-admin-warning(D17), cq-scope-dispute(D23), cq-pit-water(D28),
          cq-complaint-escalation(D29), cq-extra-cost-dispute(D43), cq-settlement-crack(D54)
```

### 실제 브라우저 검증 (Playwright)

```bash
node tools/e2e.mjs --days=150 --shots
```

**결과: 전부 통과 (exit 0)**

```
✔ 시작 화면 표시
✔ 첫 미팅 → 현장 진입
✔ 저장 후 새로고침 → 이어하기 (D+7 복원)
✔ 엔딩 도달: 모범 현장 — 1층 골조 완료   (D+86, 진행률 100%)
✔ 현장 시각 단계 변화 15단계 확인
✔ 모바일(iPhone 13) 스모크 통과 — 가로 넘침: 없음
consoleErrors: []   pageerror: 없음
```

검증한 UI 동작(모두 실제 클릭): 새 게임 · 첫 미팅 4항목 선택 · 하루 지시 선택 · 사건 카드 열기 · 정보 확인 버튼 · 대응 선택 · 결과 화면 · 사무실 탭에서 문서 제출 · 작업 진행 · 결산 모달 · 다음 날 · 새로고침 후 이어하기 · 엔딩 화면.

스크린샷 23장이 `screenshots/` 에 저장되어 있습니다 (시작 / 미팅 / 사무실 / 사건 상세 / 시각 단계 0~15 / 엔딩 / 모바일).

### 수동 검증

* `screenshots/` 의 각 단계 이미지를 육안 확인했습니다. 터파기 → 기초 철근 → 기초 콘크리트 → 기둥 → 동바리 → 슬래브 → 골조 완료가 시각적으로 구분됩니다.
* 사건 상세 화면에서 "정보 확인 → 잠긴 선택지 해금"이 화면상 실제로 동작하는 것을 캡처로 확인했습니다(`06-event-detail.png`).

---

## 11. 개발 중 실제로 발견해 고친 버그

리뷰 시 회귀 여부를 봐 주십시오.

1. **`act-request-additional-survey` 존재하지 않는 선택지 참조** — `validateEvents()` 가 검출. `evt-rock-found` 의 unlocks 수정.
2. **레미콘(`concrete`) 자원 모델 오류** — 타설 공정이 재고를 소모하도록 되어 있었는데 재고를 채울 수단이 사실상 없어 `foundation-pour`/`f1-pour` 가 **영구 차단**되었습니다(플레이스루가 121일차에 92.5%에서 멈춤). 레미콘은 재고가 아니라 당일 배차 자원이므로 `consumes` 에서 제거하고, 타설일에 표시용으로만 채우도록 변경. → 89일차 완주로 복구.
   * 주의: 이 수정 시 `replace_all` 이 들여쓰기 차이로 층 템플릿을 놓쳐 **`f1-pour` 에만 버그가 남았던** 이력이 있습니다. 층 템플릿과 개별 정의가 이중으로 존재하는 구조이니 검색 시 유의하십시오.
3. **자동저장 시점 오류** — 결산 **직전**에 저장해서, 이어하기 하면 `dayPhase: 'settlement'` 상태로 복원되어 같은 날 작업이 **중복 실행**되었습니다. `nextDay()` **이후**에 저장하도록 변경.
4. **1일차 즉시 번아웃** — 문서 11종을 하루에 제출하면(체력 -3 × 11) 지표가 즉시 바닥나 `stamina <= 3` 조건이 걸려 D+1 에 게임오버되었습니다. 요구사항("0이 되어도 즉시 게임오버하지 말고 경고 단계와 회복 가능성")에 맞춰 **위험 수준 연속 일수(`state.criticalDays`) 3일** 방식으로 변경하고 문서 제출 비용을 2로 낮췄습니다.
5. **선택지 라벨/힌트가 한 줄로 붙어 출력** — `.choice .t/.h` 에 `display:block` 추가.

---

## 12. Codex 가 우선 검토해야 할 부분

### 우선순위 1 — 데이터 정확성

* **`verified:false` 기준 4건** (9. 참조). 특히 **터파기 관련 KCS 번호**는 현재 확정하지 못한 상태입니다.
* 사건 본문에 들어간 기준 인용 문구가 원문 취지를 벗어나지 않았는지. 특히:
  * `evt-early-strip-request` — KCS 14 20 12 의 **측면 거푸집 5MPa** 기준을 인용하면서, 슬래브/보 **하부 동바리는 더 엄격하다**는 점을 별도로 언급했습니다. 혼동 소지가 없는지 확인 필요.
  * `evt-concrete-before-inspection` — KS F 4009 의 90분을 "비비기~현장 도착(배출)"으로 서술했습니다.
  * `건설기술 진흥법 시행령 제98조` — 이 캠페인(지상 3층·지하 없음·900㎡)은 안전관리계획 수립 대상이 **아닐 가능성**이 큽니다. 데이터의 `reviewNote` 에 적어두었고 게임에서 단정하지 않지만, 문서 `doc-safety-plan` 이 이 조문을 참조하는 것이 적절한지 판단 필요.
* 피복두께·슬럼프 허용오차 등 **수치는 의도적으로 게임에서 단정하지 않고** "도면·시방서 확인"으로 유도했습니다. 이 방침이 유지되고 있는지.

### 우선순위 2 — 게임 로직

* `ScheduleEngine.runWorkDay()` 의 자원 소모가 **진행 여부와 무관하게 매일 발생**합니다(날씨로 중단되면 소모 안 함은 맞으나, 부분 진행일에도 하루치 전량 소모). 의도한 단순화지만 리뷰 필요.
* `DayCycle.settleDay()` 의 공정 지표 보정(`gap * 12`, ±2 클램프)이 임의값입니다.
* `applyRiskDrain()` 이 `state.day % 4 === 0` 일 때만 동작합니다 — 저장/복원 시 특정 날짜에 걸치면 누락될 수 있습니다.
* `EventEngine.deferEvent()` 가 첫 번째 선택지의 지연 결과를 물려받는 규칙이 데이터 순서에 의존합니다. 선택지 순서를 바꾸면 동작이 달라집니다(암묵적 계약).
* `recalcTrustMetric()` 이 `metrics.trust` 를 **덮어씁니다.** 그래서 사건 `effects.metrics.trust` 로 준 증감은 같은 선택 안에 `effects.trust`(인물별)가 있으면 무효화됩니다. 현재는 두 가지를 병행해서 쓰고 있어 의도가 모호합니다 — **정리 대상.**

### 우선순위 3 — 구조

* `SiteScene` 가 UI 렌더링과 하루 흐름 제어를 함께 갖고 있어 커졌습니다(약 330줄). 흐름 제어를 분리할 여지가 있습니다.
* `visual/BuildingRenderer.js` 의 `drawSite()` 가 길고, 층 확장 시 그대로 늘어납니다. 2·3층을 켜기 전에 층 단위 그리기 함수로 추출하는 편이 좋습니다.
* `constants.js` 가 상수 + 유틸(`clamp`, `phaseName`)을 겸하고 있습니다.

---

## 13. 성능상 우려

* `SiteRenderer` 는 `requestAnimationFrame` 으로 상시 렌더링합니다. 정적 화면에서도 계속 그립니다.
  단계별로 도형 수가 늘어나며 최대치(1층 골조 완료 + 동바리 + 슬래브 철근)에서 **선분 약 150개 + 박스 약 70개** 수준입니다.
  1440×900 에서는 문제없었지만(콘솔 경고 없음), 저사양 모바일에서는 프레임 저하 가능성이 있습니다.
  * 완화 수단은 이미 있습니다: `SiteRenderer` 생성자의 `reduceMotion` 옵션(현재 UI 에 노출 안 함), `prefers-reduced-motion` CSS.
  * **제안:** 사건 모달이 열려 있을 때 렌더 루프를 멈추고, 설정에서 `reduceMotion` 을 켤 수 있게 하는 것.
* `refresh()` 가 사이드 패널 전체를 매번 재생성합니다. 공정표 탭(40개 카드)에서 DOM 재생성 비용이 있습니다.
* `state.journal` / `dailyLog` 가 계속 커집니다. `dailyLog` 는 200개로 제한했지만 `journal` 은 무제한입니다(사건 41개가 상한이라 실질 문제는 없음).

---

## 14. 데이터 정확성 우려 (요약)

* 기준 19건 중 4건이 원문 미대조 (`verified: false`).
* 사건 본문의 서술은 실무 통념에 기반한 부분이 있으며, 기준 인용과 실무 서술이 한 문단에 섞인 곳이 있습니다.
  → 리뷰 시 "기준이 정한 것"과 "현장에서 보통 그렇게 하는 것"의 경계를 확인해 주십시오.
* 게임 내 수치(피복두께, 슬럼프 허용오차, 압축강도 기준값)는 **구체값을 제시하지 않는 방침**입니다. 이 방침이 깨진 곳이 있는지 확인 필요.

---

## 15. 모바일 이슈

* iPhone 13 뷰포트 스모크 테스트 통과. **가로 스크롤 없음** 확인.
* 세로 화면에서 현장 캔버스가 `34vh` 로 제한되어 현장이 작게 보입니다. 하늘 여백이 많습니다.
* 대시보드 지표 6개가 2행으로 배치되어 상단을 크게 차지합니다.
* 사건 모달은 세로 스크롤로 동작하지만 정보 확인 → 선택지까지 스크롤이 깁니다.
* 터치 타깃 크기는 별도 검증하지 않았습니다.
* → **모바일 정식 대응은 후속 단계입니다.**

---

## 16. 향후 확장 시 주의사항

1. **2·3층을 켤 때** — `PHASES[].implemented` 와 `PROTOTYPE_GOAL_TASK` 만 바꾸면 되지만, 공기 120일 안에 3층까지 끝나지 않습니다. 층별 duration 재조정이 필요합니다. (현재 1층 골조 완료가 D+84~86)
2. **사건을 추가할 때** — 반드시 `npm test` 를 돌리십시오. `validateEvents()` 가 존재하지 않는 참조, 잘못된 지표명, 결과 없는 선택지, 잘못된 지연 사건을 잡습니다.
3. **층 반복 사건** — 현재 사건은 `f1-*` 공정 id 를 직접 참조합니다. 2·3층에서 재사용하려면 조건에 층 변수를 넣는 구조가 필요합니다(예: `phaseIn: ['frame_1f','frame_2f','frame_3f']`).
4. **저장 호환성** — 상태 구조를 바꾸면 `SAVE_VERSION` 을 올리십시오. 버전이 다르면 로드를 거부하도록 되어 있습니다(마이그레이션 없음).
5. **`criticalDays` 필드** — v0.1.0 중간에 추가되었습니다. 그 이전 저장은 없지만, 로드 시 `updateCriticalDays()` 가 필드가 없으면 생성하도록 방어되어 있습니다.
6. **RNG** — `state.rngState` 로 흐름을 재현합니다. 엔진 밖에서 `Math.random()` 을 쓰면 재현성이 깨집니다. `visual/Workers.js` 의 `hash01()` 은 의도적으로 결정론적입니다.
7. **문서와 공정의 순환 의존** — `requiredFor` 와 `producedBy` 를 동시에 잘못 걸면 데드락이 생깁니다. `validateDocuments()` 가 일부만 잡습니다(producedBy 도 manual 도 아닌 경우). **완전한 데드락 검출은 없습니다** — 추가 검증 여지.

---

## 17. 배포 상태

**배포하지 않았습니다.**
GitHub 저장소 생성 · 푸시 · GitHub Pages · Vercel 모두 수행하지 않았습니다.
`git` 커밋도 하지 않았습니다. Codex 리뷰 이후에 진행할 사항입니다.
