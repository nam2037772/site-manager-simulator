/**
 * 자원 엔진.
 * 이번 범위에서는 세부 단가/회계를 만들지 않는다.
 * 자재 재고, 인원, 장비, 체력, 자금 여유도만 관리한다.
 */

import { clamp } from '../utils/constants.js';
import { weatherInfo } from './WeatherEngine.js';
import { applyMetrics, applyResources, log } from './GameState.js';

/** 하루 지시(아침에 하나 선택) */
export const DAILY_ORDERS = [
  {
    id: 'patrol',
    label: '현장 순찰',
    desc: '직접 돌면서 위험요인과 시공 상태를 본다. 체력을 많이 쓴다.',
    impact: { safety: 3, quality: 2, stamina: -7 },
    apply(state) {
      applyMetrics(state, { safety: 3, quality: 2, stamina: -7 });
      state.flags['today.patrolled'] = true;
      log(state, '현장을 순찰했다. 위험요인 두 건을 현장에서 바로 조치했다.', 'good');
    }
  },
  {
    id: 'paperwork',
    label: '서류 처리',
    desc: '검측요청·자재승인·공문을 밀어붙인다. 문서 승인이 하루 빨라진다.',
    impact: { trust: 1, stamina: -5 },
    apply(state) {
      applyMetrics(state, { trust: 1, stamina: -5 });
      state.flags['today.paperworkBoost'] = true;
      log(state, '밀린 서류를 정리해 제출했다. 승인 절차가 하루 앞당겨진다.', 'good');
    }
  },
  {
    id: 'order-materials',
    label: '자재 발주',
    desc: '철근·거푸집 재고를 보충한다. 원가가 조금 나빠진다.',
    impact: { cost: -3, stamina: -2 },
    apply(state) {
      applyResources(state, { rebar: 16, formwork: 16, concrete: 2 });
      applyMetrics(state, { cost: -3, stamina: -2 });
      log(state, '철근과 거푸집을 발주해 재고를 채웠다.', 'info');
    }
  },
  {
    id: 'rest',
    label: '휴식·정리',
    desc: '사무실에서 숨을 고른다. 체력을 회복하지만 공정이 조금 늦어진다.',
    impact: { stamina: 14, schedule: -1 },
    apply(state) {
      applyMetrics(state, { stamina: 14, schedule: -1 });
      log(state, '오늘은 무리하지 않았다. 머리가 맑아졌다.', 'info');
    }
  }
];

export const DAILY_ORDER_MAP = Object.fromEntries(DAILY_ORDERS.map((o) => [o.id, o]));

/** 하루 유지비/체력 소모 */
export function dailyUpkeep(state) {
  const w = weatherInfo(state.weather.today);
  const staminaLoss = 3 + w.staminaCost;
  applyMetrics(state, { stamina: -staminaLoss });

  // 인원은 매일 소폭 변동 (출역률)
  const base = 22;
  const drift = state.metrics.trust >= 60 ? 1 : -1;
  state.resources.workers = clamp(state.resources.workers + drift, 12, base + 6);

  // 레미콘은 재고가 아니라 타설 당일 배차되는 자원이므로 매일 0 으로 되돌린다.
  // (실제 배차 수량은 ScheduleEngine 이 타설 공정을 실행할 때 채운다)
  state.resources.concrete = 0;

  return { staminaLoss };
}

/** 자재 부족 경고 */
export function resourceWarnings(state) {
  const out = [];
  if (state.resources.rebar < 6) out.push({ key: 'rebar', label: '철근 재고 부족' });
  if (state.resources.formwork < 6) out.push({ key: 'formwork', label: '거푸집 재고 부족' });
  if (state.resources.workers < 14) out.push({ key: 'workers', label: '출역 인원 부족' });
  return out;
}
