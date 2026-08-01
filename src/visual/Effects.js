/**
 * 날씨·시간대·경고 아이콘 등 화면 효과.
 */

import { iso } from './iso.js';
import { BUILDING } from './BuildingRenderer.js';

const SKY = {
  clear: ['#8fc4e8', '#dbe9f2'],
  cloudy: ['#9aa6b0', '#cdd5db'],
  rain: ['#6f7d89', '#a6b0b8'],
  storm: ['#48525c', '#79838c'],
  wind: ['#8aa0b0', '#c2cdd5'],
  heat: ['#e8b978', '#f3ddb6']
};

export function drawSky(ctx, w, h, weather) {
  const [a, b] = SKY[weather] || SKY.clear;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (weather === 'clear' || weather === 'heat') {
    const sun = ctx.createRadialGradient(w * 0.8, h * 0.15, 4, w * 0.8, h * 0.15, h * 0.35);
    sun.addColorStop(0, weather === 'heat' ? 'rgba(255,220,150,0.85)' : 'rgba(255,246,214,0.75)');
    sun.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
  }
}

/** 날씨 오버레이 (비/폭우/강풍/폭염) */
export function drawWeather(ctx, w, h, weather, t) {
  if (weather === 'rain' || weather === 'storm') {
    const count = weather === 'storm' ? 240 : 110;
    const len = weather === 'storm' ? 22 : 14;
    ctx.strokeStyle = weather === 'storm' ? 'rgba(190,215,235,0.55)' : 'rgba(200,220,235,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const x = ((seed / 233280) * w + t * 60) % w;
      const y = ((((seed * 7) % 233280) / 233280) * h + t * 620) % h;
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.35, y + len);
    }
    ctx.stroke();

    if (weather === 'storm') {
      ctx.fillStyle = 'rgba(20,28,38,0.28)';
      ctx.fillRect(0, 0, w, h);
    }
  }

  if (weather === 'wind') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const y = (h / 9) * (i + 1);
      const off = ((t * 220 + i * 90) % (w + 260)) - 130;
      ctx.beginPath();
      ctx.moveTo(off, y);
      ctx.bezierCurveTo(off + 40, y - 9, off + 80, y + 9, off + 130, y);
      ctx.stroke();
    }
  }

  if (weather === 'heat') {
    ctx.fillStyle = 'rgba(255,170,80,0.13)';
    ctx.fillRect(0, 0, w, h);
  }
}

/** 하루 진행 느낌: 시간대에 따른 옅은 색조 */
export function drawTimeTint(ctx, w, h, dayPhaseRatio) {
  if (dayPhaseRatio < 0.25) {
    ctx.fillStyle = `rgba(255,196,120,${0.18 * (1 - dayPhaseRatio / 0.25)})`;
    ctx.fillRect(0, 0, w, h);
  } else if (dayPhaseRatio > 0.75) {
    ctx.fillStyle = `rgba(90,80,140,${0.22 * ((dayPhaseRatio - 0.75) / 0.25)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

/** 현장 위에 뜨는 경고 아이콘 */
export function drawAlerts(ctx, cam, alerts, t) {
  if (!alerts || alerts.length === 0) return;
  const colors = { safety: '#ff5c5c', quality: '#ffb84d', admin: '#7fb2ff' };

  alerts.forEach((a, i) => {
    const x = BUILDING.x + 1 + i * 2;
    const y = BUILDING.y - 1.6;
    const bob = Math.sin(t * 2 + i) * 0.12;
    const p = iso(cam, x, y, 3.1 + bob);
    const s = cam.scale;

    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, 13 * s, 0, Math.PI * 2);
    ctx.fillStyle = colors[a.kind] || '#ddd';
    ctx.fill();
    ctx.fillStyle = '#1c1f24';
    ctx.font = `bold ${Math.round(14 * s)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(a.icon, p.sx, p.sy + 1);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
  });
}

/** 현재 시각 단계 배지 */
export function drawStageBadge(ctx, w, h, view) {
  const text = `${view.stageIndex + 1}/${view.stageCount}  ${view.stageLabel}`;
  ctx.save();
  ctx.font = '13px sans-serif';
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(16,20,26,0.72)';
  ctx.fillRect(12, h - 38, tw + 24, 26);
  ctx.fillStyle = '#e8eef5';
  ctx.textAlign = 'left';
  ctx.fillText(text, 24, h - 20);
  ctx.restore();
}
