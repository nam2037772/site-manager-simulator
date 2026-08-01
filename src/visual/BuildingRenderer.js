/**
 * 공정 상태 → 현장 시각 단계 변환 + 구조체 렌더링.
 *
 * computeSiteView 는 순수 함수이므로 Node 에서도 테스트할 수 있다.
 * 실제 그리기(drawSite)는 Canvas 2D 컨텍스트를 받는다.
 */

import { TASK_STATUS } from '../utils/constants.js';
import { tile, box, pit, line3d, polygon, iso } from './iso.js';

/** 시각 단계 정의 (최소 8단계 요구 → 15단계 구현) */
export const VISUAL_STAGES = [
  { id: 'empty', label: '빈 대지', task: null },
  { id: 'fence', label: '가설울타리 설치', task: 'site-fence' },
  { id: 'site-office', label: '현장사무실·적치장', task: 'site-office' },
  { id: 'clearing', label: '부지 정리·측량', task: 'site-clearing' },
  { id: 'excavation', label: '터파기', task: 'excavation' },
  { id: 'gravel', label: '잡석지정', task: 'gravel-base' },
  { id: 'blinding', label: '버림콘크리트', task: 'blinding-concrete' },
  { id: 'foundation-rebar', label: '기초 철근', task: 'foundation-rebar' },
  { id: 'foundation-form', label: '기초 거푸집', task: 'foundation-formwork' },
  { id: 'foundation-concrete', label: '기초 콘크리트', task: 'foundation-pour' },
  { id: 'backfill', label: '되메우기', task: 'backfill' },
  { id: 'f1-column-rebar', label: '1층 기둥 철근', task: 'f1-column-rebar' },
  { id: 'f1-shoring', label: '1층 거푸집·동바리', task: 'f1-shoring' },
  { id: 'f1-slab-rebar', label: '2층 바닥 철근', task: 'f1-slab-rebar' },
  { id: 'f1-pour', label: '1층 슬래브 타설', task: 'f1-pour' },
  { id: 'f1-done', label: '1층 골조 완료', task: 'f1-strip' }
];

const PALETTE = {
  groundA: '#6f7a5a',
  groundB: '#77825f',
  dirt: '#8a7550',
  dirtDark: '#6d5b3d',
  pitFloor: '#5f5138',
  pitWallA: '#7a6746',
  pitWallB: '#6a583b',
  gravel: '#9a9488',
  blinding: '#b4b2a8',
  concrete: '#c9c6bb',
  concreteDark: '#a5a298',
  concreteSide: '#b1aea3',
  rebar: '#c86b4a',
  formwork: '#c9a86a',
  formworkSide: '#a98a52',
  shoring: '#9fb0bd',
  fence: '#4f6b8a',
  fenceCap: '#7f9bb8',
  office: '#d8dce2',
  officeRoof: '#4a5568',
  yard: '#7d7565',
  water: '#4b6b7a'
};

function progressOf(state, id) {
  const st = state.tasks[id];
  if (!st) return 0;
  return st.status === TASK_STATUS.DONE ? 1 : st.progress;
}

/**
 * 현재 공정 상태를 렌더러가 쓰는 뷰 모델로 변환한다.
 */
