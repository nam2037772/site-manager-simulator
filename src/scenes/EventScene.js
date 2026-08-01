/**
 * 사건 상세 화면.
 * 정보 확인 → 선택지 확장 → 선택 → 결과 순으로 진행한다.
 */

import { el, metricDeltaEl } from '../ui/dom.js';
import { openModal, closeModal } from '../ui/Dialog.js';
import { knowledgeEl } from '../ui/KnowledgePanel.js';
import { METRIC_LABELS } from '../utils/constants.js';
import { CHARACTER_MAP } from '../data/characters.js';
import { categoryName } from '../data/events/index.js';

function actorsLine(actors) {
  if (!actors || actors.length === 0) return null;
  const names = actors.map((id) => (CHARACTER_MAP[id] ? `${CHARACTER_MAP[id].name}(${CHARACTER_MAP[id].role})` : id));
  return el('p', { class: 'faint', text: `관계자: ${names.join(' · ')}` });
}

/**
 * @param {GameEngine} engine
 * @param {string} eventId
 * @param {() => void} onResolved 사건 처리 후 호출
 */
export function openEventScene(engine, eventId, onResolved) {
  engine.openEvent(eventId);
  render();

  function render() {
    const view = engine.activeEventView();
    if (!view) return;
    const { event } = view;

    const body = [
      el('div', { class: 'row', style: { gap: '0.4rem' } }, [
        el('span', { class: 'badge info', text: categoryName(event.category) }),
        event.severity === 'critical' ? el('span', { class: 'badge bad', text: '중대' }) : null,
        event.severity === 'high' ? el('span', { class: 'badge warn', text: '주의' }) : null,
        el('span', { class: 'badge', text: `D+${engine.state.day}` })
      ]),
      el('p', { class: 'desc', text: event.description }),
      actorsLine(event.actors),

      view.investigations.length
        ? el('div', { class: 'section', style: { marginTop: '1rem' } }, [
            el('h2', { text: '① 정보 확인 (체력을 소모합니다)' }),
            ...view.investigations.map((inv) =>
              el(
                'button',
                {
                  class: `choice ${inv.done ? 'done' : ''}`,
                  disabled: inv.done,
                  'data-action': `investigate:${inv.id}`,
                  onClick: () => {
                    engine.investigate(inv.id);
                    render();
                  }
                },
                [
                  el('span', { class: 't', text: `${inv.done ? '✔ ' : ''}${inv.label}` }),
                  el('span', {
                    class: 'h',
                    text: inv.done
                      ? `확인 완료 · 전문 대응 ${view.actions.filter((a) => (a.requires || []).includes(inv.id)).length}개에 활용`
                      : `체력 -${inv.staminaCost} · 확인하면 근거 있는 대응이 열립니다`
                  })
                ]
              )
            )
          ])
        : null,

      view.reveals.length
        ? el(
            'div',
            { class: 'section' },
            view.reveals.map((r) =>
              el('div', { class: 'reveal' }, [
                el('span', { class: 'who', text: r.label }),
                el('span', { text: r.text })
              ])
            )
          )
        : null,

      el('div', { class: 'section' }, [
        el('h2', { text: '② 대응 선택' }),
        ...view.actions.map((action) =>
          el(
            'button',
            {
              class: `choice ${action.locked ? 'locked' : ''}`,
              disabled: action.locked,
              'data-action': `choose:${action.id}`,
              onClick: () => resolve(action.id)
            },
            [
              el('span', { class: 't', text: action.label }),
              el('span', {
                class: 'h',
                text: action.locked ? '🔒 먼저 관련 정보를 확인해야 합니다' : action.hint || ''
              })
            ]
          )
        ),
        el('button', {
          class: 'btn-ghost',
          style: { marginTop: '0.4rem', width: '100%' },
          text: '대응하지 않고 넘긴다 (위험 누적)',
          'data-action': 'defer',
          onClick: () => {
            engine.deferEvent(event.id);
            closeModal();
            onResolved();
          }
        })
      ]),

      knowledgeEl(event.knowledge)
    ];

    openModal({
      title: event.title,
      className: event.severity ? `sev-${event.severity}` : '',
      body,
      dismissible: false
    });
  }

  function resolve(actionId) {
    const result = engine.chooseAction(actionId);
    if (!result.ok) return;
    const event = engine.state.journal[engine.state.journal.length - 1];

    openModal({
      title: '선택 결과',
      body: [
        el('p', { class: 'muted', text: event.title }),
        el('p', { style: { fontWeight: '600' }, text: `→ ${event.actionLabel}` }),
        el('div', { class: 'outcome-box' }, [
          el('strong', { text: '즉시 결과' }),
          el('p', { class: 'desc', text: result.result }),
          metricDeltaEl(result.applied?.metrics, METRIC_LABELS)
        ]),
        result.delayed && result.delayed.length
          ? el('div', { class: 'delayed-warning', 'data-delayed-warning': '' }, [
              el('strong', { text: '⏱ 후속 여파 예약' }),
              el('span', { text: ` D+${Math.min(...result.delayed.map((d) => d.day))} 전후에 이 판단이 다시 문제로 돌아올 수 있습니다.` })
            ])
          : null
      ],
      actions: [
        el('button', {
          class: 'btn-primary',
          text: '계속',
          'data-action': 'result-continue',
          onClick: () => {
            closeModal();
            onResolved();
          }
        })
      ],
      dismissible: false
    });
  }
}
