/**
 * Unified QR Shape & Rendering Engine (Canvas + SVG + EPS).
 * Emits pure M/L/C/Z path strings in module coordinates so Canvas (Path2D),
 * SVG (<path>), and PostScript EPS render identical geometry.
 */
(function (global) {
  'use strict';

  const K = 0.5522847498; // Cubic Bezier constant for circular arcs
  const n = (v) => Number(v.toFixed(4));

  function circlePath(cx, cy, r) {
    const c = r * K;
    return (
      `M ${n(cx + r)} ${n(cy)} ` +
      `C ${n(cx + r)} ${n(cy + c)} ${n(cx + c)} ${n(cy + r)} ${n(cx)} ${n(cy + r)} ` +
      `C ${n(cx - c)} ${n(cy + r)} ${n(cx - r)} ${n(cy + c)} ${n(cx - r)} ${n(cy)} ` +
      `C ${n(cx - r)} ${n(cy - c)} ${n(cx - c)} ${n(cy - r)} ${n(cx)} ${n(cy - r)} ` +
      `C ${n(cx + c)} ${n(cy - r)} ${n(cx + r)} ${n(cy - c)} ${n(cx + r)} ${n(cy)} Z`
    );
  }

  function rectPath(x, y, w, h) {
    return `M ${n(x)} ${n(y)} L ${n(x + w)} ${n(y)} L ${n(x + w)} ${n(y + h)} L ${n(x)} ${n(y + h)} Z`;
  }

  // Per-corner rounded rectangle (radii: topLeft, topRight, bottomRight, bottomLeft)
  function roundCornersPath(x, y, w, h, tl, tr, br, bl) {
    const maxR = Math.min(w, h) / 2;
    tl = Math.min(tl, maxR);
    tr = Math.min(tr, maxR);
    br = Math.min(br, maxR);
    bl = Math.min(bl, maxR);
    const p = [];
    p.push(`M ${n(x + tl)} ${n(y)}`);
    p.push(`L ${n(x + w - tr)} ${n(y)}`);
    if (tr > 0) p.push(`C ${n(x + w - tr * (1 - K))} ${n(y)} ${n(x + w)} ${n(y + tr * (1 - K))} ${n(x + w)} ${n(y + tr)}`);
    p.push(`L ${n(x + w)} ${n(y + h - br)}`);
    if (br > 0) p.push(`C ${n(x + w)} ${n(y + h - br * (1 - K))} ${n(x + w - br * (1 - K))} ${n(y + h)} ${n(x + w - br)} ${n(y + h)}`);
    p.push(`L ${n(x + bl)} ${n(y + h)}`);
    if (bl > 0) p.push(`C ${n(x + bl * (1 - K))} ${n(y + h)} ${n(x)} ${n(y + h - bl * (1 - K))} ${n(x)} ${n(y + h - bl)}`);
    p.push(`L ${n(x)} ${n(y + tl)}`);
    if (tl > 0) p.push(`C ${n(x)} ${n(y + tl * (1 - K))} ${n(x + tl * (1 - K))} ${n(y)} ${n(tl + x)} ${n(y)}`);
    p.push('Z');
    return p.join(' ');
  }

  // Per-corner chamfered (cut) polygon
  function chamferPath(x, y, w, h, tl, tr, br, bl) {
    const p = [];
    p.push(`M ${n(x + tl)} ${n(y)}`);
    p.push(`L ${n(x + w - tr)} ${n(y)}`);
    if (tr > 0) p.push(`L ${n(x + w)} ${n(y + tr)}`);
    p.push(`L ${n(x + w)} ${n(y + h - br)}`);
    if (br > 0) p.push(`L ${n(x + w - br)} ${n(y + h)}`);
    p.push(`L ${n(x + bl)} ${n(y + h)}`);
    if (bl > 0) p.push(`L ${n(x)} ${n(y + h - bl)}`);
    p.push(`L ${n(x)} ${n(y + tl)}`);
    p.push('Z');
    return p.join(' ');
  }

  function diamondPath(cx, cy, rx, ry) {
    return `M ${n(cx)} ${n(cy - ry)} L ${n(cx + rx)} ${n(cy)} L ${n(cx)} ${n(cy + ry)} L ${n(cx - rx)} ${n(cy)} Z`;
  }

  function star4Path(cx, cy, outerR, innerR) {
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const r = i % 2 === 0 ? outerR : innerR;
      pts.push(`${i === 0 ? 'M' : 'L'} ${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`);
    }
    pts.push('Z');
    return pts.join(' ');
  }

  function isFinderCell(r, c, count) {
    return (r < 7 && c < 7) || (r < 7 && c >= count - 7) || (r >= count - 7 && c < 7);
  }

  function isLogoCutoutCell(r, c, count, logoRect) {
    if (!logoRect) return false;
    return c >= logoRect.c0 && c < logoRect.c1 && r >= logoRect.r0 && r < logoRect.r1;
  }

  const BODY_SHAPES = [
    { id: 'square', label: 'Square' },
    { id: 'mosaic', label: 'Mosaic' },
    { id: 'dot', label: 'Dot' },
    { id: 'circle', label: 'Circle' },
    { id: 'circle-zebra', label: 'Zebra H' },
    { id: 'circle-zebra-vertical', label: 'Zebra V' },
    { id: 'circular', label: 'Fluid' },
    { id: 'edge-cut', label: 'Edge Cut' },
    { id: 'edge-cut-smooth', label: 'Edge Smooth' },
    { id: 'japnese', label: 'Brush' },
    { id: 'leaf', label: 'Leaf' },
    { id: 'pointed', label: 'Pointed' },
    { id: 'pointed-edge-cut', label: 'Point Cut' },
    { id: 'pointed-in', label: 'Inward' },
    { id: 'pointed-in-smooth', label: 'In Smooth' },
    { id: 'pointed-smooth', label: 'Soft Point' },
    { id: 'round', label: 'Rounded' },
    { id: 'rounded-in', label: 'Round In' },
    { id: 'rounded-in-smooth', label: 'Liquid' },
    { id: 'rounded-pointed', label: 'Teardrop' },
    { id: 'star', label: 'Star' },
    { id: 'diamond', label: 'Diamond' }
  ];

  const EYE_FRAME_SHAPES = [
    { id: 'frame0', label: 'Square' },
    { id: 'frame1', label: 'Soft Round' },
    { id: 'frame2', label: 'Squircle' },
    { id: 'frame3', label: 'Circle' },
    { id: 'frame4', label: 'Leaf A' },
    { id: 'frame5', label: 'Leaf B' },
    { id: 'frame6', label: 'Corner TL' },
    { id: 'frame7', label: 'Corner BR' },
    { id: 'frame8', label: 'Octagon' },
    { id: 'frame10', label: 'Shield' },
    { id: 'frame11', label: 'Cup' },
    { id: 'frame12', label: 'Segmented' },
    { id: 'frame13', label: 'Notched' },
    { id: 'frame14', label: 'Tilted' },
    { id: 'frame16', label: 'Bold Ring' }
  ];

  const EYE_BALL_SHAPES = [
    { id: 'ball0', label: 'Square' },
    { id: 'ball1', label: 'Rounded' },
    { id: 'ball2', label: 'Squircle' },
    { id: 'ball3', label: 'Circle' },
    { id: 'ball5', label: 'Leaf A' },
    { id: 'ball6', label: 'Leaf B' },
    { id: 'ball7', label: 'Corner TL' },
    { id: 'ball8', label: 'Octagon' },
    { id: 'ball10', label: 'Diamond' },
    { id: 'ball11', label: 'Star' },
    { id: 'ball12', label: 'Clover' },
    { id: 'ball13', label: 'Cross' },
    { id: 'ball14', label: '2x2 Dots' },
    { id: 'ball15', label: 'Pill H' },
    { id: 'ball16', label: 'Pill V' },
    { id: 'ball17', label: 'Shield' },
    { id: 'ball18', label: 'Diagonal' },
    { id: 'ball19', label: 'Target' }
  ];

  function buildBodyPath(modules, count, ox, oy, shapeId, logoRect, ignoreFinders = false) {
    const parts = [];
    const has = (r, c) => {
      if (r < 0 || c < 0 || r >= count || c >= count) return false;
      if ((!ignoreFinders && isFinderCell(r, c, count)) || isLogoCutoutCell(r, c, count, logoRect)) return false;
      return Boolean(modules[r][c]);
    };

    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (!has(r, c)) continue;
        const x = ox + c;
        const y = oy + r;
        const cx = x + 0.5;
        const cy = y + 0.5;
        const top = has(r - 1, c);
        const bot = has(r + 1, c);
        const lft = has(r, c - 1);
        const rgt = has(r, c + 1);

        switch (shapeId) {
          case 'mosaic':
            parts.push(rectPath(x + 0.07, y + 0.07, 0.86, 0.86));
            break;
          case 'dot':
            parts.push(circlePath(cx, cy, 0.45));
            break;
          case 'circle':
            parts.push(circlePath(cx, cy, 0.5));
            break;
          case 'circle-zebra': {
            const tl = !lft ? 0.48 : 0;
            const bl = !lft ? 0.48 : 0;
            const tr = !rgt ? 0.48 : 0;
            const br = !rgt ? 0.48 : 0;
            parts.push(roundCornersPath(x, y + 0.04, 1.002, 0.92, tl, tr, br, bl));
            break;
          }
          case 'circle-zebra-vertical': {
            const tl = !top ? 0.48 : 0;
            const tr = !top ? 0.48 : 0;
            const bl = !bot ? 0.48 : 0;
            const br = !bot ? 0.48 : 0;
            parts.push(roundCornersPath(x + 0.04, y, 0.92, 1.002, tl, tr, br, bl));
            break;
          }
          case 'circular': {
            const tl = !top && !lft ? 0.46 : 0;
            const tr = !top && !rgt ? 0.46 : 0;
            const br = !bot && !rgt ? 0.46 : 0;
            const bl = !bot && !lft ? 0.46 : 0;
            parts.push(roundCornersPath(x, y, 1.002, 1.002, tl, tr, br, bl));
            break;
          }
          case 'edge-cut':
            parts.push(chamferPath(x + 0.01, y + 0.01, 0.98, 0.98, 0.25, 0, 0.25, 0));
            break;
          case 'edge-cut-smooth':
            parts.push(roundCornersPath(x + 0.01, y + 0.01, 0.98, 0.98, 0.36, 0.04, 0.36, 0.04));
            break;
          case 'japnese':
            parts.push(roundCornersPath(x + 0.02, y + 0.14, 0.96, 0.72, 0.22, 0.22, 0.22, 0.22));
            break;
          case 'leaf':
            parts.push(roundCornersPath(x + 0.03, y + 0.03, 0.94, 0.94, 0, 0.47, 0, 0.47));
            break;
          case 'pointed': {
            const tl = !top && !lft ? 0.32 : 0;
            const tr = !top && !rgt ? 0.32 : 0;
            const br = !bot && !rgt ? 0.32 : 0;
            const bl = !bot && !lft ? 0.32 : 0;
            parts.push(chamferPath(x, y, 1.002, 1.002, tl, tr, br, bl));
            break;
          }
          case 'pointed-edge-cut':
            parts.push(chamferPath(x + 0.03, y + 0.03, 0.94, 0.94, 0.12, 0.36, 0.12, 0.36));
            break;
          case 'pointed-in':
            parts.push(
              `M ${n(x + 0.01)} ${n(y + 0.01)} ` +
              `C ${n(cx)} ${n(y + 0.14)} ${n(cx)} ${n(y + 0.14)} ${n(x + 0.99)} ${n(y + 0.01)} ` +
              `C ${n(x + 0.86)} ${n(cy)} ${n(x + 0.86)} ${n(cy)} ${n(x + 0.99)} ${n(y + 0.99)} ` +
              `C ${n(cx)} ${n(y + 0.86)} ${n(cx)} ${n(y + 0.86)} ${n(x + 0.01)} ${n(y + 0.99)} ` +
              `C ${n(x + 0.14)} ${n(cy)} ${n(x + 0.14)} ${n(cy)} ${n(x + 0.01)} ${n(y + 0.01)} Z`
            );
            break;
          case 'pointed-in-smooth': {
            const tl = !top && !lft ? 0.35 : 0;
            const tr = !top && !rgt ? 0.35 : 0;
            const br = !bot && !rgt ? 0.35 : 0;
            const bl = !bot && !lft ? 0.35 : 0;
            parts.push(roundCornersPath(x + 0.03, y + 0.03, 0.94, 0.94, tl, tr, br, bl));
            break;
          }
          case 'pointed-smooth':
            parts.push(roundCornersPath(x + 0.03, y + 0.03, 0.94, 0.94, 0.45, 0.14, 0.45, 0.14));
            break;
          case 'round':
            parts.push(roundCornersPath(x + 0.04, y + 0.04, 0.92, 0.92, 0.28, 0.28, 0.28, 0.28));
            break;
          case 'rounded-in': {
            const tl = !top && !lft ? 0 : 0.3;
            const tr = !top && !rgt ? 0 : 0.3;
            const br = !bot && !rgt ? 0 : 0.3;
            const bl = !bot && !lft ? 0 : 0.3;
            parts.push(roundCornersPath(x, y, 1.002, 1.002, tl, tr, br, bl));
            break;
          }
          case 'rounded-in-smooth': {
            const tl = !top && !lft ? 0.48 : 0;
            const tr = !top && !rgt ? 0.48 : 0;
            const br = !bot && !rgt ? 0.48 : 0;
            const bl = !bot && !lft ? 0.48 : 0;
            parts.push(roundCornersPath(x, y, 1.002, 1.002, tl, tr, br, bl));
            break;
          }
          case 'rounded-pointed':
            parts.push(roundCornersPath(x + 0.03, y + 0.03, 0.94, 0.94, 0.48, 0, 0.48, 0));
            break;
          case 'star':
            parts.push(star4Path(cx, cy, 0.53, 0.28));
            break;
          case 'diamond':
            parts.push(diamondPath(cx, cy, 0.51, 0.51));
            break;
          case 'square':
          default:
            parts.push(rectPath(x, y, 1.003, 1.003));
            break;
        }
      }
    }
    return parts.join(' ');
  }

  function buildSingleEyeFrame(x, y, frameId) {
    switch (frameId) {
      case 'frame1':
        return `${roundCornersPath(x, y, 7, 7, 1.25, 1.25, 1.25, 1.25)} ${roundCornersPath(x + 1, y + 1, 5, 5, 0.72, 0.72, 0.72, 0.72)}`;
      case 'frame2':
        return `${roundCornersPath(x, y, 7, 7, 2.2, 2.2, 2.2, 2.2)} ${roundCornersPath(x + 1, y + 1, 5, 5, 1.4, 1.4, 1.4, 1.4)}`;
      case 'frame3':
        return `${circlePath(x + 3.5, y + 3.5, 3.5)} ${circlePath(x + 3.5, y + 3.5, 2.5)}`;
      case 'frame4':
        return `${roundCornersPath(x, y, 7, 7, 0, 2.5, 0, 2.5)} ${roundCornersPath(x + 1, y + 1, 5, 5, 0, 1.65, 0, 1.65)}`;
      case 'frame5':
        return `${roundCornersPath(x, y, 7, 7, 2.5, 0, 2.5, 0)} ${roundCornersPath(x + 1, y + 1, 5, 5, 1.65, 0, 1.65, 0)}`;
      case 'frame6':
        return `${roundCornersPath(x, y, 7, 7, 0, 2.2, 2.2, 2.2)} ${roundCornersPath(x + 1, y + 1, 5, 5, 0, 1.45, 1.45, 1.45)}`;
      case 'frame7':
        return `${roundCornersPath(x, y, 7, 7, 2.2, 2.2, 0, 2.2)} ${roundCornersPath(x + 1, y + 1, 5, 5, 1.45, 1.45, 0, 1.45)}`;
      case 'frame8':
        return `${chamferPath(x, y, 7, 7, 1.45, 1.45, 1.45, 1.45)} ${chamferPath(x + 1, y + 1, 5, 5, 0.95, 0.95, 0.95, 0.95)}`;
      case 'frame10':
        return `${roundCornersPath(x, y, 7, 7, 2.3, 2.3, 0.35, 0.35)} ${roundCornersPath(x + 1, y + 1, 5, 5, 1.5, 1.5, 0.25, 0.25)}`;
      case 'frame11':
        return `${roundCornersPath(x, y, 7, 7, 0.35, 0.35, 2.3, 2.3)} ${roundCornersPath(x + 1, y + 1, 5, 5, 0.25, 0.25, 1.5, 1.5)}`;
      case 'frame12': {
        const seg = [];
        for (let i = 0; i < 6; i++) {
          seg.push(circlePath(x + 0.5 + i, y + 0.5, 0.53));
          seg.push(circlePath(x + 6.5, y + 0.5 + i, 0.53));
          seg.push(circlePath(x + 6.5 - i, y + 6.5, 0.53));
          seg.push(circlePath(x + 0.5, y + 6.5 - i, 0.53));
        }
        return seg.join(' ');
      }
      case 'frame13':
        return `${chamferPath(x, y, 7, 7, 1.8, 0.35, 1.8, 0.35)} ${chamferPath(x + 1, y + 1, 5, 5, 1.15, 0.2, 1.15, 0.2)}`;
      case 'frame14':
        return `${roundCornersPath(x, y, 7, 7, 2.8, 0.7, 2.8, 0.7)} ${roundCornersPath(x + 1, y + 1, 5, 5, 1.9, 0.4, 1.9, 0.4)}`;
      case 'frame16':
        return `${roundCornersPath(x, y, 7, 7, 2.8, 2.8, 2.8, 2.8)} ${roundCornersPath(x + 1, y + 1, 5, 5, 1.9, 1.9, 1.9, 1.9)}`;
      case 'frame0':
      default:
        return `${rectPath(x, y, 7, 7)} ${rectPath(x + 1, y + 1, 5, 5)}`;
    }
  }

  function buildSingleEyeBall(x, y, ballId) {
    const bx = x + 2;
    const by = y + 2;
    const cx = x + 3.5;
    const cy = y + 3.5;
    switch (ballId) {
      case 'ball1':
        return roundCornersPath(bx, by, 3, 3, 0.65, 0.65, 0.65, 0.65);
      case 'ball2':
        return roundCornersPath(bx, by, 3, 3, 1.05, 1.05, 1.05, 1.05);
      case 'ball3':
        return circlePath(cx, cy, 1.5);
      case 'ball5':
        return roundCornersPath(bx, by, 3, 3, 0, 1.35, 0, 1.35);
      case 'ball6':
        return roundCornersPath(bx, by, 3, 3, 1.35, 0, 1.35, 0);
      case 'ball7':
        return roundCornersPath(bx, by, 3, 3, 0, 1.2, 1.2, 1.2);
      case 'ball8':
        return chamferPath(bx, by, 3, 3, 0.85, 0.85, 0.85, 0.85);
      case 'ball10':
        return diamondPath(cx, cy, 1.55, 1.55);
      case 'ball11':
        return star4Path(cx, cy, 1.65, 0.72);
      case 'ball12':
        return [
          circlePath(cx - 0.68, cy - 0.68, 0.82),
          circlePath(cx + 0.68, cy - 0.68, 0.82),
          circlePath(cx + 0.68, cy + 0.68, 0.82),
          circlePath(cx - 0.68, cy + 0.68, 0.82),
          rectPath(cx - 0.65, cy - 0.65, 1.3, 1.3)
        ].join(' ');
      case 'ball13':
        return [
          roundCornersPath(bx + 0.9, by, 1.2, 3, 0.35, 0.35, 0.35, 0.35),
          roundCornersPath(bx, by + 0.9, 3, 1.2, 0.35, 0.35, 0.35, 0.35)
        ].join(' ');
      case 'ball14':
        return [
          circlePath(bx + 0.78, by + 0.78, 0.78),
          circlePath(bx + 2.22, by + 0.78, 0.78),
          circlePath(bx + 2.22, by + 2.22, 0.78),
          circlePath(bx + 0.78, by + 2.22, 0.78),
          rectPath(bx + 0.85, by + 0.85, 1.3, 1.3)
        ].join(' ');
      case 'ball15':
        return roundCornersPath(bx, by + 0.25, 3, 2.5, 1.25, 1.25, 1.25, 1.25);
      case 'ball16':
        return roundCornersPath(bx + 0.25, by, 2.5, 3, 1.25, 1.25, 1.25, 1.25);
      case 'ball17':
        return roundCornersPath(bx, by, 3, 3, 1.35, 1.35, 0.25, 0.25);
      case 'ball18':
        return roundCornersPath(bx, by, 3, 3, 1.4, 0.3, 1.4, 0.3);
      case 'ball19':
        return `${circlePath(cx, cy, 1.5)} ${circlePath(cx, cy, 1.05)} ${circlePath(cx, cy, 0.78)}`;
      case 'ball0':
      default:
        return rectPath(bx, by, 3, 3);
    }
  }

  function computeLogoMetrics(count, margin, state) {
    if (!state.logo) return null;
    const sizeRatio = Math.max(0.10, Math.min(0.28, Number(state.logoSize) || 0.18));
    const ls = count * sizeRatio;
    const pad = ls * 0.14;
    const tot = ls + pad * 2;
    const cx = margin + count / 2;
    const cy = margin + count / 2;

    let cutoutRect = null;
    if (state.logoRemoveBg) {
      const halfMod = tot / 2;
      const c0 = Math.floor(count / 2 - halfMod);
      const c1 = Math.ceil(count / 2 + halfMod);
      cutoutRect = { c0, c1, r0: c0, r1: c1 };
    }
    return { ls, pad, tot, cx, cy, cutoutRect };
  }

  function buildGeometry(matrix, state) {
    const { modules, count } = matrix;
    const margin = Number(state.margin);
    const total = count + margin * 2;
    const ox = margin;
    const oy = margin;

    const logoMetrics = computeLogoMetrics(count, margin, state);
    const bodyPath = buildBodyPath(
      modules,
      count,
      ox,
      oy,
      state.bodyShape || 'square',
      logoMetrics ? logoMetrics.cutoutRect : null
    );

    const frameId = state.eyeFrameShape || 'frame0';
    const ballId = state.eyeBallShape || 'ball0';
    const eyeCoords = [
      [ox, oy],
      [ox + count - 7, oy],
      [ox, oy + count - 7]
    ];
    const eyeFramePath = eyeCoords.map(([x, y]) => buildSingleEyeFrame(x, y, frameId)).join(' ');
    const eyeBallPath = eyeCoords.map(([x, y]) => buildSingleEyeBall(x, y, ballId)).join(' ');

    return { total, count, margin, ox, oy, bodyPath, eyeFramePath, eyeBallPath, logoMetrics };
  }

  function createCanvasPaint(ctx, geom, state) {
    if (state.colorMode !== 'gradient') return state.fgColor;
    const { ox, oy, count } = geom;
    let grad;
    if (state.gradType === 'radial') {
      const cx = ox + count / 2;
      const cy = oy + count / 2;
      grad = ctx.createRadialGradient(cx, cy, count * 0.06, cx, cy, count * 0.72);
    } else {
      let x0 = ox, y0 = oy, x1 = ox, y1 = oy + count;
      if (state.gradDir === 'lr') { x1 = ox + count; y1 = oy; }
      else if (state.gradDir === 'diag') { x1 = ox + count; y1 = oy + count; }
      grad = ctx.createLinearGradient(x0, y0, x1, y1);
    }
    grad.addColorStop(0, state.gradStart);
    grad.addColorStop(1, state.gradEnd);
    return grad;
  }

  const imageCache = new Map();
  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    if (imageCache.has(src)) return imageCache.get(src);
    const promise = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => { imageCache.delete(src); resolve(null); };
      img.src = src;
    });
    imageCache.set(src, promise);
    return promise;
  }

  async function renderCanvas(canvas, matrix, state, pixelSize, options = {}) {
    const transparent = Boolean(options.transparent);
    const geom = buildGeometry(matrix, state);
    canvas.width = pixelSize;
    canvas.height = pixelSize;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, pixelSize, pixelSize);

    const bgColor = state.colorMode === 'solid' ? state.bgColor : state.gradBg;
    if (!transparent) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, pixelSize, pixelSize);
    }

    const scale = pixelSize / geom.total;
    const fgPaint = createCanvasPaint(ctx, geom, state);
    const eyeFramePaint = state.customEyeColor ? state.eyeFrameColor : fgPaint;
    const eyeBallPaint = state.customEyeColor ? state.eyeBallColor : fgPaint;

    ctx.save();
    ctx.scale(scale, scale);

    if ((state.bodyShape || 'square') === 'square') {
      ctx.restore();
      ctx.save();
      ctx.fillStyle = fgPaint;
      // Pixel-snap square modules so non-integer canvas sizes stay razor-sharp without gray edge blur
      const { modules, count } = matrix;
      const ox = geom.ox, oy = geom.oy;
      const cutout = geom.logoMetrics ? geom.logoMetrics.cutoutRect : null;
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (!modules[r][c] || isFinderCell(r, c, count) || isLogoCutoutCell(r, c, count, cutout)) continue;
          const x0 = Math.round((ox + c) * scale);
          const y0 = Math.round((oy + r) * scale);
          const x1 = Math.round((ox + c + 1) * scale);
          const y1 = Math.round((oy + r + 1) * scale);
          ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        }
      }
      ctx.restore();
      ctx.save();
      ctx.scale(scale, scale);
    } else if (geom.bodyPath) {
      ctx.fillStyle = fgPaint;
      ctx.fill(new Path2D(geom.bodyPath), 'evenodd');
    }

    if ((state.eyeFrameShape || 'frame0') === 'frame0') {
      ctx.restore();
      ctx.save();
      ctx.fillStyle = eyeFramePaint;
      const ox = geom.ox, oy = geom.oy, count = geom.count;
      const eyeCoords = [[ox, oy], [ox + count - 7, oy], [ox, oy + count - 7]];
      const snapRect = (mx, my, mw, mh) => {
        const x0 = Math.round(mx * scale);
        const y0 = Math.round(my * scale);
        const x1 = Math.round((mx + mw) * scale);
        const y1 = Math.round((my + mh) * scale);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      };
      for (const [ex, ey] of eyeCoords) {
        snapRect(ex, ey, 7, 1);
        snapRect(ex, ey + 6, 7, 1);
        snapRect(ex, ey + 1, 1, 5);
        snapRect(ex + 6, ey + 1, 1, 5);
      }
      ctx.restore();
      ctx.save();
      ctx.scale(scale, scale);
    } else {
      ctx.fillStyle = eyeFramePaint;
      ctx.fill(new Path2D(geom.eyeFramePath), 'evenodd');
    }

    if ((state.eyeBallShape || 'ball0') === 'ball0') {
      ctx.restore();
      ctx.save();
      ctx.fillStyle = eyeBallPaint;
      const ox = geom.ox, oy = geom.oy, count = geom.count;
      const eyeCoords = [[ox, oy], [ox + count - 7, oy], [ox, oy + count - 7]];
      for (const [ex, ey] of eyeCoords) {
        const x0 = Math.round((ex + 2) * scale);
        const y0 = Math.round((ey + 2) * scale);
        const x1 = Math.round((ex + 5) * scale);
        const y1 = Math.round((ey + 5) * scale);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
      ctx.restore();
      ctx.save();
      ctx.scale(scale, scale);
    } else {
      ctx.fillStyle = eyeBallPaint;
      ctx.fill(new Path2D(geom.eyeBallPath), 'evenodd');
    }

    // Draw high-quality center logo inside the scaled or pixel-space coordinates
    if (state.logo && geom.logoMetrics) {
      const img = await loadImage(state.logo);
      const { ls, tot, cx, cy } = geom.logoMetrics;
      if (!state.logoRemoveBg) {
        const badgeFill = transparent ? '#ffffff' : bgColor;
        const badgePath = roundCornersPath(cx - tot / 2, cy - tot / 2, tot, tot, tot * 0.2, tot * 0.2, tot * 0.2, tot * 0.2);
        ctx.fillStyle = badgeFill;
        ctx.fill(new Path2D(badgePath));
      }
      ctx.restore();

      if (img) {
        const nw = img.naturalWidth || img.width || 512;
        const nh = img.naturalHeight || img.height || 512;
        const maxSidePx = ls * scale;
        const fitScale = Math.min(maxSidePx / nw, maxSidePx / nh);
        const dw = nw * fitScale;
        const dh = nh * fitScale;
        const dx = cx * scale - dw / 2;
        const dy = cy * scale - dh / 2;

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.restore();
      }
    } else {
      ctx.restore();
    }

    return geom;
  }

  function escapeXml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
    }[ch]));
  }

  function renderSvg(matrix, state) {
    const geom = buildGeometry(matrix, state);
    const { total, ox, oy, count, bodyPath, eyeFramePath, eyeBallPath, logoMetrics } = geom;
    const bgColor = state.colorMode === 'solid' ? state.bgColor : state.gradBg;

    const out = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${total} ${total}" width="${state.quality}" height="${state.quality}" shape-rendering="geometricPrecision">`
    ];

    let fgPaint = escapeXml(state.fgColor);
    if (state.colorMode === 'gradient') {
      if (state.gradType === 'radial') {
        const cx = n(ox + count / 2), cy = n(oy + count / 2), r = n(count * 0.72);
        out.push(`<defs><radialGradient id="qrGrad" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0%" stop-color="${escapeXml(state.gradStart)}"/><stop offset="100%" stop-color="${escapeXml(state.gradEnd)}"/></radialGradient></defs>`);
      } else {
        let gx1 = ox, gy1 = oy, gx2 = ox, gy2 = oy + count;
        if (state.gradDir === 'lr') { gx2 = ox + count; gy2 = oy; }
        else if (state.gradDir === 'diag') { gx2 = ox + count; gy2 = oy + count; }
        out.push(`<defs><linearGradient id="qrGrad" gradientUnits="userSpaceOnUse" x1="${n(gx1)}" y1="${n(gy1)}" x2="${n(gx2)}" y2="${n(gy2)}"><stop offset="0%" stop-color="${escapeXml(state.gradStart)}"/><stop offset="100%" stop-color="${escapeXml(state.gradEnd)}"/></linearGradient></defs>`);
      }
      fgPaint = 'url(#qrGrad)';
    }

    if (!state.transparentBg) {
      out.push(`<rect width="${total}" height="${total}" fill="${escapeXml(bgColor)}"/>`);
    }

    const eyeFramePaint = state.customEyeColor ? escapeXml(state.eyeFrameColor) : fgPaint;
    const eyeBallPaint = state.customEyeColor ? escapeXml(state.eyeBallColor) : fgPaint;

    if (bodyPath) {
      out.push(`<path d="${bodyPath}" fill="${fgPaint}" fill-rule="evenodd"/>`);
    }
    out.push(`<path d="${eyeFramePath}" fill="${eyeFramePaint}" fill-rule="evenodd"/>`);
    out.push(`<path d="${eyeBallPath}" fill="${eyeBallPaint}" fill-rule="evenodd"/>`);

    if (state.logo && logoMetrics) {
      const { ls, tot, cx, cy } = logoMetrics;
      if (!state.logoRemoveBg) {
        const badgeFill = state.transparentBg ? '#ffffff' : bgColor;
        const badgePath = roundCornersPath(cx - tot / 2, cy - tot / 2, tot, tot, tot * 0.2, tot * 0.2, tot * 0.2, tot * 0.2);
        out.push(`<path d="${badgePath}" fill="${escapeXml(badgeFill)}"/>`);
      }
      const href = escapeXml(state.logo);
      out.push(`<image x="${n(cx - ls / 2)}" y="${n(cy - ls / 2)}" width="${n(ls)}" height="${n(ls)}" preserveAspectRatio="xMidYMid meet" href="${href}" xlink:href="${href}"/>`);
    }

    out.push('</svg>');
    return out.join('');
  }

  function hexRgb(hex) {
    const h = (hex || '#000000').replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const num = parseInt(full, 16) || 0;
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function rgb01(hex) {
    return hexRgb(hex).map((v) => (v / 255).toFixed(4));
  }

  function svgPathToPostScript(d, total, pageSize) {
    const tokens = d.match(/[MLCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
    const scale = pageSize / total;
    const ps = ['newpath'];
    let i = 0;
    let cmd = '';
    const tx = (x) => (x * scale).toFixed(3);
    const ty = (y) => (pageSize - y * scale).toFixed(3);

    while (i < tokens.length) {
      if (/^[MLCZ]$/i.test(tokens[i])) {
        cmd = tokens[i++];
        if (cmd === 'Z') {
          ps.push('closepath');
        }
        continue;
      }
      if (cmd === 'M') {
        const x = parseFloat(tokens[i++]), y = parseFloat(tokens[i++]);
        ps.push(`${tx(x)} ${ty(y)} moveto`);
        cmd = 'L';
      } else if (cmd === 'L') {
        const x = parseFloat(tokens[i++]), y = parseFloat(tokens[i++]);
        ps.push(`${tx(x)} ${ty(y)} lineto`);
      } else if (cmd === 'C') {
        const x1 = parseFloat(tokens[i++]), y1 = parseFloat(tokens[i++]);
        const x2 = parseFloat(tokens[i++]), y2 = parseFloat(tokens[i++]);
        const x3 = parseFloat(tokens[i++]), y3 = parseFloat(tokens[i++]);
        ps.push(`${tx(x1)} ${ty(y1)} ${tx(x2)} ${ty(y2)} ${tx(x3)} ${ty(y3)} curveto`);
      } else {
        i++;
      }
    }
    ps.push('eofill');
    return ps.join('\n');
  }

  async function renderEps(matrix, state) {
    const geom = buildGeometry(matrix, state);
    const page = 1000;
    const bgColor = state.colorMode === 'solid' ? state.bgColor : state.gradBg;
    const baseFg = state.colorMode === 'solid' ? state.fgColor : state.gradStart;
    const eyeFrameCol = state.customEyeColor ? state.eyeFrameColor : baseFg;
    const eyeBallCol = state.customEyeColor ? state.eyeBallColor : baseFg;

    const out = [
      '%!PS-Adobe-3.0 EPSF-3.0',
      '%%Creator: QR Wiz',
      '%%LanguageLevel: 2',
      `%%BoundingBox: 0 0 ${page} ${page}`,
      '%%Pages: 1',
      '%%EndComments'
    ];

    const [br, bg, bb] = rgb01(bgColor);
    out.push(`${br} ${bg} ${bb} setrgbcolor 0 0 ${page} ${page} rectfill`);

    const [fr, fg, fb] = rgb01(baseFg);
    out.push(`${fr} ${fg} ${fb} setrgbcolor`);
    if (geom.bodyPath) out.push(svgPathToPostScript(geom.bodyPath, geom.total, page));

    const [efr, efg, efb] = rgb01(eyeFrameCol);
    out.push(`${efr} ${efg} ${efb} setrgbcolor`);
    out.push(svgPathToPostScript(geom.eyeFramePath, geom.total, page));

    const [ebr, ebg, ebb] = rgb01(eyeBallCol);
    out.push(`${ebr} ${ebg} ${ebb} setrgbcolor`);
    out.push(svgPathToPostScript(geom.eyeBallPath, geom.total, page));

    if (state.logo && geom.logoMetrics) {
      const img = await loadImage(state.logo);
      const { ls, tot, cx, cy } = geom.logoMetrics;
      const scale = page / geom.total;
      if (!state.logoRemoveBg) {
        const [lr, lg, lb] = rgb01(bgColor);
        out.push(`${lr} ${lg} ${lb} setrgbcolor`);
        const badgePath = roundCornersPath(cx - tot / 2, cy - tot / 2, tot, tot, tot * 0.2, tot * 0.2, tot * 0.2, tot * 0.2);
        out.push(svgPathToPostScript(badgePath, geom.total, page));
      }
      if (img) {
        const nw = img.naturalWidth || 256;
        const nh = img.naturalHeight || 256;
        const max = 512;
        const imgScale = Math.min(max / nw, max / nh, 1);
        const w = Math.max(1, Math.round(nw * imgScale));
        const h = Math.max(1, Math.round(nh * imgScale));
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const x = c.getContext('2d');
        x.fillStyle = bgColor;
        x.fillRect(0, 0, w, h);
        x.imageSmoothingEnabled = true;
        x.imageSmoothingQuality = 'high';
        x.drawImage(img, 0, 0, w, h);
        const d = x.getImageData(0, 0, w, h).data;
        let hex = '';
        for (let i = 0; i < d.length; i += 4) {
          hex += d[i].toString(16).padStart(2, '0') + d[i + 1].toString(16).padStart(2, '0') + d[i + 2].toString(16).padStart(2, '0');
        }
        const boxPx = ls * scale;
        const fit = Math.min(boxPx / w, boxPx / h);
        const dw = w * fit, dh = h * fit;
        const dx = cx * scale - dw / 2;
        const dy = page - (cy * scale + dh / 2);
        out.push('gsave');
        out.push(`${dx.toFixed(3)} ${dy.toFixed(3)} translate ${dw.toFixed(3)} ${dh.toFixed(3)} scale`);
        out.push(`/picstr ${w * 3} string def`);
        out.push(`${w} ${h} 8 [${w} 0 0 -${h} 0 ${h}] {currentfile picstr readhexstring pop} false 3 colorimage`);
        for (let i = 0; i < hex.length; i += 120) out.push(hex.slice(i, i + 120));
        out.push('grestore');
      }
    }

    out.push('showpage', '%%EOF');
    return out.join('\n');
  }

  /**
   * Builds a clean standalone PDF 1.4 wrapping a crisp high-res JPEG stream.
   */
  function buildPdfFromJpegDataUrl(jpegDataUrl, pixelSize) {
    const b64 = jpegDataUrl.split(',')[1];
    const bin = atob(b64);
    const jpegBytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) jpegBytes[i] = bin.charCodeAt(i);

    const pt = 595; // Square ~A4-width vector page
    const encoder = new TextEncoder();
    const chunks = [];
    const offsets = [];
    let length = 0;

    const pushBytes = (u8) => { chunks.push(u8); length += u8.length; };
    const pushStr = (s) => pushBytes(encoder.encode(s));

    pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    const objStart = (id) => { offsets[id] = length; pushStr(`${id} 0 obj\n`); };

    objStart(1);
    pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    objStart(2);
    pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

    objStart(3);
    pushStr(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt} ${pt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);

    objStart(4);
    pushStr(`<< /Type /XObject /Subtype /Image /Width ${pixelSize} /Height ${pixelSize} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`);
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');

    const contentStream = `q ${pt} 0 0 ${pt} 0 0 cm /Im0 Do Q`;
    objStart(5);
    pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`);

    const xrefPos = length;
    pushStr(`xref\n0 6\n0000000000 65535 f \n`);
    for (let id = 1; id <= 5; id++) {
      pushStr(String(offsets[id]).padStart(10, '0') + ' 00000 n \n');
    }
    pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

    return new Blob(chunks, { type: 'application/pdf' });
  }

  function renderShapeThumbnailSvg(category, id) {
    if (category === 'body') {
      const mini = [
        [1, 1, 0],
        [1, 1, 1],
        [0, 1, 1]
      ];
      const d = buildBodyPath(mini, 3, 0, 0, id, null, true);
      return `<svg viewBox="-0.25 -0.25 3.5 3.5" aria-hidden="true"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></svg>`;
    }
    if (category === 'frame') {
      const d = buildSingleEyeFrame(0, 0, id);
      return `<svg viewBox="-0.4 -0.4 7.8 7.8" aria-hidden="true"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></svg>`;
    }
    const d = buildSingleEyeBall(0, 0, id);
    return `<svg viewBox="1.4 1.4 4.2 4.2" aria-hidden="true"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></svg>`;
  }

  global.QRShapes = Object.freeze({
    BODY_SHAPES,
    EYE_FRAME_SHAPES,
    EYE_BALL_SHAPES,
    renderCanvas,
    renderSvg,
    renderEps,
    buildPdfFromJpegDataUrl,
    renderShapeThumbnailSvg
  });
})(typeof window !== 'undefined' ? window : globalThis);
