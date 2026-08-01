/**
 * 작업자와 장비.
 * 복잡한 애니메이션 대신 "살아 움직이는 느낌"만 만든다.
 */

import { iso, box, line3d, dot } from './iso.js';
import { BUILDING, SITE } from './BuildingRenderer.js';

const CREW_COLORS = {
  rebar: '#e0793f',
  form: '#8fbf6a',
  safety: '#f2d24a',
  supervisor: '#6fc6d8',
  manager: '#f0f0f0'
};

/** 결정론적 의사난수 (id 기반) — 프레임마다 흔들리지 않게 한다 */
function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * 작업자 배치 계산.
 * @param {object} v computeSiteView 결과
 * @param {number} t 시간(초)
 */
export function computeWorkers(v, t) {
  const list = [];
  const count = Math.max(3, Math.min(16, Math.round(v.workers / 2)));

  for (let i = 0; i < count; i++) {
    const r1 = hash01(i + 1);
    const r2 = hash01(i + 91);
    const speed = 0.25 + r1 * 0.4;
    const phase = r2 * Math.PI * 2;

    // 공정 단계에 따라 작업 구역이 달라진다
    let cx;
    let cy;
    let z = 0;
    let type = 'form';

    if (v.stripped > 0.05 || v.slabConcrete > 0.05) {
      cx = BUILDING.x + 0.5 + r1 * (BUILDING.w - 1);
      cy = BUILDING.y + 0.5 + r2 * (BUILDING.d - 1);
      z = 1.95;
      type = i % 3 === 0 ? 'safety' : 'form';
    } else if (v.colRebar > 0.05 || v.slabRebar > 0.05) {
      cx = BUILDING.x + 0.4 + r1 * (BUILDING.w - 0.8);
      cy = BUILDING.y + 0.4 + r2 * (BUILDING.d - 0.8);
      z = 0.2;
      type = 'rebar';
    } else if (v.footingRebar > 0.05 || v.footingForm > 0.05 || v.footingConcrete > 0.05) {
      cx = BUILDING.x + r1 * BUILDING.w;
      cy = BUILDING.y + r2 * BUILDING.d;
      z = -Math.min(1, v.excavation) * 0.85 + 0.1;
      type = v.footingForm > v.footingRebar ? 'form' : 'rebar';
    } else if (v.excavation > 0.05) {
      cx = BUILDING.x - 1 + r1 * (BUILDING.w + 2);
      cy = BUILDING.y + BUILDING.d + 0.8 + r2 * 1.2;
      type = 'form';
    } else {
      cx = 2 + r1 * (SITE.gx - 5);
      cy = 6 + r2 * 4;
      type = i % 4 === 0 ? 'manager' : 'form';
    }

    if (i === 0) type = 'manager';
    if (i === 1 && v.signage > 0.3) type = 'safety';
    if (i === 2 && (v.footingInspect > 0.2 || v.soilCheck > 0.2)) type = 'supervisor';

    const wobble = Math.sin(t * speed + phase);
    list.push({
      x: cx + wobble * 0.35,
      y: cy + Math.cos(t * speed * 0.8 + phase) * 0.3,
      z,
      type,
      bob: Math.abs(Math.sin(t * 3 + phase)) * 0.04
    });
  }
  return list;
}

export function drawWorkers(ctx, cam, workers) {
  for (const w of workers) {
    const color = CREW_COLORS[w.type] || CREW_COLORS.form;
    const p = iso(cam, w.x, w.y, w.z + w.bob);
    const s = cam.scale;

    // 그림자
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy + 1 * s, 4 * s, 2 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fill();

    // 몸통
    ctx.fillStyle = color;
    ctx.fillRect(p.sx - 2.2 * s, p.sy - 9 * s, 4.4 * s, 7 * s);
    // 헬멧
    ctx.beginPath();
    ctx.arc(p.sx, p.sy - 10.5 * s, 2.6 * s, 0, Math.PI * 2);
    ctx.fillStyle = w.type === 'supervisor' ? '#ffffff' : '#f5c53a';
    ctx.fill();
  }
}

/** 장비 (굴착기 / 레미콘 / 펌프카) */
export function drawEquipment(ctx, cam, v, t) {
  // 굴착기
  if (v.excavating || (v.excavation > 0.02 && v.excavation < 1)) {
    const ex = BUILDING.x + BUILDING.w + 1.0;
    const ey = BUILDING.y + 1.2;
    const swing = Math.sin(t * 1.2) * 0.5;
    box(ctx, cam, ex, ey, 0, 1.3, 0.9, 0.32, { top: '#3f4b3a', left: '#2c3529', right: '#354031' });
    box(ctx, cam, ex + 0.2, ey + 0.15, 0.32, 0.85, 0.6, 0.55, { top: '#e2b23c', left: '#b78c26', right: '#c99c30' });
    line3d(ctx, cam, [ex + 0.6, ey + 0.45, 0.85], [ex - 0.9 + swing, ey + 0.45 - swing, 0.35], '#d8a92f', 3);
    line3d(ctx, cam, [ex - 0.9 + swing, ey + 0.45 - swing, 0.35], [ex - 1.5 + swing, ey + 0.45 - swing, -0.1], '#b98f28', 3);
  }

  // 레미콘 + 펌프카
  if (v.pouring) {
    const drive = (t * 0.25) % 1;
    const mx = 1.5 + drive * 2.0;
    box(ctx, cam, mx, 6.0, 0, 1.9, 0.9, 0.35, { top: '#5b6470', left: '#3f4650', right: '#4a525c' });
    box(ctx, cam, mx + 0.4, 6.1, 0.35, 1.1, 0.7, 0.6, { top: '#cfd4da', left: '#a3a9b1', right: '#b8bec5' });

    const px = BUILDING.x - 2.2;
    const py = BUILDING.y + BUILDING.d - 1.0;
    box(ctx, cam, px, py, 0, 1.8, 0.9, 0.4, { top: '#6b4f7a', left: '#4c3857', right: '#573f64' });
    const boomEnd = [BUILDING.x + 1.5, BUILDING.y + 1.5, 2.3 + Math.sin(t) * 0.1];
    line3d(ctx, cam, [px + 0.9, py + 0.45, 0.4], [px + 2.0, py + 0.45, 2.6], '#8d6aa0', 3.5);
    line3d(ctx, cam, [px + 2.0, py + 0.45, 2.6], boomEnd, '#8d6aa0', 3);
    // 타설 연출
    for (let i = 0; i < 6; i++) {
      const f = ((t * 2 + i * 0.17) % 1);
      const zz = boomEnd[2] - f * (boomEnd[2] - 2.0);
      dot(ctx, cam, boomEnd[0], boomEnd[1], zz, 1.6, 'rgba(215,212,200,0.9)');
    }
  }
}