export function computeSiteView(state) {
  const p = (id) => progressOf(state, id);

  let stageIndex = 0;
  VISUAL_STAGES.forEach((stage, i) => {
    if (stage.task && p(stage.task) > 0) stageIndex = Math.max(stageIndex, i);
  });

  const alerts = [];
  const riskFlags = Object.keys(state.flags).filter((k) => k.startsWith('risk.') && state.flags[k]);
  if (state.metrics.safety < 50 || riskFlags.some((f) => /shoring|guardrail|Stop|rush|openPit/i.test(f))) {
    alerts.push({ kind: 'safety', icon: '⚠', label: '안전 위험' });
  }
  if (state.metrics.quality < 55 || riskFlags.some((f) => /cover|rebar|Pour|badMix|Strip|Subgrade/i.test(f))) {
    alerts.push({ kind: 'quality', icon: '◆', label: '품질 이상' });
  }
  if (riskFlags.some((f) => /complaint|noStartNotice|scope|verbal/i.test(f))) {
    alerts.push({ kind: 'admin', icon: '✉', label: '민원·행정' });
  }

  return {
    stageIndex,
    stageId: VISUAL_STAGES[stageIndex].id,
    stageLabel: VISUAL_STAGES[stageIndex].label,
    stageCount: VISUAL_STAGES.length,

    fence: p('site-fence'),
    gate: p('site-gate'),
    office: p('site-office'),
    yard: p('material-yard'),
    signage: p('safety-signage'),
    clearing: p('site-clearing'),
    survey: p('survey'),
    excavation: p('excavation'),
    soilCheck: p('soil-verification'),
    gravel: p('gravel-base'),
    blinding: p('blinding-concrete'),
    footingRebar: p('foundation-rebar'),
    footingEmbedded: p('foundation-embedded'),
    footingForm: p('foundation-formwork'),
    footingInspect: p('foundation-inspection'),
    footingConcrete: p('foundation-pour'),
    footingCuring: p('foundation-curing'),
    backfill: p('backfill'),
    colRebar: p('f1-column-rebar'),
    colForm: p('f1-column-formwork'),
    shoring: p('f1-shoring'),
    slabForm: p('f1-slab-formwork'),
    slabRebar: p('f1-slab-rebar'),
    embedded: p('f1-embedded'),
    slabConcrete: p('f1-pour'),
    slabCuring: p('f1-curing'),
    stripped: p('f1-strip'),

    weather: state.weather.today,
    day: state.day,
    workers: state.resources.workers,
    alerts,
    pouring: state.tasks['foundation-pour']?.status === TASK_STATUS.ACTIVE ||
      state.tasks['f1-pour']?.status === TASK_STATUS.ACTIVE,
    excavating: state.tasks['excavation']?.status === TASK_STATUS.ACTIVE
  };
}

// ── 현장 배치 ────────────────────────────────────────────────
export const SITE = { gx: 14, gy: 12 };
export const BUILDING = { x: 4, y: 3, w: 6, d: 5 };
/** 독립기초 위치 (건물 격자 교차점) */
export const FOOTINGS = [];
for (let i = 0; i <= 2; i++) {
  for (let j = 0; j <= 2; j++) {
    FOOTINGS.push({ x: BUILDING.x + i * (BUILDING.w / 2) - 0.6, y: BUILDING.y + j * (BUILDING.d / 2) - 0.5 });
  }
}

export function drawGround(ctx, cam) {
  for (let x = 0; x < SITE.gx; x++) {
    for (let y = 0; y < SITE.gy; y++) {
      const alt = (x + y) % 2 === 0;
      tile(ctx, cam, x, y, 0, 1, 1, alt ? PALETTE.groundA : PALETTE.groundB);
    }
  }
}

