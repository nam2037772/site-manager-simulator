/**
 * 게임 엔진 파사드.
 * UI 는 이 클래스만 사용하고 개별 엔진을 직접 호출하지 않는다.
 * DOM 을 참조하지 않으므로 Node 테스트에서도 그대로 구동할 수 있다.
 */

import { createRng, randomSeed } from '../utils/random.js';
import { DAY_PHASE } from '../utils/constants.js';
import { createInitialState, applyMetrics, log } from './GameState.js';
import * as DayCycle from './DayCycle.js';
import * as EventEngine from './EventEngine.js';
import * as ScheduleEngine from './ScheduleEngine.js';
import * as DocumentEngine from './DocumentEngine.js';
import { pendingSummary } from './ConsequenceEngine.js';
import { checkEnding, endingAdvice, endingHighlights, endingStats } from './EndingEngine.js';
import { EVENT_MAP } from '../data/events/index.js';
import { ENDING_MAP } from '../data/endings.js';

export class GameEngine {
  constructor(state = null, seed = null) {
    if (state) {
      this.state = state;
      this.rng = createRng(state.rngState ?? state.seed ?? 1);
    } else {
      const s = seed ?? randomSeed();
      this.state = createInitialState(s);
      this.rng = createRng(s);
    }
    this.listeners = new Set();
  }

  static newGame(seed = null) {
    const engine = new GameEngine(null, seed);
    engine.beginCampaign();
    return engine;
  }

  /** 첫 미팅 종료 후 1일차 시작 */
  beginCampaign() {
    DayCycle.startDay(this.state, this.rng);
    this.state.rngState = this.rng.getState();
    this.emit();
    return this;
  }

  // ── 구독 ────────────────────────────────────────────────
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    this.state.rngState = this.rng.getState();
    for (const fn of this.listeners) fn(this.state);
  }

  // ── 첫 미팅 (게임 시작 시나리오) ─────────────────────────
  /**
   * 첫 미팅에서 확인한 항목을 반영한다.
   * 확인한 항목에 따라 이후 사건의 정보량과 난이도가 달라진다.
   */
  applyMeetingChoices(choiceIds = []) {
    const s = this.state;
    for (const id of choiceIds) {
      s.flags[`meeting.${id}`] = true;
    }
    // 확인하지 않은 항목은 리스크로 남는다
    const ALL = ['contract', 'soil', 'neighbor', 'materials'];
    for (const id of ALL) {
      if (!choiceIds.includes(id)) s.flags[`risk.unchecked-${id}`] = true;
    }
    applyMetrics(s, { stamina: -choiceIds.length * 3 });
    log(s, `첫 미팅에서 ${choiceIds.length}개 항목을 확인했다.`, 'info');
    this.emit();
  }

  // ── 하루 진행 ───────────────────────────────────────────
  briefing() {
    return DayCycle.briefing(this.state);
  }

  chooseDailyOrder(orderId) {
    const r = DayCycle.chooseDailyOrder(this.state, orderId);
    this.emit();
    return r;
  }

  todayEvents() {
    return this.state.todayQueue.map((id) => EVENT_MAP[id]).filter(Boolean);
  }

  openEvent(eventId) {
    const e = EventEngine.openEvent(this.state, eventId);
    this.emit();
    return e;
  }

  activeEventView() {
    const active = this.state.activeEvent;
    if (!active) return null;
    const event = EVENT_MAP[active.eventId];
    return {
      event,
      investigated: active.investigated.slice(),
      reveals: active.reveals.slice(),
      investigations: (event.investigations || []).map((i) => ({
        ...i,
        done: active.investigated.includes(i.id)
      })),
      actions: EventEngine.availableActions(this.state, event, active.investigated)
    };
  }

  investigate(id) {
    const r = EventEngine.investigate(this.state, id);
    this.emit();
    return r;
  }

  chooseAction(id) {
    const r = EventEngine.chooseAction(this.state, id, this.rng);
    this.emit();
    return r;
  }

  deferEvent(eventId) {
    const r = EventEngine.deferEvent(this.state, eventId, this.rng);
    this.emit();
    return r;
  }

  skipRemainingEvents() {
    const r = DayCycle.skipRemainingEvents(this.state, this.rng);
    this.emit();
    return r;
  }

  runWork() {
    const r = DayCycle.runWork(this.state);
    this.emit();
    return r;
  }

  settleDay() {
    const r = DayCycle.settleDay(this.state, this.rng);
    this.emit();
    return r;
  }

  nextDay() {
    const r = DayCycle.advanceDay(this.state, this.rng);
    this.emit();
    return r;
  }

  /** 아침→결산까지 한 번에 (테스트/자동 플레이용) */
  autoPlayDay({ orderId = 'patrol', resolver = null } = {}) {
    const s = this.state;
    if (s.dayPhase === DAY_PHASE.BRIEFING) this.chooseDailyOrder(orderId);

    let guard = 0;
    while (s.todayQueue.length > 0 && guard++ < 10) {
      const eventId = s.todayQueue[0];
      this.openEvent(eventId);
      const view = this.activeEventView();
      if (!view) break;
      const picked = resolver ? resolver(view, s) : null;
      if (picked && picked.investigate) {
        for (const invId of picked.investigate) this.investigate(invId);
      }
      const refreshed = this.activeEventView();
      const actions = refreshed.actions.filter((a) => !a.locked);
      const chosenId =
        (picked && picked.actionId && actions.find((a) => a.id === picked.actionId)?.id) ||
        actions[actions.length - 1]?.id;
      if (chosenId) this.chooseAction(chosenId);
      else this.deferEvent(eventId);
    }

    const work = this.runWork();
    const settle = this.settleDay();
    return { work, settle };
  }

  // ── 조회 ────────────────────────────────────────────────
  get metrics() {
    return this.state.metrics;
  }

  scheduleView() {
    return ScheduleEngine.workableTasks(this.state);
  }

  progress() {
    return ScheduleEngine.scheduleProgress(this.state);
  }

  submitDocument(docId) {
    const r = DocumentEngine.submitDocument(this.state, docId);
    if (r.ok && r.staminaCost) applyMetrics(this.state, { stamina: -r.staminaCost });
    this.emit();
    return r;
  }

  ending() {
    if (!this.state.ending) return null;
    return ENDING_MAP[this.state.ending] || null;
  }

  endingReport() {
    const ending = this.ending() || checkEnding(this.state);
    if (!ending) return null;
    return { ending, highlights: endingHighlights(this.state), stats: endingStats(this.state), advice: endingAdvice(this.state) };
  }

  /** 리뷰/디버그용 */
  debugPending() {
    return pendingSummary(this.state);
  }
}
