/**
 * 메인 게임 화면.
 * 현장 캔버스 + 대시보드 + 사이드 패널(탭) + 하루 진행 흐름을 담당한다.
 */

import { el, mount, metricDeltaEl } from '../ui/dom.js';
import { toast, openModal, closeModal } from '../ui/Dialog.js';
import { renderDashboard } from '../ui/Dashboard.js';
import { knowledgeEl } from '../ui/KnowledgePanel.js';
import { SiteRenderer } from '../visual/SiteRenderer.js';
import { openEventScene } from './EventScene.js';
import { openSettlement } from './ResultScene.js';
import { officePanel, schedulePanel } from './OfficeScene.js';
import { DAILY_ORDERS } from '../game/ResourceEngine.js';
import { DAY_PHASE, METRIC_LABELS, WEATHER } from '../utils/constants.js';
import { EVENT_MAP, categoryName } from '../data/events/index.js';
import { CHARACTERS, CHARACTER_MAP } from '../data/characters.js';
import { TASK_MAP } from '../data/schedule.js';

const TABS = [
  { id: 'today', label: '오늘' },
  { id: 'schedule', label: '공정표' },
  { id: 'office', label: '사무실' },
  { id: 'people', label: '인물' },
  { id: 'journal', label: '기록' },
  { id: 'system', label: '저장' }
];

export class SiteScene {
  constructor({ root, engine, storage, onEnding, onTitle }) {
    this.root = root;
    this.engine = engine;
    this.storage = storage;
    this.onEnding = onEnding;
    this.onTitle = onTitle;
    this.activeTab = 'today';

    this.dashboard = document.getElementById('dashboard');
    this.sidePanel = document.getElementById('side-panel');
    this.tabbar = document.getElementById('tabbar');
    this.hud = document.getElementById('site-hud');
    this.canvas = document.getElementById('site-canvas');

    this.renderer = new SiteRenderer(this.canvas);
    this._onResize = () => {
      this.renderer.resize();
      this.renderer.renderOnce();
    };
    window.addEventListener('resize', this._onResize);

    this.renderTabs();
    this.refresh();
    this.renderer.start();
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
    this.renderer.stop();
  }

  // ── 렌더링 ──────────────────────────────────────────
  refresh() {
    const s = this.engine.state;
    renderDashboard(this.dashboard, s, this.engine.progress());
    this.renderer.setState(s);
    this.renderer.setDayPhaseRatio(
      { briefing: 0.15, events: 0.4, work: 0.65, settlement: 0.9 }[s.dayPhase] ?? 0.4
    );
    this.renderHud();
    this.renderSide();
    // 캔버스 크기가 이제 확정됐을 수 있으므로 한 번 더 맞춘다
    this.renderer.resize();
  }

  renderHud() {
    const s = this.engine.state;
    const view = this.renderer.view;
    const chips = [
      el('div', { class: 'hud-chip', text: `${view.stageIndex + 1}/${view.stageCount} · ${view.stageLabel}` }),
      el('div', { class: 'hud-chip', text: `출역 ${s.resources.workers}명 · 철근 ${s.resources.rebar} · 거푸집 ${s.resources.formwork}` })
    ];
    for (const a of view.alerts) chips.push(el('div', { class: 'hud-chip bad', text: `${a.icon} ${a.label}` }));
    mount(this.hud, ...chips);
  }

  renderTabs() {
    mount(
      this.tabbar,
      ...TABS.map((tab) =>
        el('button', {
          role: 'tab',
          'aria-selected': String(this.activeTab === tab.id),
          'data-tab': tab.id,
          text: tab.label,
          onClick: () => {
            this.activeTab = tab.id;
            this.renderTabs();
            this.renderSide();
          }
        })
      )
    );
  }

  renderSide() {
    const map = {
      today: () => this.todayPanel(),
      schedule: () => schedulePanel(this.engine),
      office: () => officePanel(this.engine, () => this.refresh()),
      people: () => this.peoplePanel(),
      journal: () => this.journalPanel(),
      system: () => this.systemPanel()
    };
    mount(this.sidePanel, (map[this.activeTab] || map.today)());
  }