export function drawSite(ctx, cam, v, t = 0) {
  drawGround(ctx, cam);

  // 부지 정리 → 흙바닥
  if (v.clearing > 0) {
    const w = SITE.gx - 2;
    const d = SITE.gy - 2;
    ctx.globalAlpha = Math.min(1, v.clearing);
    tile(ctx, cam, 1, 1, 0.001, w, d, PALETTE.dirt);
    ctx.globalAlpha = 1;
  }

  // 측량 규준틀
  if (v.survey > 0 && v.excavation < 0.4) {
    const b = BUILDING;
    ctx.globalAlpha = Math.min(1, v.survey);
    for (const [a, c] of [
      [[b.x - 0.6, b.y - 0.6, 0], [b.x + b.w + 0.6, b.y - 0.6, 0]],
      [[b.x - 0.6, b.y + b.d + 0.6, 0], [b.x + b.w + 0.6, b.y + b.d + 0.6, 0]],
      [[b.x - 0.6, b.y - 0.6, 0], [b.x - 0.6, b.y + b.d + 0.6, 0]],
      [[b.x + b.w + 0.6, b.y - 0.6, 0], [b.x + b.w + 0.6, b.y + b.d + 0.6, 0]]
    ]) {
      line3d(ctx, cam, a, c, '#e8e2c8', 1.5);
    }
    ctx.globalAlpha = 1;
  }

  // 터파기
  const digDepth = Math.min(1, v.excavation) * 0.9;
  const filled = Math.min(1, v.backfill);
  if (digDepth > 0.02 && filled < 0.98) {
    const b = BUILDING;
    pit(ctx, cam, b.x - 0.8, b.y - 0.8, b.w + 1.6, b.d + 1.6, digDepth * (1 - filled * 0.9), {
      floor: PALETTE.pitFloor,
      wallA: PALETTE.pitWallA,
      wallB: PALETTE.pitWallB
    });
  }

  const base = -digDepth * (1 - filled * 0.9);

  // 잡석 / 버림
  if (v.gravel > 0 && filled < 0.9) {
    ctx.globalAlpha = Math.min(1, v.gravel);
    tile(ctx, cam, BUILDING.x - 0.6, BUILDING.y - 0.6, base + 0.02, BUILDING.w + 1.2, BUILDING.d + 1.2, PALETTE.gravel);
    ctx.globalAlpha = 1;
  }
  if (v.blinding > 0 && filled < 0.9) {
    ctx.globalAlpha = Math.min(1, v.blinding);
    tile(ctx, cam, BUILDING.x - 0.5, BUILDING.y - 0.5, base + 0.06, BUILDING.w + 1, BUILDING.d + 1, PALETTE.blinding);
    ctx.globalAlpha = 1;
  }

  // 기초 (철근 → 거푸집 → 콘크리트)
  for (const f of FOOTINGS) {
    const fw = 1.2;
    const fd = 1.0;
    const fh = 0.42;

    if (v.footingConcrete > 0.05) {
      ctx.globalAlpha = Math.min(1, v.footingConcrete);
      box(ctx, cam, f.x, f.y, base + 0.06, fw, fd, fh, {
        top: PALETTE.concrete,
        left: PALETTE.concreteDark,
        right: PALETTE.concreteSide
      });
      ctx.globalAlpha = 1;
    } else {
      if (v.footingRebar > 0.05) {
        const n = 4;
        // 진행률이 낮아도 보이도록 최소 불투명도를 준다
        ctx.globalAlpha = Math.min(1, 0.45 + v.footingRebar * 0.55);
        for (let i = 0; i <= n; i++) {
          const u = f.x + (fw * i) / n;
          line3d(ctx, cam, [u, f.y, base + 0.1], [u, f.y + fd, base + 0.1], PALETTE.rebar, 1.2);
          const w = f.y + (fd * i) / n;
          line3d(ctx, cam, [f.x, w, base + 0.14], [f.x + fw, w, base + 0.14], PALETTE.rebar, 1.2);
        }
        ctx.globalAlpha = 1;
      }
      if (v.footingForm > 0.05) {
        ctx.globalAlpha = Math.min(1, 0.5 + v.footingForm * 0.5);
        // 거푸집은 네 면 판재로 표현
        box(ctx, cam, f.x - 0.08, f.y - 0.08, base + 0.06, fw + 0.16, 0.08, fh, {
          top: PALETTE.formwork, left: PALETTE.formworkSide, right: PALETTE.formworkSide
        });
        box(ctx, cam, f.x - 0.08, f.y + fd, base + 0.06, fw + 0.16, 0.08, fh, {
          top: PALETTE.formwork, left: PALETTE.formworkSide, right: PALETTE.formworkSide
        });
        box(ctx, cam, f.x - 0.08, f.y, base + 0.06, 0.08, fd, fh, {
          top: PALETTE.formwork, left: PALETTE.formworkSide, right: PALETTE.formworkSide
        });
        box(ctx, cam, f.x + fw, f.y, base + 0.06, 0.08, fd, fh, {
          top: PALETTE.formwork, left: PALETTE.formworkSide, right: PALETTE.formworkSide
        });
        ctx.globalAlpha = 1;
      }
    }
  }

  // 되메우기
  if (filled > 0.02) {
    ctx.globalAlpha = Math.min(1, filled);
    tile(ctx, cam, BUILDING.x - 0.8, BUILDING.y - 0.8, 0.02, BUILDING.w + 1.6, BUILDING.d + 1.6, PALETTE.dirtDark);
    ctx.globalAlpha = 1;
  }

  // 1층 기둥
  const colH = 1.55;
  const colTop = 0.2 + colH;
  for (const f of FOOTINGS) {
    const cx = f.x + 0.35;
    const cy = f.y + 0.28;
    const cw = 0.5;
    const cd = 0.45;

    if (v.slabConcrete > 0.05 || v.stripped > 0.05) {
      box(ctx, cam, cx, cy, 0.2, cw, cd, colH, {
        top: PALETTE.concrete, left: PALETTE.concreteDark, right: PALETTE.concreteSide
      });
    } else if (v.colForm > 0.05) {
      ctx.globalAlpha = Math.min(1, v.colForm);
      box(ctx, cam, cx - 0.05, cy - 0.05, 0.2, cw + 0.1, cd + 0.1, colH * Math.min(1, v.colForm + 0.2), {
        top: PALETTE.formwork, left: PALETTE.formworkSide, right: PALETTE.formworkSide
      });
      ctx.globalAlpha = 1;
    } else if (v.colRebar > 0.05) {
      const h = colH * Math.min(1, v.colRebar);
      ctx.globalAlpha = Math.min(1, v.colRebar + 0.3);
      for (const [dx, dy] of [[0, 0], [cw, 0], [0, cd], [cw, cd]]) {
        line3d(ctx, cam, [cx + dx, cy + dy, 0.2], [cx + dx, cy + dy, 0.2 + h], PALETTE.rebar, 1.6);
      }
      for (let k = 1; k <= 4; k++) {
        const z = 0.2 + (h * k) / 5;
        line3d(ctx, cam, [cx, cy, z], [cx + cw, cy, z], PALETTE.rebar, 1);
        line3d(ctx, cam, [cx + cw, cy, z], [cx + cw, cy + cd, z], PALETTE.rebar, 1);
        line3d(ctx, cam, [cx + cw, cy + cd, z], [cx, cy + cd, z], PALETTE.rebar, 1);
        line3d(ctx, cam, [cx, cy + cd, z], [cx, cy, z], PALETTE.rebar, 1);
      }
      ctx.globalAlpha = 1;
    }
  }

  // 동바리
  if (v.shoring > 0.05 && v.stripped < 0.6) {
    const alpha = Math.min(1, v.shoring) * (1 - Math.min(1, v.stripped));
    ctx.globalAlpha = Math.max(0, alpha);
    for (let i = 0; i <= 5; i++) {
      for (let j = 0; j <= 4; j++) {
        const px = BUILDING.x + (i * BUILDING.w) / 5;
        const py = BUILDING.y + (j * BUILDING.d) / 4;
        line3d(ctx, cam, [px, py, 0.2], [px, py, colTop], PALETTE.shoring, 1.3);
      }
    }
    // 수평 연결재
    for (let j = 0; j <= 4; j++) {
      const py = BUILDING.y + (j * BUILDING.d) / 4;
      line3d(ctx, cam, [BUILDING.x, py, 1.0], [BUILDING.x + BUILDING.w, py, 1.0], PALETTE.shoring, 0.9);
    }
    ctx.globalAlpha = 1;
  }

  // 슬래브 (거푸집 → 철근 → 콘크리트)
  const b = BUILDING;
  if (v.slabConcrete > 0.05) {
    ctx.globalAlpha = Math.min(1, v.slabConcrete);
    box(ctx, cam, b.x - 0.3, b.y - 0.3, colTop, b.w + 0.6, b.d + 0.6, 0.22, {
      top: v.slabCuring > 0 && v.slabCuring < 1 ? '#d5d2c6' : PALETTE.concrete,
      left: PALETTE.concreteDark,
      right: PALETTE.concreteSide
    });
    ctx.globalAlpha = 1;
  } else if (v.slabForm > 0.05) {
    ctx.globalAlpha = Math.min(1, v.slabForm);
    box(ctx, cam, b.x - 0.3, b.y - 0.3, colTop, b.w + 0.6, b.d + 0.6, 0.1, {
      top: PALETTE.formwork, left: PALETTE.formworkSide, right: PALETTE.formworkSide
    });
    ctx.globalAlpha = 1;

    if (v.slabRebar > 0.05) {
      const n = 8;
      ctx.globalAlpha = Math.min(1, v.slabRebar);
      for (let i = 0; i <= n; i++) {
        const u = b.x - 0.3 + ((b.w + 0.6) * i) / n;
        line3d(ctx, cam, [u, b.y - 0.3, colTop + 0.14], [u, b.y + b.d + 0.3, colTop + 0.14], PALETTE.rebar, 1);
      }
      for (let j = 0; j <= 6; j++) {
        const w = b.y - 0.3 + ((b.d + 0.6) * j) / 6;
        line3d(ctx, cam, [b.x - 0.3, w, colTop + 0.17], [b.x + b.w + 0.3, w, colTop + 0.17], PALETTE.rebar, 1);
      }
      ctx.globalAlpha = 1;
    }
    // 매립 슬리브
    if (v.embedded > 0.05) {
      ctx.globalAlpha = Math.min(1, v.embedded);
      for (const [sx, sy] of [[1.2, 1.0], [4.2, 3.4], [2.6, 2.0]]) {
        box(ctx, cam, b.x + sx, b.y + sy, colTop + 0.1, 0.25, 0.25, 0.18, {
          top: '#e0b34d', left: '#b98f34', right: '#c9a041'
        });
      }
      ctx.globalAlpha = 1;
    }
  }

  // 슬래브 단부 안전난간 (해체 전)
  if (v.slabForm > 0.4 && v.stripped < 0.9) {
    const z = colTop + (v.slabConcrete > 0.05 ? 0.22 : 0.1);
    const railColor = '#e2c044';
    const corners = [
      [b.x - 0.3, b.y - 0.3],
      [b.x + b.w + 0.3, b.y - 0.3],
      [b.x + b.w + 0.3, b.y + b.d + 0.3],
      [b.x - 0.3, b.y + b.d + 0.3]
    ];
    for (let i = 0; i < 4; i++) {
      const a = corners[i];
      const c = corners[(i + 1) % 4];
      line3d(ctx, cam, [a[0], a[1], z + 0.38], [c[0], c[1], z + 0.38], railColor, 1.4);
      line3d(ctx, cam, [a[0], a[1], z + 0.2], [c[0], c[1], z + 0.2], railColor, 1);
      line3d(ctx, cam, [a[0], a[1], z], [a[0], a[1], z + 0.42], railColor, 1.4);
    }
  }

  drawTemporaryFacilities(ctx, cam, v);
}

