/**
 * 엔트리 포인트 — 씬 전환과 저장 연결만 담당한다.
 * 게임 로직은 src/game/*, 데이터는 src/data/*, 그리기는 src/visual/* 에 있다.
 */

import { GameEngine } from './game/GameEngine.js';
import { storage } from './storage/StorageManager.js';
import { renderStart } from './scenes/StartScene.js';
import { renderMeeting } from './scenes/MeetingScene.js';
import { SiteScene } from './scenes/SiteScene.js';
import { renderEnding } from './scenes/ResultScene.js';
import { closeModal, toast } from './ui/Dialog.js';

const scenes = {
  start: document.getElementById('scene-start'),
  meeting: document.getElementById('scene-meeting'),
  game: document.getElementById('scene-game'),
  ending: document.getElementById('scene-ending')
};

let engine = null;
let siteScene = null;

function show(name) {
  for (const [key, node] of Object.entries(scenes)) node.hidden = key !== name;
  document.body.dataset.scene = name;
}

function teardownGame() {
  if (siteScene) {
    siteScene.destroy();
    siteScene = null;
  }
}

function toTitle() {
  closeModal();
  teardownGame();
  renderStart(scenes.start, { storage, onNewGame: startNewGame, onContinue: continueGame });
  show('start');
}

function startNewGame() {
  closeModal();
  teardownGame();
  renderMeeting(scenes.meeting, {
    onStart(choices) {
      engine = GameEngine.newGame();
      engine.applyMeetingChoices(choices);
      storage.save(engine.state, { auto: true });
      enterGame();
    }
  });
  show('meeting');
}

function continueGame() {
  const loaded = storage.load();
  if (!loaded.ok) {
    toast(
      loaded.reason === 'version'
        ? '저장 버전이 달라 불러올 수 없습니다. 새 게임을 시작하십시오.'
        : '저장 데이터를 불러올 수 없습니다.'
    );
    return;
  }
  engine = new GameEngine(loaded.state);
  if (engine.state.ending) {
    enterEnding();
    return;
  }
  enterGame();
  toast(`D+${engine.state.day} 부터 이어서 진행합니다.`);
}

function enterGame() {
  closeModal();
  teardownGame();
  show('game');
  siteScene = new SiteScene({
    root: scenes.game,
    engine,
    storage,
    onEnding: enterEnding,
    onTitle: toTitle
  });
}

function enterEnding() {
  closeModal();
  teardownGame();
  renderEnding(scenes.ending, engine, {
    onRestart: () => {
      storage.clear();
      startNewGame();
    },
    onBackToTitle: toTitle
  });
  show('ending');
}

// 개발/리뷰용 훅 (Playwright 검증과 콘솔 디버깅에 사용)
window.SITE_COMMANDER = {
  get engine() {
    return engine;
  },
  get scene() {
    return siteScene;
  },
  storage,
  startNewGame,
  continueGame,
  enterGame,
  enterEnding
};

toTitle();
