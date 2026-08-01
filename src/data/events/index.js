/**
 * 사건 데이터 집합.
 *
 * ── 사건 스키마 ─────────────────────────────────────────────
 * {
 *   id            고유 ID (전체에서 유일)
 *   category      'contract' | 'siteSetup' | 'earthwork' | 'rebar' | 'formwork' | 'concrete' | 'safety' | 'management'
 *   title         제목
 *   description   상황 설명
 *   actors        등장인물 id 배열
 *   weight        추첨 가중치 (기본 10)
 *   once          true 면 1회만 발생
 *   isConsequence true 면 랜덤 추첨 대상에서 제외 (지연 예약으로만 발생)
 *   severity      'high' | 'critical' (UI 강조용, 선택)
 *   forcesEnding  이 사건이 발생/처리되면 강제되는 엔딩 id (선택)
 *
 *   conditions {
 *     minDay, maxDay          발생 가능 일자
 *     tasksDone[]             해당 공정이 모두 done
 *     tasksNotDone[]          해당 공정이 아직 done 이 아님
 *     tasksActive[]           해당 공정 중 하나가 active
 *     tasksActiveOrDone[]     해당 공정 중 하나가 active 또는 done
 *     tasksReadyOrActive[]    해당 공정 중 하나가 ready/active/blocked
 *     inspectionNotApproved[] 해당 검측 키가 아직 승인되지 않음
 *     flags {key: bool}       상태 플래그 일치
 *     weatherIn[]             오늘 날씨
 *     forecastIn[]            내일 예보
 *     weatherRecent[]         최근 2일 내 날씨
 *     metricBelow {}          지표가 값 미만
 *     metricAbove {}          지표가 값 초과
 *     chance                  최종 발생 확률 (0~1, 기본 1)
 *   }
 *
 *   investigations[] {
 *     id, label, staminaCost, reveal, setFlags{}, trust{}, unlocks[actionId], refs[standardCode]
 *   }
 *
 *   actions[] {
 *     id, label, hint,
 *     requires[investigationId]     비어 있으면 처음부터 선택 가능
 *     effects {
 *       metrics{}     지표 증감
 *       resources{}   자원 증감
 *       flags{}       상태 플래그 설정
 *       trust{}       인물별 신뢰도 증감
 *       docs[{id,status}]
 *       tasks[{id, op:'markForced'|'addDefect'|'addProgress'|'complete'|'reset', value}]
 *       inspections{key: 'approved'|'skipped'|'rejected'}
 *       stats{}       통계 카운터 증가
 *     }
 *     result   선택 결과 텍스트
 *     delayed[{eventId, dayOffset, probability, reason}]
 *   }
 *
 *   knowledge { title, body, refs[standardCode] }
 * }
 */

import { CONTRACT_EVENTS } from './contract.js';
import { SITE_EVENTS } from './site.js';
import { EARTHWORK_EVENTS } from './earthwork.js';
import { REBAR_EVENTS } from './rebar.js';
import { FORMWORK_EVENTS } from './formwork.js';
import { CONCRETE_EVENTS } from './concrete.js';
import { CONSEQUENCE_EVENTS } from './consequences.js';

const RAW = [
  ...CONTRACT_EVENTS,
  ...SITE_EVENTS,
  ...EARTHWORK_EVENTS,
  ...REBAR_EVENTS,
  ...FORMWORK_EVENTS,
  ...CONCRETE_EVENTS,
  ...CONSEQUENCE_EVENTS
];

/** 기본값을 채운 정규화 사건 목록 */
export const EVENTS = RAW.map((e) => ({
  weight: 10,
  once: true,
  isConsequence: false,
  severity: null,
  forcesEnding: null,
  actors: [],
  conditions: {},
  investigations: [],
  actions: [],
  knowledge: { title: '', body: '', refs: [] },
  ...e,
  investigations: (e.investigations || []).map((inv) => ({
    staminaCost: 2,
    setFlags: {},
    trust: {},
    unlocks: [],
    refs: [],
    ...inv
  })),
  actions: (e.actions || []).map((a) => ({
    requires: [],
    hint: '',
    effects: {},
    delayed: [],
    ...a
  }))
}));

export const EVENT_MAP = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
export const EVENT_IDS = EVENTS.map((e) => e.id);

/** 랜덤 추첨 대상 (지연 결과 전용 사건 제외) */
export const RANDOM_EVENTS = EVENTS.filter((e) => !e.isConsequence);

export const EVENT_CATEGORIES = {
  contract: '계약·착공 준비',
  siteSetup: '현장 개설·가설',
  earthwork: '터파기·기초',
  rebar: '철근',
  formwork: '거푸집·동바리',
  concrete: '콘크리트·품질시험',
  safety: '안전',
  management: '공정·원가·공무·민원'
};

export function categoryName(id) {
  return EVENT_CATEGORIES[id] || id;
}

/** 분야별 사건 수 (README/REVIEW_NOTES 보고용) */
export function countByCategory() {
  const out = {};
  for (const e of EVENTS) {
    out[e.category] = (out[e.category] || 0) + 1;
  }
  return out;
}
