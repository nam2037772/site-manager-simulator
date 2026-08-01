/**
 * 하루 결산 화면과 엔딩 화면.
 */

import { el, mount, metricDeltaEl } from '../ui/dom.js';
import { openModal, closeModal } from '../ui/Dialog.js';
import { METRIC_KEYS, METRIC_LABELS, WEATHER, phaseName } from '../utils/constants.js';
import { TASK_MAP } from '../data/schedule.js';
import { DOCUMENT_MAP } from '../data/documents.js';
import { CAMPAIGN, DISCLAIMER } from '../data/project.js';

const LOG_CLASS = { good: 'ok', bad: 'bad', info: 'info' };

/** 하루 결산 모달 */
export function openSettlement(engine, workResult, settleResult, onNext) {
  const s = engine.state;
  const summary = settleResult.summary;
  const w = WEATHER[summary.weather] || WEATHER.clear;
  const fc = WEATHER[summary.forecast] || WEATHER.clear;

  const completed = (workResult.completed || []).map((id) => TASK_MAP[id]?.name || id);
  const progressed = (workResult.progressed || [])
    .filter((p) => p.to < 1)
    .map((p) => ({ name: TASK_MAP[p.taskId]?.name || p.taskId, to: p.to }));
  const idle = (workResult.idleReasons || []).map((r) => `${TASK_MAP[r.taskId]?.name || r.taskId} — ${r.label}`);

  openModal({
    title: `D+${summary.day} 하루 결산`,
    dismissible: false,
    body: [
      el('div', { class: 'row' }, [
        el('span', { class: 'badge', text: `날씨 ${w.icon} ${w.name}` }),
        el('span', { class: 'badge info', text: `내일 예보 ${fc.icon} ${fc.name}` }),
        el('span', { class: 'badge ok', text: `골조 진행률 ${(summary.progress * 100).toFixed(1)}%` })
      ]),

      el('div', { class: 'section', style: { marginTop: '0.9rem' } }, [
        el('h2', { text: '오늘의 공정' }),
        completed.length
          ? el('div', {}, completed.map((n) => el('div', { class: 'list-row' }, [
              el('span', { text: n }),
              el('span', { class: 'badge ok', text: '완료' })
            ])))
          : null,
        progressed.length
          ? el('div', {}, progressed.map((p) => el('div', { class: 'list-row' }, [
              el('span', { text: p.name }),
              el('span', { class: 'badge info', text: `${Math.round(p.to * 100)}%` })
            ])))
          : null,
        !completed.length && !progressed.length
          ? el('p', { class: 'faint', text: '오늘 진행된 공정이 없습니다.' })
          : null,
        idle.length
          ? el('div', { class: 'faint', style: { marginTop: '0.4rem' } }, [
              el('div', { text: '진행되지 못한 작업:' }),
              ...idle.map((t) => el('div', { text: `· ${t}` }))
            ])
          : null
      ]),

      summary.approvedDocs.length
        ? el('div', { class: 'section' }, [
            el('h2', { text: '문서 승인' }),
            ...summary.approvedDocs.map((id) =>
              el('div', { class: 'list-row' }, [
                el('span', { text: DOCUMENT_MAP[id]?.title || id }),
                el('span', { class: 'badge ok', text: '승인' })
              ])
            )
          ])
        : null,

      summary.log.length
        ? el('div', { class: 'section' }, [
            el('h2', { text: '기록' }),
            ...summary.log.map((l) =>
              el('div', { class: 'list-row' }, [
                el('span', { text: l.text }),
                el('span', { class: `badge ${LOG_CLASS[l.kind] || ''}`, text: l.kind === 'bad' ? '주의' : '' })
              ])
            )
          ])
        : null,

      el('div', { class: 'section' }, [
        el('h2', { text: '지표 현황' }),
        el(
          'div',
          { class: 'row' },
          METRIC_KEYS.map((k) =>
            el('span', {
              class: `badge ${summary.metrics[k] <= 30 ? 'bad' : summary.metrics[k] >= 70 ? 'ok' : ''}`,
              text: `${METRIC_LABELS[k]} ${Math.round(summary.metrics[k])}`
            })
          )
        )
      ]),

      summary.risks.length
        ? el('p', { class: 'faint', text: `미해결 위험요인 ${summary.risks.length}건이 남아 있습니다.` })
        : null
    ],
    actions: [
      el('button', {
        class: 'btn-primary',
        text: settleResult.ending ? '결과 보기' : `D+${s.day + 1} 로 진행`,
        'data-action': 'next-day',
        onClick: () => {
          closeModal();
          onNext();
        }
      })
    ]
  });
}

