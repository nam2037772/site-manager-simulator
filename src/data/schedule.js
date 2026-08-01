/**
 * 공정(작업) 데이터.
 *
 * 확장성 메모
 *  - 골조는 층별 템플릿(makeFloorTasks)으로 생성한다. 2층/3층/옥탑을 켜는 것은
 *    constants.js 의 PHASES[].implemented 플래그만 true 로 바꾸면 된다.
 *  - 엔진은 activeTasks() 만 사용하므로, 구현되지 않은 층 데이터는 존재하되 플레이에 영향이 없다.
 *
 * 필드
 *  duration        작업일수(정상 조건 기준)
 *  crew            하루에 필요한 인원. 0 이면 인력 불요(양생 등)
 *  prerequisites   선행공정
 *  requiredDocs    승인되어야 하는 문서(미승인 시 blocked)
 *  inspectionKey   검측 승인 플래그 키. 설정되면 승인 전까지 후속 타설 공정이 강행 상태가 된다.
 *  gateInspection  타설처럼 검측 승인이 선행돼야 하는 공정이 참조하는 검측 키
 *  weatherTags     날씨 민감도 (constants.WEATHER_SENSITIVE)
 *  consumes        1일당 자원 소모
 *  qualityRisk     강행/부실 시 품질 사고 기여도
 *  safetyRisk      안전사고 기여도
 *  visual          현장 렌더러가 참조하는 시각 단계 키
 */

import { IMPLEMENTED_PHASE_IDS, TASK_STATUS } from '../utils/constants.js';

function t(def) {
  return {
    duration: 1,
    crew: 4,
    prerequisites: [],
    requiredDocs: [],
    inspectionKey: null,
    gateInspection: null,
    weatherTags: [],
    consumes: {},
    qualityRisk: 0,
    safetyRisk: 0,
    equipment: 0,
    visual: null,
    ...def
  };
}

// ── 착공 준비 ──────────────────────────────────────────────────
const PRECONSTRUCTION = [
  t({
    id: 'contract-review',
    name: '계약 및 설계도서 검토',
    phase: 'preconstruction',
    duration: 2,
    crew: 2,
    visual: 'office-work'
  }),
  t({
    id: 'site-organization',
    name: '현장 조직 구성',
    phase: 'preconstruction',
    duration: 1,
    crew: 2,
    prerequisites: ['contract-review']
  }),
  t({
    id: 'baseline-schedule',
    name: '예정공정표 작성',
    phase: 'preconstruction',
    duration: 2,
    crew: 2,
    prerequisites: ['contract-review']
  }),
  t({
    id: 'construction-plan',
    name: '시공계획서 작성',
    phase: 'preconstruction',
    duration: 2,
    crew: 2,
    prerequisites: ['baseline-schedule']
  }),
  t({
    id: 'quality-plan',
    name: '품질시험계획 수립',
    phase: 'preconstruction',
    duration: 2,
    crew: 1,
    prerequisites: ['construction-plan'],
    qualityRisk: 10
  }),
  t({
    id: 'safety-plan',
    name: '안전관리계획 및 위험성평가',
    phase: 'preconstruction',
    duration: 2,
    crew: 2,
    prerequisites: ['construction-plan'],
    safetyRisk: 15
  }),
  t({
    id: 'temporary-plan',
    name: '가설계획 수립',
    phase: 'preconstruction',
    duration: 1,
    crew: 1,
    prerequisites: ['baseline-schedule']
  }),
  t({
    id: 'material-approval-plan',
    name: '자재승인 계획 수립',
    phase: 'preconstruction',
    duration: 1,
    crew: 1,
    prerequisites: ['baseline-schedule']
  }),
  t({
    id: 'inspection-plan',
    name: '검측 및 시험 계획 수립',
    phase: 'preconstruction',
    duration: 1,
    crew: 1,
    prerequisites: ['quality-plan']
  }),
  t({
    id: 'start-notice',
    name: '착공계 준비 및 제출',
    phase: 'preconstruction',
    duration: 2,
    crew: 1,
    prerequisites: ['contract-review', 'baseline-schedule', 'construction-plan'],
    requiredDocs: ['doc-contract-review', 'doc-manager-appointment', 'doc-baseline-schedule']
  })
];

