/** 시작 화면 (새 게임 / 이어하기 / 캠페인 소개 / 저장 초기화). */

import { el, mount } from '../ui/dom.js';
import { toast } from '../ui/Dialog.js';
import { CAMPAIGN, DISCLAIMER } from '../data/project.js';
import { EVENTS } from '../data/events/index.js';
import { activeTasks } from '../data/schedule.js';
import { DOCUMENTS } from '../data/documents.js';
import { ENDINGS } from '../data/endings.js';
import { phaseName } from '../utils/constants.js';

export function renderStart(root, { storage, onNewGame, onContinue }) {
  const meta = storage.meta();

  mount(
    root,
    el('div', { class: 'centered' }, [
      el('div', { class: 'title-block' }, [
        el('h1', { text: 'SITE COMMANDER' }),
        el('p', { class: 'sub', text: '현장소장 시뮬레이터' }),
        el('p', { class: 'tag', text: `첫 캠페인 — ${CAMPAIGN.title}` }),
        el('p', { class: 'faint', text: 'v0.1.0 프로토타입 (수직 슬라이스): 착공 준비 ~ 1층 골조' })
      ]),

      el('div', { class: 'panel' }, [
        el('div', { class: 'menu' }, [
          el('button', { class: 'btn-primary', text: '새 게임 시작', 'data-action': 'new-game', onClick: onNewGame }),
          el('button', {
            text: meta ? `이어하기 (D+${meta.day})` : '이어하기 (저장 없음)',
            disabled: !meta,
            'data-action': 'continue',
            onClick: onContinue
          }),
          meta
            ? el('button', {
                class: 'btn-danger',
                text: '저장 초기화',
                'data-action': 'clear-save',
                onClick: () => {
                  storage.clear();
                  toast('저장 데이터를 삭제했습니다.');
                  renderStart(root, { storage, onNewGame, onContinue });
                }
              })
            : null
        ])
      ]),

      el('div', { class: 'panel' }, [
        el('h2', { text: '캠페인 소개' }),
        el('dl', { class: 'kv' }, [
          el('dt', { text: '공사명' }), el('dd', { text: CAMPAIGN.title }),
          el('dt', { text: '건축주' }), el('dd', { text: `${CAMPAIGN.client} · ${CAMPAIGN.owner}` }),
          el('dt', { text: '시공사' }), el('dd', { text: CAMPAIGN.contractor }),
          el('dt', { text: '감리' }), el('dd', { text: CAMPAIGN.supervisor }),
          el('dt', { text: '구조·규모' }), el('dd', { text: `${CAMPAIGN.structure} / 지상 ${CAMPAIGN.floors.above}층, 지하 없음` }),
          el('dt', { text: '연면적' }), el('dd', { text: `약 ${CAMPAIGN.grossArea}㎡ (층당 약 ${CAMPAIGN.floorArea}㎡)` }),
          el('dt', { text: '기초 형식' }), el('dd', { text: CAMPAIGN.foundation }),
          el('dt', { text: '공사기간' }), el('dd', { text: `${CAMPAIGN.durationDays}일` })
        ]),
        el('h3', { text: '이번 프로토타입에서 플레이 가능한 범위' }),
        el('p', {
          class: 'muted',
          text: `${phaseName(CAMPAIGN.prototypeScope.fromPhase)} → ${phaseName(CAMPAIGN.prototypeScope.toPhase)} (1층 거푸집 해체 완료 시 결과 화면)`
        }),
        el('div', { class: 'row' }, [
          el('span', { class: 'badge', text: `공정 ${activeTasks().length}개` }),
          el('span', { class: 'badge', text: `사건 ${EVENTS.length}개` }),
          el('span', { class: 'badge', text: `문서 ${DOCUMENTS.length}종` }),
          el('span', { class: 'badge', text: `엔딩 ${ENDINGS.length}종` })
        ]),
        el('p', { class: 'faint', text: '2층·3층 골조와 옥상 구조물은 데이터 구조에만 정의되어 있고 아직 플레이할 수 없습니다.' })
      ]),

      el('div', { class: 'panel' }, [
        el('h2', { text: '조작법' }),
        el('p', { class: 'muted', text: '1. 아침에 오늘의 지시를 하나 고릅니다 (순찰 / 서류 / 발주 / 휴식).' }),
        el('p', { class: 'muted', text: '2. 발생한 사건을 눌러 정보를 확인하고 대응을 선택합니다. 정보를 확인해야 더 나은 선택지가 열립니다.' }),
        el('p', { class: 'muted', text: '3. "작업 진행"을 누르면 공정이 하루치 진행되고 결산 화면이 나옵니다.' }),
        el('p', { class: 'muted', text: '4. 공정이 정지되면 "사무실" 탭에서 필요한 문서를 제출하십시오.' }),
        el('div', { class: 'notice', text: DISCLAIMER })
      ])
    ])
  );
}
