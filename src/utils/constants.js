/**
 * 전역 상수 정의.
 * 엔진/데이터/UI 가 공유하는 식별자는 모두 여기서만 선언한다.
 */

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'site-commander.save.v1';
export const SETTINGS_KEY = 'site-commander.settings.v1';

/** 핵심 관리 지표 6종. 모두 0~100, 높을수록 양호(원가 포함). */
export const METRIC_KEYS = ['schedule', 'cost', 'quality', 'safety', 'trust', 'stamina'];

export const METRIC_LABELS = {
  schedule: '공정',
  cost: '원가',
  quality: '품질',
  safety: '안전',
  trust: '신뢰',
  stamina: '체력'
};

export const METRIC_HINTS = {
  schedule: '낮을수록 준공 지연 위험이 커진다.',
  cost: '높을수록 예산 상태가 양호하다. 낮으면 적자·자금 부족.',
  quality: '낮을수록 재시공과 하자 위험이 커진다.',
  safety: '낮을수록 사고와 작업중지 위험이 커진다.',
  trust: '감리·건축주·본사와의 관계 총합.',
  stamina: '낮을수록 판단력이 떨어지고 사건 대응이 불리해진다.'
};

/** 지표 경고 단계 (즉시 게임오버가 아니라 단계적 경고) */
export const METRIC_WARN = 30;
export const METRIC_CRITICAL = 15;

/**
 * 공정 단계(Phase).
 * 오늘 구현 범위는 frame_1f 까지. frame_2f 이후는 데이터 구조상 자리를 비워둔다.
 */
export const PHASES = [
  { id: 'preconstruction', name: '착공 준비', order: 1, implemented: true },
  { id: 'siteSetup', name: '현장 개설·가설', order: 2, implemented: true },
  { id: 'earthwork', name: '터파기·지반', order: 3, implemented: true },
  { id: 'foundation', name: '기초공사', order: 4, implemented: true },
  { id: 'frame_1f', name: '1층 골조', order: 5, implemented: true },
  { id: 'frame_2f', name: '2층 골조', order: 6, implemented: false },
  { id: 'frame_3f', name: '3층 골조', order: 7, implemented: false },
  { id: 'frame_roof', name: '옥상 구조물', order: 8, implemented: false }
];

export const PHASE_IDS = PHASES.map((p) => p.id);
export const IMPLEMENTED_PHASE_IDS = PHASES.filter((p) => p.implemented).map((p) => p.id);

export function phaseName(id) {
  const p = PHASES.find((x) => x.id === id);
  return p ? p.name : id;
}

export function phaseOrder(id) {
  const p = PHASES.find((x) => x.id === id);
  return p ? p.order : 999;
}

/** 공정(작업) 상태 */
export const TASK_STATUS = {
  LOCKED: 'locked', // 선행공정 미완료
  READY: 'ready', // 착수 가능
  ACTIVE: 'active', // 진행 중
  BLOCKED: 'blocked', // 착수 가능하나 문서/검측/자원 때문에 정지
  DONE: 'done'
};

/** 문서 상태 */
export const DOC_STATUS = {
  NOT_SUBMITTED: 'not-submitted',
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  APPROVED: 'approved',
  REJECTED: 'rejected'
};

export const DOC_STATUS_LABELS = {
  'not-submitted': '미작성',
  draft: '작성 중',
  submitted: '제출',
  approved: '승인',
  rejected: '반려'
};

/** 날씨 */
export const WEATHER = {
  clear: { id: 'clear', name: '맑음', icon: '☀', workFactor: 1.0, staminaCost: 0, riskDelta: 0 },
  cloudy: { id: 'cloudy', name: '흐림', icon: '☁', workFactor: 0.95, staminaCost: 0, riskDelta: 0 },
  rain: { id: 'rain', name: '비', icon: '🌧', workFactor: 0.6, staminaCost: 1, riskDelta: 8 },
  storm: { id: 'storm', name: '폭우', icon: '⛈', workFactor: 0.25, staminaCost: 2, riskDelta: 18 },
  wind: { id: 'wind', name: '강풍', icon: '🌬', workFactor: 0.7, staminaCost: 1, riskDelta: 14 },
  heat: { id: 'heat', name: '폭염', icon: '🔥', workFactor: 0.75, staminaCost: 3, riskDelta: 10 }
};

export const WEATHER_IDS = Object.keys(WEATHER);

/** 날씨에 민감한 작업 태그 */
export const WEATHER_SENSITIVE = {
  excavation: ['rain', 'storm'],
  pour: ['rain', 'storm', 'heat'],
  curing: ['storm', 'heat'],
  lifting: ['wind', 'storm'],
  outdoor: ['storm']
};

/** 하루 진행 단계 */
export const DAY_PHASE = {
  BRIEFING: 'briefing',
  EVENTS: 'events',
  WORK: 'work',
  SETTLEMENT: 'settlement'
};

/** 캠페인 기본 기간(게임 내 일수). 오늘 범위는 1층 골조 완료까지만 플레이한다. */
export const DAY_LIMIT = 120;

/** 오늘 프로토타입의 목표 종료 지점 */
export const PROTOTYPE_GOAL_TASK = 'f1-strip';

export function clamp(value, min = 0, max = 100) {
  if (Number.isNaN(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function roundTo(value, digits = 0) {
  const f = Math.pow(10, digits);
  return Math.round(value * f) / f;
}