// ── 현장 개설 ──────────────────────────────────────────────────
const SITE_SETUP = [
  t({
    id: 'site-fence',
    name: '가설울타리 설치',
    phase: 'siteSetup',
    duration: 3,
    crew: 6,
    prerequisites: ['temporary-plan'],
    requiredDocs: ['doc-temp-plan'],
    weatherTags: ['outdoor'],
    visual: 'fence'
  }),
  t({
    id: 'site-gate',
    name: '출입구 및 세륜시설',
    phase: 'siteSetup',
    duration: 1,
    crew: 4,
    prerequisites: ['site-fence'],
    visual: 'gate'
  }),
  t({
    id: 'site-office',
    name: '현장사무실 설치',
    phase: 'siteSetup',
    duration: 2,
    crew: 4,
    prerequisites: ['site-fence'],
    visual: 'office'
  }),
  t({
    id: 'temp-power',
    name: '임시전력 인입',
    phase: 'siteSetup',
    duration: 3,
    crew: 3,
    prerequisites: ['site-office'],
    visual: 'power'
  }),
  t({
    id: 'temp-water',
    name: '임시용수 확보',
    phase: 'siteSetup',
    duration: 1,
    crew: 2,
    prerequisites: ['site-office']
  }),
  t({
    id: 'material-yard',
    name: '자재 적치장 및 장비 동선 정리',
    phase: 'siteSetup',
    duration: 1,
    crew: 4,
    prerequisites: ['site-gate'],
    visual: 'yard'
  }),
  t({
    id: 'safety-signage',
    name: '안전표지 및 출입통제 설치',
    phase: 'siteSetup',
    duration: 1,
    crew: 3,
    prerequisites: ['site-gate'],
    requiredDocs: ['doc-safety-plan'],
    safetyRisk: 10,
    visual: 'safety'
  })
];

// ── 터파기 ─────────────────────────────────────────────────────
const EARTHWORK = [
  t({
    id: 'site-clearing',
    name: '부지 정리',
    phase: 'earthwork',
    duration: 2,
    crew: 6,
    equipment: 1,
    prerequisites: ['site-fence'],
    requiredDocs: ['doc-start-notice'],
    weatherTags: ['outdoor'],
    visual: 'clearing'
  }),
  t({
    id: 'survey',
    name: '측량 및 규준틀 설치',
    phase: 'earthwork',
    duration: 2,
    crew: 3,
    prerequisites: ['site-clearing'],
    qualityRisk: 15,
    visual: 'survey'
  }),
  t({
    id: 'excavation',
    name: '터파기',
    phase: 'earthwork',
    duration: 6,
    crew: 8,
    equipment: 1,
    prerequisites: ['survey', 'temp-power'],
    requiredDocs: ['doc-safety-plan'],
    weatherTags: ['excavation'],
    safetyRisk: 25,
    visual: 'excavation'
  }),
  t({
    id: 'soil-verification',
    name: '지반 확인 (감리 입회)',
    phase: 'earthwork',
    duration: 1,
    crew: 2,
    prerequisites: ['excavation'],
    inspectionKey: 'soil',
    qualityRisk: 20,
    visual: 'soil-check'
  })
];