  // ── 오늘 패널 ───────────────────────────────────────
  todayPanel() {
    const s = this.engine.state;
    const brief = this.engine.briefing();
    const w = WEATHER[s.weather.today] || WEATHER.clear;

    const nodes = [
      el('div', { class: 'section' }, [
        el('h2', { text: `D+${s.day} 아침 현황판` }),
        el('div', { class: 'card' }, [
          el('div', { class: 'head' }, [
            el('strong', { text: `${w.icon} ${w.name}` }),
            el('span', { class: 'badge info', text: `사건 ${s.todayQueue.length}건` })
          ]),
          el('div', { class: 'desc', text: this.currentWorkText() }),
          brief.warnings.length
            ? el('div', { class: 'faint', style: { color: '#ffb4b4' }, text: `⚠ ${brief.warnings.map((x) => x.label).join(', ')}` })
            : null
        ])
      ])
    ];

    if (s.dayPhase === DAY_PHASE.BRIEFING) {
      nodes.push(
        el('div', { class: 'section' }, [
          el('h2', { text: '오늘의 지시를 정한다' }),
          ...DAILY_ORDERS.map((order) =>
            el('button', {
              class: 'choice',
              'data-action': `order:${order.id}`,
              onClick: () => {
                this.engine.chooseDailyOrder(order.id);
                this.refresh();
              }
            }, [
              el('span', { class: 't', text: order.label }),
              el('span', { class: 'h', text: order.desc }),
              metricDeltaEl(order.impact, METRIC_LABELS)
            ])
          )
        ])
      );
    } else {
      nodes.push(
        el('div', { class: 'section' }, [
          el('h2', { text: '오늘의 사건' }),
          ...(s.todayQueue.length
            ? s.todayQueue.map((id) => {
                const e = EVENT_MAP[id];
                return el('div', {
                  class: 'card clickable',
                  'data-event': id,
                  onClick: () => this.openEvent(id)
                }, [
                  el('div', { class: 'head' }, [
                    el('strong', { text: e.title }),
                    el('span', { class: `badge ${e.severity === 'critical' ? 'bad' : e.severity === 'high' ? 'warn' : 'info'}`, text: categoryName(e.category) })
                  ]),
                  el('div', { class: 'desc', text: e.description.slice(0, 78) + (e.description.length > 78 ? '…' : '') })
                ]);
              })
            : [el('p', { class: 'faint', text: '처리할 사건이 없습니다.' })])
        ]),
        el('div', { class: 'section' }, [
          el('button', {
            class: 'btn-primary',
            style: { width: '100%' },
            text: s.todayQueue.length ? `사건 ${s.todayQueue.length}건을 넘기고 작업 진행` : '오늘 작업 진행',
            'data-action': 'run-work',
            onClick: () => this.runDay()
          })
        ])
      );
    }

    nodes.push(
      el('div', { class: 'section' }, [
        el('h2', { text: '현재 공정 · 다음 공정' }),
        ...this.engine.scheduleView().slice(0, 5).map((t, index) => {
          const st = s.tasks[t.id];
          return el('div', { class: `list-row task-preview ${index === 0 ? 'current' : ''}`, 'data-task-preview': index === 0 ? 'current' : 'next' }, [
            el('span', {}, [
              el('span', { class: `badge ${index === 0 ? 'ok' : ''}`, text: index === 0 ? '현재' : `다음 ${index}` }),
              ' ',
              t.name
            ]),
            el('span', { class: 'badge info', text: `${Math.round(st.progress * 100)}%` })
          ]);
        }),
        ...this.blockedList()
      ])
    );

    return el('div', {}, nodes);
  }

  blockedList() {
    const s = this.engine.state;
    const blocked = Object.entries(s.tasks)
      .filter(([, st]) => st.status === 'blocked' && st.blockedBy?.length)
      .slice(0, 4);
    if (blocked.length === 0) return [];
    return [
      el('h3', { text: '정지된 공정' }),
      ...blocked.map(([id, st]) =>
        el('div', { class: 'list-row' }, [
          el('span', { text: TASK_MAP[id]?.name || id }),
          el('span', { class: 'badge bad', text: st.blockedBy.map((b) => b.label).join(', ') })
        ])
      ),
      el('p', { class: 'faint', text: '사무실 탭에서 관련 문서를 제출하면 풀립니다.' })
    ];
  }

  currentWorkText() {
    const list = this.engine.scheduleView();
    if (list.length === 0) return '오늘 착수 가능한 공정이 없습니다.';
    return `오늘의 작업: ${list.slice(0, 3).map((t) => t.name).join(', ')}`;
  }

  // ── 인물 / 기록 / 저장 패널 ─────────────────────────
  peoplePanel() {
    const s = this.engine.state;
    return el('div', {}, [
      el('div', { class: 'section' }, [
        el('h2', { text: '인물 관계' }),
        el('p', { class: 'faint', text: '전체 신뢰 지표는 아래 인물들의 가중 평균으로 계산됩니다.' }),
        ...CHARACTERS.filter((c) => c.id !== 'player').map((c) => {
          const trust = s.characters[c.id]?.trust ?? 50;
          return el('div', { class: 'person' }, [
            el('div', { class: 'avatar', style: { background: c.color }, text: c.name.slice(0, 1) }),
            el('div', { class: 'info' }, [
              el('div', { class: 'nm', text: `${c.name} · ${trust}` }),
              el('div', { class: 'rl', text: `${c.role} — ${c.goal}` })
            ]),
            el('div', { class: 'tbar' }, [
              el('i', { style: { width: `${trust}%`, background: trust < 35 ? 'var(--danger)' : c.color } })
            ])
          ]);
        })
      ])
    ]);
  }

