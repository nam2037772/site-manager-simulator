/** 상단 지표 대시보드. */

import { el, mount } from './dom.js';
import { METRIC_KEYS, METRIC_LABELS, METRIC_HINTS, METRIC_WARN, METRIC_CRITICAL, WEATHER } from '../utils/constants.js';

const METRIC_VARS = {
  schedule: 'var(--m-schedule)',
  cost: 'var(--m-cost)',
  quality: 'var(--m-quality)',
  safety: 'var(--m-safety)',
  trust: 'var(--m-trust)',
  stamina: 'var(--m-stamina)'
};

export function renderDashboard(root, state, progress) {
  const w = WEATHER[state.weather.today] || WEATHER.clear;
  const f = WEATHER[state.weather.forecast] || WEATHER.clear;

  mount(
    root,
    el('div', { class: 'dash-day' }, [
      el('span', { class: 'num', text: `D+${state.day}` }),
      el('span', { class: 'of', text: `/ ${state.dayLimit}일` })
    ]),
    el('div', { class: 'dash-weather' }, [
      el('span', { class: 'ico', text: w.icon }),
      el('span', { text: w.name }),
      el('span', { class: 'of', style: { color: 'var(--text-faint)' }, text: `· 내일 예보 ${f.icon} ${f.name}` })
    ]),
    el('div', { class: 'dash-weather' }, [
      el('span', { text: `골조 진행률 ${(progress * 100).toFixed(0)}%` })
    ]),
    el(
      'div',
      { class: 'metrics' },
      METRIC_KEYS.map((key) => {
        const v = state.metrics[key];
        const level = v <= METRIC_CRITICAL ? 'critical' : v <= METRIC_WARN ? 'warn' : '';
        return el('div', { class: `metric ${level}`, title: METRIC_HINTS[key] }, [
          el('div', { class: 'lbl' }, [
            el('span', { text: METRIC_LABELS[key] }),
            el('span', { class: 'val', text: `${Math.round(v)}${level ? ` · ${level === 'critical' ? '위험' : '주의'}` : ''}` })
          ]),
          el('div', { class: 'bar' }, [
            el('i', { style: { width: `${v}%`, background: METRIC_VARS[key] } })
          ])
        ]);
      })
    )
  );
}
