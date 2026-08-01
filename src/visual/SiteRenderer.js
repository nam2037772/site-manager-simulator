/**
 * 현장 렌더러.
 * Canvas 하나에 하늘 → 지반 → 구조체 → 장비 → 작업자 → 날씨 → 아이콘 순으로 그린다.
 */

import { computeSiteView, drawSite, SITE } from './BuildingRenderer.js';
import { computeWorkers, drawWorkers, drawEquipment } from './Workers.js';
import { drawSky, drawWeather, drawTimeTint, drawAlerts } from './Effects.js';
import { TILE_W, TILE_H } from './iso.js';

export class SiteRenderer {
  constructor(canvas, { reduceMotion = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.view = null;
    this.time = 0;
    this.running = false;
    this.reduceMotion = reduceMotion;
    this.cam = { ox: 0, oy: 0, scale: 1 };
    this._raf = null;
    this._last = 0;
    this.resize();
  }

  resize() {
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width || this.canvas.clientWidth || 800);
    const h = Math.max(220, rect.height || this.canvas.clientHeight || 460);

    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;

    // 현장 전체가 한 화면에 들어오도록 스케일 조정
    const worldW = (SITE.gx + SITE.gy) * (TILE_W / 2);
    const worldH = (SITE.gx + SITE.gy) * (TILE_H / 2) + 120;
    this.cam.scale = Math.min(w / (worldW + 60), h / (worldH + 40), 1.15);
    this.cam.ox = w / 2 + ((SITE.gy - SITE.gx) / 2) * (TILE_W / 2) * this.cam.scale;
    this.cam.oy = h * 0.5 - ((SITE.gx + SITE.gy) / 2) * (TILE_H / 2) * this.cam.scale + 60 * this.cam.scale;
  }

  setState(state) {
    this.view = computeSiteView(state);
    this.dayPhaseRatio = 0.35;
    if (!this.running) this.renderOnce();
  }

  /** 하루 진행에 따른 시간대(0=아침, 1=저녁) */
  setDayPhaseRatio(r) {
    this.dayPhaseRatio = Math.max(0, Math.min(1, r));
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._last = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    const loop = () => {
      if (!this.running) return;
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
      const dt = Math.min(0.05, now - this._last);
      this._last = now;
      if (!this.reduceMotion) this.time += dt;
      this.renderOnce();
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
  }

  renderOnce() {
    const { ctx } = this;
    if (!this.view) return;
    const v = this.view;
    const t = this.time;

    ctx.clearRect(0, 0, this.w, this.h);
    drawSky(ctx, this.w, this.h, v.weather);

    ctx.save();
    drawSite(ctx, this.cam, v, t);
    drawEquipment(ctx, this.cam, v, t);
    drawWorkers(ctx, this.cam, computeWorkers(v, t));
    drawAlerts(ctx, this.cam, v.alerts, t);
    ctx.restore();

    drawTimeTint(ctx, this.w, this.h, this.dayPhaseRatio ?? 0.35);
    drawWeather(ctx, this.w, this.h, v.weather, t);
    // 시각 단계 표시는 DOM HUD(#site-hud)가 담당하므로 캔버스에는 중복해서 그리지 않는다.
  }
}