/** 엔딩 화면 */
export function renderEnding(root, engine, { onRestart, onBackToTitle }) {
  const report = engine.endingReport();
  if (!report) return;
  const { ending, highlights, stats, advice } = report;

  mount(
    root,
    el('div', { class: 'centered' }, [
      el('div', { class: 'title-block' }, [
        el('h1', { text: ending.kind === 'clear' ? 'RESULT' : 'GAME OVER', style: { fontSize: '1.6rem' } }),
        el('p', { class: 'sub', text: ending.title }),
        el('p', { class: 'tag', text: ending.summary })
      ]),

      el('div', { class: 'panel' }, [
        el('p', { text: ending.body }),
        el('h3', { text: '최종 지표' }),
        el(
          'div',
          { class: 'row' },
          METRIC_KEYS.map((k) =>
            el('span', {
              class: `badge ${stats.metrics[k] <= 30 ? 'bad' : stats.metrics[k] >= 70 ? 'ok' : ''}`,
              text: `${METRIC_LABELS[k]} ${Math.round(stats.metrics[k])}`
            })
          )
        ),
        el('h3', { text: '기록' }),
        el('dl', { class: 'kv' }, [
          el('dt', { text: '종료 시점' }), el('dd', { text: `D+${stats.day} / ${stats.dayLimit}일` }),
          el('dt', { text: '사고' }), el('dd', { text: `${stats.incidents}건` }),
          el('dt', { text: '검측 승인' }), el('dd', { text: `${stats.inspectionsPassed}건` }),
          el('dt', { text: '검측 생략' }), el('dd', { text: `${stats.inspectionsSkipped}건` }),
          el('dt', { text: '강행한 공정' }), el('dd', { text: `${stats.forcedTasks}건` }),
          el('dt', { text: '처리한 사건' }), el('dd', { text: `${stats.eventsHandled}건` }),
          el('dt', { text: '미처리 사건' }), el('dd', { text: `${stats.eventsIgnored}건` }),
          el('dt', { text: '확인한 정보' }), el('dd', { text: `${stats.investigations}회` })
        ])
      ]),

      el('div', { class: 'panel' }, [
        el('h2', { text: ending.kind === 'fail' ? '왜 실패했나 · 다음 플레이 힌트' : '다음 플레이에서 바꿔볼 것' }),
        ...advice.map((item) =>
          el('div', { class: 'advice-card', 'data-advice': item.key }, [
            el('strong', { text: item.title }),
            el('span', { class: 'badge warn', text: item.reason }),
            el('p', { class: 'muted', text: item.hint })
          ])
        )
      ]),

      el('div', { class: 'panel' }, [
        el('h2', { text: '주요 결정' }),
        highlights.length
          ? el(
              'div',
              {},
              highlights.map((h) =>
                el('div', { class: 'card' }, [
                  el('div', { class: 'head' }, [
                    el('strong', { text: `D+${h.day} ${h.title}` }),
                    h.actionId === null ? el('span', { class: 'badge bad', text: '미처리' }) : null
                  ]),
                  el('div', { class: 'desc', text: `→ ${h.actionLabel}` }),
                  metricDeltaEl(h.metrics, METRIC_LABELS)
                ])
              )
            )
          : el('p', { class: 'faint', text: '기록된 결정이 없습니다.' })
      ]),

      el('div', { class: 'panel' }, [
        el('h2', { text: '이번 캠페인의 범위' }),
        el('p', {
          class: 'muted',
          text: `구현 범위: ${phaseName(CAMPAIGN.prototypeScope.fromPhase)} ~ ${phaseName(
            CAMPAIGN.prototypeScope.toPhase
          )}. ${CAMPAIGN.prototypeScope.note}`
        }),
        el('div', { class: 'notice', text: DISCLAIMER })
      ]),

      el('div', { class: 'row', style: { marginTop: '1rem' } }, [
        el('button', { class: 'btn-primary', text: '다시 플레이', 'data-action': 'restart', onClick: onRestart }),
        el('button', { text: '타이틀로', 'data-action': 'to-title', onClick: onBackToTitle })
      ])
    ])
  );
}