  journalPanel() {
    const s = this.engine.state;
    const entries = [...s.journal].reverse();
    return el('div', {}, [
      el('div', { class: 'section' }, [
        el('h2', { text: `사건 기록 (${entries.length}건)` }),
        ...(entries.length
          ? entries.map((j) =>
              el('div', {
                class: 'card clickable',
                onClick: () => {
                  const ev = EVENT_MAP[j.eventId];
                  openModal({
                    title: `D+${j.day} ${j.title}`,
                    body: [
                      el('p', { class: 'muted', text: ev?.description || '' }),
                      el('p', { style: { fontWeight: '600' }, text: `선택: ${j.actionLabel}` }),
                      el('p', { class: 'desc', text: j.result }),
                      metricDeltaEl(j.metrics, METRIC_LABELS),
                      knowledgeEl(ev?.knowledge)
                    ],
                    actions: [el('button', { text: '닫기', onClick: closeModal })]
                  });
                }
              }, [
                el('div', { class: 'head' }, [
                  el('strong', { text: `D+${j.day} ${j.title}` }),
                  el('span', { class: `badge ${j.actionId === null ? 'bad' : 'ok'}`, text: j.actionId === null ? '미처리' : '처리' })
                ]),
                el('div', { class: 'desc', text: `→ ${j.actionLabel}` })
              ])
            )
          : [el('p', { class: 'faint', text: '아직 기록이 없습니다.' })])
      ])
    ]);
  }

  systemPanel() {
    const meta = this.storage.meta();
    return el('div', {}, [
      el('div', { class: 'section' }, [
        el('h2', { text: '저장 / 불러오기' }),
        el('p', { class: 'faint', text: meta ? `마지막 저장: D+${meta.day} (${meta.auto ? '자동' : '수동'})` : '저장 없음' }),
        el('div', { class: 'stack' }, [
          el('button', {
            text: '지금 저장',
            'data-action': 'save',
            onClick: () => {
              const r = this.storage.save(this.engine.state, { auto: false });
              toast(r.ok ? '저장했습니다.' : '저장 실패');
              this.renderSide();
            }
          }),
          el('button', {
            class: 'btn-danger',
            text: '저장 초기화',
            'data-action': 'clear-save',
            onClick: () => {
              this.storage.clear();
              toast('저장 데이터를 삭제했습니다.');
              this.renderSide();
            }
          }),
          el('button', { text: '타이틀로 돌아가기', onClick: () => this.onTitle() })
        ]),
        el('p', { class: 'faint', text: '하루가 끝날 때마다 자동 저장됩니다.' })
      ])
    ]);
  }

  // ── 하루 흐름 ───────────────────────────────────────
  openEvent(id) {
    openEventScene(this.engine, id, () => {
      this.refresh();
      if (this.engine.state.todayQueue.length === 0) this.activeTab = 'today';
      this.renderTabs();
      this.renderSide();
    });
  }

  runDay() {
    const s = this.engine.state;
    if (s.todayQueue.length > 0) this.engine.skipRemainingEvents();

    const work = this.engine.runWork();
    const settle = this.engine.settleDay();
    this.refresh();

    openSettlement(this.engine, work, settle, () => {
      // 자동저장은 반드시 "다음 날로 넘어간 뒤"에 한다.
      // 결산 직전에 저장하면 이어하기 때 같은 날의 작업이 중복 실행된다.
      if (s.ending) {
        this.storage.save(s, { auto: true });
        this.onEnding();
        return;
      }
      this.engine.nextDay();
      this.storage.save(this.engine.state, { auto: true });
      this.activeTab = 'today';
      this.renderTabs();
      this.refresh();
      this.autoOpenFirstEvent();
    });
  }

  /** 아침 지시를 고른 직후 사건이 있으면 바로 안내한다 */
  autoOpenFirstEvent() {
    const s = this.engine.state;
    if (s.dayPhase === DAY_PHASE.EVENTS && s.todayQueue.length > 0) {
      const critical = s.todayQueue.filter((id) => EVENT_MAP[id]?.severity === 'critical').length;
      toast(critical ? `긴급 사건 ${critical}건을 포함해 ${s.todayQueue.length}건이 발생했습니다.` : `오늘 ${s.todayQueue.length}건의 사건이 발생했습니다.`);
    }
  }
}