/** 가설 시설물 (울타리·게이트·사무실·적치장) */
function drawTemporaryFacilities(ctx, cam, v) {
  if (v.fence > 0.02) {
    const n = Math.floor(v.fence * (SITE.gx + SITE.gy) * 2);
    let placed = 0;
    const walk = [];
    for (let x = 0; x < SITE.gx; x++) walk.push([x, 0]);
    for (let y = 0; y < SITE.gy; y++) walk.push([SITE.gx - 1, y]);
    for (let x = SITE.gx - 1; x >= 0; x--) walk.push([x, SITE.gy - 1]);
    for (let y = SITE.gy - 1; y >= 0; y--) walk.push([0, y]);

    for (const [x, y] of walk) {
      if (placed++ > n) break;
      // 출입구 자리는 비운다
      if (v.gate > 0.3 && y === SITE.gy - 1 && x >= 6 && x <= 8) continue;
      box(ctx, cam, x, y, 0, 0.9, 0.12, 0.62, {
        top: PALETTE.fenceCap, left: PALETTE.fence, right: '#43597a'
      });
    }
  }

  if (v.office > 0.05) {
    ctx.globalAlpha = Math.min(1, v.office);
    box(ctx, cam, 1.2, 8.4, 0, 2.6, 1.8, 0.85, {
      top: PALETTE.office, left: '#b7bfc9', right: '#c6ced7'
    });
    box(ctx, cam, 1.1, 8.3, 0.85, 2.8, 2.0, 0.12, {
      top: PALETTE.officeRoof, left: '#39404f', right: '#414958'
    });
    ctx.globalAlpha = 1;
  }

  if (v.yard > 0.05) {
    ctx.globalAlpha = Math.min(1, v.yard);
    tile(ctx, cam, 10.6, 7.6, 0.01, 2.6, 3.0, PALETTE.yard);
    // 철근·거푸집 적치 더미
    box(ctx, cam, 10.9, 7.9, 0.01, 2.0, 0.45, 0.22, { top: '#b06a4b', left: '#8d5238', right: '#9d5f41' });
    box(ctx, cam, 10.9, 8.7, 0.01, 2.0, 0.5, 0.3, { top: PALETTE.formwork, left: PALETTE.formworkSide, right: '#b89860' });
    ctx.globalAlpha = 1;
  }

  if (v.signage > 0.2) {
    box(ctx, cam, 6.2, 10.6, 0, 0.12, 0.12, 0.9, { top: '#ddd', left: '#999', right: '#bbb' });
    const p = iso(cam, 6.26, 10.66, 0.9);
    ctx.fillStyle = '#e0b020';
    ctx.fillRect(p.sx - 11 * cam.scale, p.sy - 16 * cam.scale, 22 * cam.scale, 16 * cam.scale);
    ctx.fillStyle = '#333';
    ctx.font = `${Math.round(9 * cam.scale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('안전', p.sx, p.sy - 4 * cam.scale);
  }

  if (v.gate > 0.3) {
    box(ctx, cam, 6, 11.0, 0, 0.16, 0.16, 1.1, { top: '#ccd3da', left: '#7a8794', right: '#8f9aa6' });
    box(ctx, cam, 8.9, 11.0, 0, 0.16, 0.16, 1.1, { top: '#ccd3da', left: '#7a8794', right: '#8f9aa6' });
    polygon(
      ctx,
      [
        iso(cam, 6, 11.05, 1.1),
        iso(cam, 9.05, 11.05, 1.1),
        iso(cam, 9.05, 11.05, 0.92),
        iso(cam, 6, 11.05, 0.92)
      ],
      '#5b6f8c'
    );
  }
}

export { PALETTE };
