/**
 * 저장 관리 (localStorage).
 * 저장 데이터에 버전을 포함하고, 버전이 다르면 불러오지 않는다.
 * localStorage 가 없는 환경(Node 테스트)에서는 메모리 백엔드로 대체된다.
 */

import { SAVE_KEY, SETTINGS_KEY, SAVE_VERSION } from '../utils/constants.js';

function createMemoryBackend() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

function resolveBackend() {
  try {
    if (typeof localStorage !== 'undefined') {
      // 사파리 프라이빗 모드 등에서 setItem 이 던지는 경우를 걸러낸다
      const probe = '__sc_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    }
  } catch {
    /* fall through */
  }
  return createMemoryBackend();
}

export class StorageManager {
  constructor(backend = null) {
    this.backend = backend || resolveBackend();
  }

  hasSave() {
    return this.backend.getItem(SAVE_KEY) !== null;
  }

  save(state, { auto = false } = {}) {
    try {
      const payload = {
        version: SAVE_VERSION,
        savedAt: Date.now(),
        auto,
        state
      };
      this.backend.setItem(SAVE_KEY, JSON.stringify(payload));
      state.meta.savedAt = payload.savedAt;
      return { ok: true, savedAt: payload.savedAt };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  }

  load() {
    const raw = this.backend.getItem(SAVE_KEY);
    if (!raw) return { ok: false, reason: 'empty' };
    try {
      const payload = JSON.parse(raw);
      if (payload.version !== SAVE_VERSION) {
        return { ok: false, reason: 'version', found: payload.version, expected: SAVE_VERSION };
      }
      if (!payload.state || typeof payload.state.day !== 'number') {
        return { ok: false, reason: 'corrupt' };
      }
      return { ok: true, state: payload.state, savedAt: payload.savedAt, auto: payload.auto };
    } catch (err) {
      return { ok: false, reason: 'parse', error: String(err) };
    }
  }

  meta() {
    const raw = this.backend.getItem(SAVE_KEY);
    if (!raw) return null;
    try {
      const payload = JSON.parse(raw);
      return {
        version: payload.version,
        savedAt: payload.savedAt,
        auto: payload.auto,
        day: payload.state?.day ?? null,
        ending: payload.state?.ending ?? null
      };
    } catch {
      return null;
    }
  }

  clear() {
    this.backend.removeItem(SAVE_KEY);
    return { ok: true };
  }

  loadSettings() {
    const raw = this.backend.getItem(SETTINGS_KEY);
    if (!raw) return { reduceMotion: false, showDebug: false };
    try {
      return { reduceMotion: false, showDebug: false, ...JSON.parse(raw) };
    } catch {
      return { reduceMotion: false, showDebug: false };
    }
  }

  saveSettings(settings) {
    try {
      this.backend.setItem(SETTINGS_KEY, JSON.stringify(settings));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  }
}

export const storage = new StorageManager();
