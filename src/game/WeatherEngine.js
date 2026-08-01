/**
 * 날씨 엔진.
 * 내일의 "실제 날씨"를 먼저 굴리고, 그와 다를 수 있는 "예보"를 따로 만든다.
 * → 플레이어는 예보를 보고 판단하지만 예보는 빗나갈 수 있다.
 */

import { WEATHER, WEATHER_IDS, WEATHER_SENSITIVE } from '../utils/constants.js';

const BASE_WEIGHTS = {
  clear: 36,
  cloudy: 24,
  rain: 16,
  storm: 6,
  wind: 8,
  heat: 10
};

/** 예보가 빗나갈 때 대체될 후보 */
const NEIGHBORS = {
  clear: ['cloudy', 'heat'],
  cloudy: ['clear', 'rain'],
  rain: ['cloudy', 'storm'],
  storm: ['rain', 'wind'],
  wind: ['cloudy', 'clear'],
  heat: ['clear', 'cloudy']
};

const FORECAST_ACCURACY = 0.75;

export function rollWeather(rng) {
  const items = WEATHER_IDS.map((id) => ({ id, weight: BASE_WEIGHTS[id] || 1 }));
  return rng.pickWeighted(items).id;
}

export function makeForecast(actual, rng) {
  if (rng.chance(FORECAST_ACCURACY)) return actual;
  const alt = NEIGHBORS[actual] || WEATHER_IDS;
  return rng.pick(alt);
}

/** 다음 날 날씨를 결정하고 예보를 갱신한다. */
export function rollNextWeather(state, rng) {
  const actual = rollWeather(rng);
  state.weather.tomorrowActual = actual;
  state.weather.forecast = makeForecast(actual, rng);
  return state.weather;
}

/** 아침에 호출: 어제 정해둔 실제 날씨를 오늘 날씨로 확정한다. */
export function commitTodayWeather(state) {
  state.weather.today = state.weather.tomorrowActual || state.weather.today;
  state.weather.history.push(state.weather.today);
  if (state.weather.history.length > 10) state.weather.history.shift();
  return state.weather.today;
}

export function weatherInfo(id) {
  return WEATHER[id] || WEATHER.clear;
}

/** 이 작업이 오늘 날씨에 민감한가 */
export function isWeatherSensitive(task, weatherId) {
  if (!task.weatherTags || task.weatherTags.length === 0) return false;
  return task.weatherTags.some((tag) => (WEATHER_SENSITIVE[tag] || []).includes(weatherId));
}

/** 오늘 날씨에서 이 작업의 진행 계수 (0 이면 오늘 작업 불가) */
export function weatherWorkFactor(task, weatherId) {
  const w = weatherInfo(weatherId);
  if (!isWeatherSensitive(task, weatherId)) {
    // 민감하지 않아도 악천후면 약간 느려진다
    return 0.85 + 0.15 * w.workFactor;
  }
  // 타설/양중은 폭우·강풍에서 사실상 불가
  if (w.workFactor <= 0.3) return 0;
  return w.workFactor;
}

/** 최근 n일 안에 특정 날씨가 있었는가 */
export function weatherRecent(state, ids, days = 2) {
  const hist = state.weather.history.slice(-days);
  return hist.some((w) => ids.includes(w));
}
