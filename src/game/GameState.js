/**
 * 게임 상태 생성과 순수 조작 함수.
 * 이 파일은 DOM 을 참조하지 않는다(Node 테스트 대상).
 */

import { SAVE_VERSION, DAY_LIMIT, DAY_PHASE, METRIC_KEYS, clamp } from '../utils/constants.js';
import { INITIAL_METRICS, INITIAL_RESOURCES } from '../data/project.js';
import { createInitialTasks } from '../data/schedule.js';
import { createInitialDocuments } from '../data/documents.js';
import { CHARACTERS, CORE_CHARACTER_IDS, CHARACTER_MAP } from '../data/characters.js';

export function createInitialState(seed = 12345) {
  const characters = {};
  for (const c of CHARACTERS) {
    characters[c.id] = { trust: c.initialTrust };
  }

  const state = {
    version: SAVE_VERSION,
    seed,
    rngState: seed,
    day: 1,
    dayLimit: DAY_LIMIT,
    dayPhase: DAY_PHASE.BRIEFING,

    metrics: { ...INITIAL_METRICS },
    resources: { ...INITIAL_RESOURCES },

    tasks: createInitialTasks(),
    documents: createInitialDocuments(),

    /** 검측 승인 상태: key -> 'requested' | 'approved' | 'skipped' | 'rejected' */
    inspections: {},

    /** 자유 형식 상태 플래그 (known.* / risk.* / resolved.* / record.*) */
    flags: {},

    characters,

    weather: {
      today: 'clear',
      /** 내일 실제 날씨(비공개) */
      tomorrowActual: 'clear',
      /** 플레이어에게 보여주는 예보(빗나갈 수 있음) */
      forecast: 'clear',
      history: ['clear']
    },

    /** 예약된 지연 사건 */
    pending: [],
    /** 이미 발생한 사건: id -> day */
    firedEvents: {},
    /** 오늘 처리해야 할 사건 큐 */
    todayQueue: [],
    /** 현재 열려 있는 사건 진행 상태 */
    activeEvent: null,
    /** 오늘 선택한 하루 지시 */
    dailyOrder: null,

    /** 사건 기록 */
    journal: [],
    /** 하루 결산 로그 */
    dailyLog: [],
    /** 오늘 발생한 로그 조각 */
    todayLog: [],

    /**
     * 지표가 위험 수준에 머문 연속 일수.
     * 지표가 0 이 되었다고 즉시 게임오버시키지 않고, 며칠 이어질 때만 파국으로 간다.
     */
    criticalDays: { stamina: 0, safety: 0, trust: 0, cost: 0, quality: 0, schedule: 0 },

    stats: {
      incidents: 0,
      seriousIncidents: 0,
      inspectionsPassed: 0,
      inspectionsSkipped: 0,
      forcedTasks: 0,
      eventsHandled: 0,
      eventsIgnored: 0,
      investigations: 0,
      docsApproved: 0
    },

    ending: null,
    meta: { createdAt: Date.now(), savedAt: null }
  };

  recalcTrustMetric(state);
  return state;
}

/** 지표 증감 (0~100 범위 고정) */
export function applyMetrics(state, deltas = {}) {
  const applied = {};
  for (const [key, value] of Object.entries(deltas)) {
    if (!METRIC_KEYS.includes(key)) continue;
    const before = state.metrics[key];
    state.metrics[key] = clamp(before + value, 0, 100);
    applied[key] = state.metrics[key] - before;
  }
  return applied;
}

/** 자원 증감 (음수 방지) */
export function applyResources(state, deltas = {}) {
  for (const [key, value] of Object.entries(deltas)) {
    if (!(key in state.resources)) continue;
    state.resources[key] = Math.max(0, state.resources[key] + value);
  }
}

/** 인물 신뢰도 증감 후 전체 신뢰 지표 재계산 */
export function applyTrust(state, deltas = {}) {
  for (const [id, value] of Object.entries(deltas)) {
    if (!state.characters[id]) continue;
    state.characters[id].trust = clamp(state.characters[id].trust + value, 0, 100);
  }
  recalcTrustMetric(state);
}

/**
 * 전체 신뢰 지표 = 핵심 인물 신뢰도의 가중 평균.
 * 사건에서 metrics.trust 를 직접 건드린 경우와 충돌하지 않도록,
 * 인물 신뢰도가 바뀔 때만 재계산하고 그 결과를 지표에 반영한다.
 */
export function recalcTrustMetric(state) {
  let sum = 0;
  let weight = 0;
  for (const id of CORE_CHARACTER_IDS) {
    const c = CHARACTER_MAP[id];
    const st = state.characters[id];
    if (!c || !st) continue;
    sum += st.trust * c.coreWeight;
    weight += c.coreWeight;
  }
  if (weight > 0) {
    state.metrics.trust = clamp(Math.round(sum / weight), 0, 100);
  }
  return state.metrics.trust;
}

export function setFlags(state, flags = {}) {
  for (const [key, value] of Object.entries(flags)) {
    state.flags[key] = value;
  }
}

export function bumpStats(state, stats = {}) {
  for (const [key, value] of Object.entries(stats)) {
    state.stats[key] = (state.stats[key] || 0) + value;
  }
}

export function log(state, text, kind = 'info') {
  state.todayLog.push({ day: state.day, text, kind });
}

/** 지표 경고 목록 */
export function metricWarnings(state, warnAt = 30, criticalAt = 15) {
  const out = [];
  for (const key of METRIC_KEYS) {
    const v = state.metrics[key];
    if (v <= criticalAt) out.push({ key, value: v, level: 'critical' });
    else if (v <= warnAt) out.push({ key, value: v, level: 'warn' });
  }
  return out;
}
