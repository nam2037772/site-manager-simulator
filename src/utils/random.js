/**
 * 결정론적 난수.
 * 저장/복원 시 동일한 흐름을 재현하기 위해 state 를 직렬화한다.
 * mulberry32 - 짧고 분포가 무난하며 32bit 정수 하나로 상태를 표현할 수 있다.
 */

export function createRng(seed = 1) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    /** [min, max] 정수 */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** 0~1 확률 판정 */
    chance(p) {
      return next() < p;
    },
    pick(list) {
      if (!list || list.length === 0) return undefined;
      return list[Math.floor(next() * list.length)];
    },
    /** 가중치 선택. items: [{ weight }] */
    pickWeighted(items, weightOf = (x) => x.weight ?? 1) {
      const total = items.reduce((sum, it) => sum + Math.max(0, weightOf(it)), 0);
      if (total <= 0) return undefined;
      let r = next() * total;
      for (const it of items) {
        r -= Math.max(0, weightOf(it));
        if (r <= 0) return it;
      }
      return items[items.length - 1];
    },
    shuffle(list) {
      const arr = list.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
    getState() {
      return state >>> 0;
    },
    setState(s) {
      state = (s >>> 0) || 0x9e3779b9;
    }
  };
}

export function randomSeed() {
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}