// ── 기초 ───────────────────────────────────────────────────────
const FOUNDATION = [
  t({
    id: 'gravel-base',
    name: '잡석지정 및 다짐',
    phase: 'foundation',
    duration: 2,
    crew: 6,
    equipment: 1,
    prerequisites: ['soil-verification'],
    weatherTags: ['outdoor'],
    visual: 'gravel'
  }),
  t({
    id: 'blinding-concrete',
    name: '버림콘크리트 타설',
    phase: 'foundation',
    duration: 2,
    crew: 5,
    prerequisites: ['gravel-base'],
    weatherTags: ['pour'],
    visual: 'blinding'
  }),
  t({
    id: 'foundation-rebar',
    name: '기초 철근 조립',
    phase: 'foundation',
    duration: 5,
    crew: 8,
    prerequisites: ['blinding-concrete'],
    requiredDocs: ['doc-material-rebar'],
    consumes: { rebar: 3 },
    qualityRisk: 25,
    safetyRisk: 10,
    visual: 'foundation-rebar'
  }),
  t({
    id: 'foundation-embedded',
    name: '기초 매립 배관 및 슬리브',
    phase: 'foundation',
    duration: 2,
    crew: 4,
    prerequisites: ['foundation-rebar'],
    qualityRisk: 15,
    visual: 'foundation-embedded'
  }),
  t({
    id: 'foundation-formwork',
    name: '기초 거푸집 설치',
    phase: 'foundation',
    duration: 3,
    crew: 7,
    prerequisites: ['foundation-rebar'],
    consumes: { formwork: 3 },
    qualityRisk: 15,
    safetyRisk: 10,
    visual: 'foundation-form'
  }),
  t({
    id: 'foundation-inspection',
    name: '기초 철근 검측',
    phase: 'foundation',
    duration: 1,
    crew: 2,
    prerequisites: ['foundation-formwork', 'foundation-embedded'],
    requiredDocs: ['doc-insp-foundation'],
    inspectionKey: 'foundation',
    qualityRisk: 30,
    visual: 'foundation-inspection'
  }),
  t({
    id: 'foundation-pour',
    name: '기초 콘크리트 타설',
    phase: 'foundation',
    duration: 2,
    crew: 10,
    equipment: 2,
    prerequisites: ['foundation-inspection'],
    requiredDocs: ['doc-quality-plan', 'doc-mix-design', 'doc-pour-plan'],
    gateInspection: 'foundation',
    weatherTags: ['pour'],
    qualityRisk: 25,
    safetyRisk: 15,
    visual: 'foundation-pour'
  }),
  t({
    id: 'foundation-curing',
    name: '기초 양생',
    phase: 'foundation',
    duration: 4,
    crew: 0,
    prerequisites: ['foundation-pour'],
    weatherTags: ['curing'],
    qualityRisk: 20,
    visual: 'foundation-curing'
  }),
  t({
    id: 'backfill',
    name: '되메우기 및 다짐',
    phase: 'foundation',
    duration: 2,
    crew: 6,
    equipment: 1,
    prerequisites: ['foundation-curing'],
    weatherTags: ['outdoor'],
    visual: 'backfill'
  })
];

/**
 * 골조 층 템플릿.
 * floor: 1,2,3 / roof 는 별도 축약 세트를 쓴다.
 */
function makeFloorTasks(floor, prevTaskId) {
  const p = `f${floor}`;
  const phase = `frame_${floor}f`;
  const label = `${floor}층`;
  return [
    t({
      id: `${p}-column-rebar`,
      name: `${label} 기둥·벽체 철근`,
      phase,
      duration: 3,
      crew: 8,
      prerequisites: [prevTaskId],
      consumes: { rebar: 3 },
      qualityRisk: 20,
      safetyRisk: 15,
      visual: `${p}-column-rebar`
    }),
    t({
      id: `${p}-column-formwork`,
      name: `${label} 기둥·벽체 거푸집`,
      phase,
      duration: 2,
      crew: 7,
      prerequisites: [`${p}-column-rebar`],
      consumes: { formwork: 3 },
      qualityRisk: 20,
      safetyRisk: 20,
      visual: `${p}-column-form`
    }),
    t({
      id: `${p}-shoring`,
      name: `${label} 동바리 설치`,
      phase,
      duration: 2,
      crew: 6,
      prerequisites: [`${p}-column-formwork`],
      requiredDocs: floor === 1 ? ['doc-risk-assessment-shoring'] : [],
      safetyRisk: 35,
      qualityRisk: 10,
      weatherTags: ['lifting'],
      visual: `${p}-shoring`
    }),
    t({
      id: `${p}-slab-formwork`,
      name: `${label} 보·슬래브 거푸집`,
      phase,
      duration: 2,
      crew: 7,
      prerequisites: [`${p}-shoring`],
      consumes: { formwork: 4 },
      safetyRisk: 25,
      qualityRisk: 15,
      visual: `${p}-slab-form`
    }),
    t({
      id: `${p}-slab-rebar`,
      name: `${label} 보·슬래브 철근`,
      phase,
      duration: 3,
      crew: 8,
      prerequisites: [`${p}-slab-formwork`],
      consumes: { rebar: 4 },
      qualityRisk: 25,
      safetyRisk: 15,
      visual: `${p}-slab-rebar`
    }),
    t({
      id: `${p}-embedded`,
      name: `${label} 전기·통신·소방·기계 매립`,
      phase,
      duration: 1,
      crew: 4,
      prerequisites: [`${p}-slab-rebar`],
      qualityRisk: 20,
      visual: `${p}-embedded`
    }),
    t({
      id: `${p}-inspection`,
      name: `${label} 골조 검측`,
      phase,
      duration: 1,
      crew: 2,
      prerequisites: [`${p}-embedded`],
      requiredDocs: floor === 1 ? ['doc-insp-f1'] : [],
      inspectionKey: p,
      qualityRisk: 30,
      visual: `${p}-inspection`
    }),
    t({
      id: `${p}-pour`,
      name: `${label} 콘크리트 타설`,
      phase,
      duration: 1,
      crew: 12,
      equipment: 2,
      prerequisites: [`${p}-inspection`],
      requiredDocs: floor === 1 ? ['doc-pour-plan'] : [],
      gateInspection: p,
      weatherTags: ['pour'],
      qualityRisk: 25,
      safetyRisk: 20,
      visual: `${p}-pour`
    }),
    t({
      id: `${p}-curing`,
      name: `${label} 양생`,
      phase,
      duration: 3,
      crew: 0,
      prerequisites: [`${p}-pour`],
      weatherTags: ['curing'],
      qualityRisk: 25,
      visual: `${p}-curing`
    }),
    t({
      id: `${p}-strip`,
      name: `${label} 거푸집 해체`,
      phase,
      duration: 2,
      crew: 6,
      prerequisites: [`${p}-curing`],
      qualityRisk: 20,
      safetyRisk: 20,
      visual: `${p}-done`
    })
  ];
}

