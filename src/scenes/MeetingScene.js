/**
 * 건축주·발주처 첫 미팅.
 * 여기서 무엇을 확인했는지가 이후 사건의 정보량과 난이도를 바꾼다.
 * (확인하지 않은 항목은 risk.unchecked-* 플래그로 남는다)
 */

import { el, mount } from '../ui/dom.js';
import { CAMPAIGN } from '../data/project.js';

const CHECK_ITEMS = [
  {
    id: 'contract',
    label: '계약조건과 특약사항을 확인한다',
    detail: '설계도서와 내역서의 우선순위, 추가공사 정산 절차를 미리 본다.',
    risk: '확인하지 않으면 추가공사 비용 분쟁 가능성이 커진다.'
  },
  {
    id: 'soil',
    label: '지반조사보고서를 확인한다',
    detail: '시추 위치와 설계 지내력의 근거를 확인한다.',
    risk: '확인하지 않으면 터파기 단계에서 위험이 커진다.'
  },
  {
    id: 'neighbor',
    label: '인근 민원 조건과 도로점용 범위를 확인한다',
    detail: '가설울타리 위치, 통행로, 소음 관련 인허가 조건을 본다.',
    risk: '확인하지 않으면 소음·통행 민원 발생 가능성이 커진다.'
  },
  {
    id: 'materials',
    label: '자재승인·검측 일정 계획을 세운다',
    detail: '철근 승인, 배합설계, 검측 요청 시점을 공정에 맞춰 배치한다.',
    risk: '계획하지 않으면 공정 지연 가능성이 커진다.'
  }
];

const SCRIPT = [
  {
    who: '본사 이규환 상무',
    line: `자네가 이번 ${CAMPAIGN.subtitle} 소장이야. 지상 3층, 연면적 ${CAMPAIGN.grossArea}㎡. 공기는 ${CAMPAIGN.durationDays}일. 크지 않은 현장이지만 그래서 더 티가 나.`
  },
  {
    who: `건축주 ${CAMPAIGN.owner.split(' ').pop()}`,
    line: '비용도 중요하고 품질도 중요합니다. 그런데 임대 계약이 잡혀 있어서요, 준공은 조금이라도 당겨주시면 좋겠습니다.'
  },
  {
    who: '감리 박정담',
    line: '저는 기준과 기록만 봅니다. 검측 절차만 지켜주시면 저는 소장님 편입니다. 반대면 반대고요.'
  },
  {
    who: '설계자 한지우',
    line: '도면에 애매한 부분이 있으면 전화 말고 공문으로 주세요. 그래야 저도 답을 남길 수 있습니다.'
  },
  {
    who: '나 (현장소장)',
    line: '설계도서 인수하겠습니다. 착공 전에 확인할 것부터 정리하죠.'
  }
];

export function renderMeeting(root, { onStart }) {
  const selected = new Set();

  function render() {
    mount(
      root,
      el('div', { class: 'centered' }, [
        el('div', { class: 'title-block' }, [
          el('h1', { text: '첫 미팅', style: { fontSize: '1.8rem' } }),
          el('p', { class: 'sub', text: CAMPAIGN.title }),
          el('p', { class: 'tag', text: '착공 전 · 건축주 · 발주처 · 감리 · 설계자' })
        ]),

        el('div', { class: 'panel' }, [
          ...SCRIPT.map((s) =>
            el('div', { class: 'card' }, [
              el('div', { class: 'head' }, [el('strong', { text: s.who })]),
              el('div', { class: 'desc', text: `"${s.line}"` })
            ])
          )
        ]),

        el('div', { class: 'panel' }, [
          el('h2', { text: '착공 전에 무엇을 확인하겠습니까?' }),
          el('p', {
            class: 'faint',
            text: '확인한 항목은 이후 사건에서 더 많은 정보를 주고, 확인하지 않은 항목은 위험으로 남습니다. 모두 확인해도 되지만 그만큼 체력을 씁니다.'
          }),
          ...CHECK_ITEMS.map((item) =>
            el(
              'button',
              {
                class: `choice ${selected.has(item.id) ? 'done' : ''}`,
                'data-action': `meeting:${item.id}`,
                onClick: () => {
                  if (selected.has(item.id)) selected.delete(item.id);
                  else selected.add(item.id);
                  render();
                }
              },
              [
                el('span', { class: 't', text: `${selected.has(item.id) ? '✔ ' : '☐ '}${item.label} (체력 -3)` }),
                el('span', { class: 'h', text: `${item.detail} — ${item.risk}` })
              ]
            )
          ),
          el('div', { class: 'row end', style: { marginTop: '1rem' } }, [
            el('button', {
              class: 'btn-primary',
              text: `현장으로 (${selected.size}/4 확인)`,
              'data-action': 'meeting-done',
              onClick: () => onStart([...selected])
            })
          ])
        ])
      ])
    );
  }

  render();
}
