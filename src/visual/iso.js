/**
 * 아이소메트릭 투영과 기본 도형.
 * 외부 자산 없이 Canvas 도형만으로 현장을 그린다.
 */

export const TILE_W = 46;
export const TILE_H = 23;
export const Z_UNIT = 26;

/** 그리드 좌표 → 화면 좌표 */
export function iso(cam, x, y, z = 0) {
  return {
    sx: cam.ox + (x - y) * (TILE_W / 2) * cam.scale,
    sy: cam.oy + (x + y) * (TILE_H / 2) * cam.scale - z * Z_UNIT * cam.scale
  };
}

export function polygon(ctx, points, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

/** 평면 타일(다이아몬드) */
export function tile(ctx, cam, x, y, z, w, d, fill, stroke = null) {
  polygon(
    ctx,
    [iso(cam, x, y, z), iso(cam, x + w, y, z), iso(cam, x + w, y + d, z), iso(cam, x, y + d, z)],
    fill,
    stroke
  );
}

/** 직육면체 */
export function box(ctx, cam, x, y, z, w, d, h, colors) {
  const { top, left, right, stroke = null } = colors;
  // 좌측면 (y+d)
  polygon(
    ctx,
    [
      iso(cam, x, y + d, z + h),
      iso(cam, x + w, y + d, z + h),
      iso(cam, x + w, y + d, z),
      iso(cam, x, y + d, z)
    ],
    left,
    stroke
  );
  // 우측면 (x+w)
  polygon(
    ctx,
    [
      iso(cam, x + w, y, z + h),
      iso(cam, x + w, y + d, z + h),
      iso(cam, x + w, y + d, z),
      iso(cam, x + w, y, z)
    ],
    right,
    stroke
  );
  // 상부면
  polygon(
    ctx,
    [
      iso(cam, x, y, z + h),
      iso(cam, x + w, y, z + h),
      iso(cam, x + w, y + d, z + h),
      iso(cam, x, y + d, z + h)
    ],
    top,
    stroke
  );
}

/** 구덩이(안쪽으로 파인 형태) */
export function pit(ctx, cam, x, y, w, d, depth, colors) {
  const { floor, wallA, wallB } = colors;
  // 바닥
  tile(ctx, cam, x, y, -depth, w, d, floor);
  // 안쪽 벽 2면 (북/서쪽이 보인다)
  polygon(
    ctx,
    [iso(cam, x, y, 0), iso(cam, x + w, y, 0), iso(cam, x + w, y, -depth), iso(cam, x, y, -depth)],
    wallA
  );
  polygon(
    ctx,
    [iso(cam, x, y, 0), iso(cam, x, y + d, 0), iso(cam, x, y + d, -depth), iso(cam, x, y, -depth)],
    wallB
  );
}

/** 선분 (철근·동바리·난간 등) */
export function line3d(ctx, cam, a, b, color, width = 1.5) {
  const p1 = iso(cam, a[0], a[1], a[2]);
  const p2 = iso(cam, b[0], b[1], b[2]);
  ctx.beginPath();
  ctx.moveTo(p1.sx, p1.sy);
  ctx.lineTo(p2.sx, p2.sy);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** 화면상 원 (작업자 등) */
export function dot(ctx, cam, x, y, z, r, color) {
  const p = iso(cam, x, y, z);
  ctx.beginPath();
  ctx.arc(p.sx, p.sy, r * cam.scale, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function label(ctx, cam, x, y, z, text, color = '#fff', font = '11px sans-serif', align = 'center') {
  const p = iso(cam, x, y, z);
  ctx.font = font;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, p.sx, p.sy);
}

/** 두 색 사이 보간 (#rrggbb) */
export function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.substr(i, 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.substr(i, 2), 16));
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