/** 옥탑 (후속 구현) */
function makeRoofTasks(prevTaskId) {
  return [
    t({
      id: 'roof-rebar',
      name: '옥탑·파라펫 철근',
      phase: 'frame_roof',
      duration: 2,
      crew: 6,
      prerequisites: [prevTaskId],
      consumes: { rebar: 2 },
      visual: 'roof-rebar'
    }),
    t({
      id: 'roof-formwork',
      name: '옥탑 거푸집',
      phase: 'frame_roof',
      duration: 2,
      crew: 6,
      prerequisites: ['roof-rebar'],
      consumes: { formwork: 2 },
      visual: 'roof-form'
    }),
    t({
      id: 'roof-inspection',
      name: '옥탑 검측',
      phase: 'frame_roof',
      duration: 1,
      crew: 2,
      prerequisites: ['roof-formwork'],
      inspectionKey: 'roof'
    }),
    t({
      id: 'roof-pour',
      name: '옥탑 콘크리트 타설',
      phase: 'frame_roof',
      duration: 1,
      crew: 8,
      equipment: 2,
      prerequisites: ['roof-inspection'],
      gateInspection: 'roof',
      weatherTags: ['pour'],
      visual: 'roof-pour'
    }),
    t({
      id: 'roof-curing',
      name: '옥탑 양생',
      phase: 'frame_roof',
      duration: 3,
      crew: 0,
      prerequisites: ['roof-pour'],
      weatherTags: ['curing']
    }),
    t({
      id: 'roof-strip',
      name: '옥탑 거푸집 해체',
      phase: 'frame_roof',
      duration: 2,
      crew: 5,
      prerequisites: ['roof-curing'],
      visual: 'roof-done'
    })
  ];
}

export const TASKS = [
  ...PRECONSTRUCTION,
  ...SITE_SETUP,
  ...EARTHWORK,
  ...FOUNDATION,
  ...makeFloorTasks(1, 'foundation-curing'),
  ...makeFloorTasks(2, 'f1-strip'),
  ...makeFloorTasks(3, 'f2-strip'),
  ...makeRoofTasks('f3-strip')
];

export const TASK_MAP = Object.fromEntries(TASKS.map((x) => [x.id, x]));
export const TASK_IDS = TASKS.map((x) => x.id);

/** 현재 구현된 단계의 공정만 반환한다. */
export function activeTasks() {
  return TASKS.filter((x) => IMPLEMENTED_PHASE_IDS.includes(x.phase));
}

export const ACTIVE_TASK_IDS = activeTasks().map((x) => x.id);

/** 초기 공정 상태 */
export function createInitialTasks() {
  const out = {};
  for (const task of activeTasks()) {
    out[task.id] = {
      status: task.prerequisites.length === 0 ? TASK_STATUS.READY : TASK_STATUS.LOCKED,
      progress: 0, // 0~1
      workedDays: 0,
      startedDay: null,
      completedDay: null,
      forced: false, // 검측/문서 없이 강행했는지
      defects: [] // 누적된 시공 결함 태그
    };
  }
  return out;
}

export function taskName(id) {
  return TASK_MAP[id]?.name ?? id;
}

/** 전체 공정 대비 완료율 (구현 범위 기준) */
export function overallProgress(taskState) {
  const list = activeTasks();
  if (list.length === 0) return 0;
  let sum = 0;
  for (const task of list) {
    const st = taskState[task.id];
    if (!st) continue;
    sum += st.status === 'done' ? 1 : st.progress;
  }
  return sum / list.length;
}
