import {
  FILM_STYLES,
  MAP_PROVIDERS,
  VECTOR_POLYGONS,
} from '@/lib/constants';
import {
  findNearestCity,
  fmtDist,
  interpolateGreatCircle,
  latLngToWorld,
  screenBearing,
  worldToScreen,
} from '@/lib/geo';
import { isInPrivacyZone } from '@/lib/pipeline';
import { tileManager } from '@/lib/tileManager';
import type {
  CameraState,
  City,
  DatePreset,
  PrivacyCluster,
  StudioSettings,
  TransportMode,
  Trip,
  TripAnalytics,
  WorldBounds,
} from '@/types/studio';

export interface RenderContextData {
  settings: StudioSettings;
  activeTrips: Trip[];
  globalBounds: WorldBounds | null;
  analytics: TripAnalytics;
  privacyClusters: PrivacyCluster[];
  datePresets: DatePreset[];
  activeDatePresetId: string;
  routeDuration: number;
  finaleDuration: number;
  posterDuration: number;
  totalDuration: number;
  markerPhotoImg: HTMLImageElement | null;
  tripPhotoImgs?: Record<string, HTMLImageElement>;
  reducedMotion?: boolean;
}

interface HeadPoint {
  x: number;
  y: number;
  lat: number;
  lng: number;
  angle: number;
  color: string;
}

// Pre-generated subtle grain pattern tile (cached per context)
let grainCanvas: HTMLCanvasElement | null = null;
const grainPatternCache = new WeakMap<CanvasRenderingContext2D, CanvasPattern | null>();

function getGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  if (grainPatternCache.has(ctx)) return grainPatternCache.get(ctx) ?? null;

  if (!grainCanvas) {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const g = c.getContext('2d');
    if (g) {
      const img = g.createImageData(c.width, c.height);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.floor(Math.random() * 255);
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 28;
      }
      g.putImageData(img, 0, 0);
      grainCanvas = c;
    }
  }
  const pat = grainCanvas ? ctx.createPattern(grainCanvas, 'repeat') : null;
  grainPatternCache.set(ctx, pat);
  return pat;
}

export function boundsToCam(
  bounds: WorldBounds | null,
  canvasWidth: number,
  canvasHeight: number,
  privacyMask: boolean,
  pad = 0.14,
  providerMaxZ = 9
): CameraState {
  const maxZ = Math.min(providerMaxZ, privacyMask ? 7.6 : 9.0);
  if (!bounds) {
    const w = latLngToWorld(15.5, 79.0);
    return { wx: w.x, wy: w.y, zoom: Math.min(maxZ, 5.0) };
  }
  const cx = (bounds.minWx + bounds.maxWx) / 2;
  const cy = (bounds.minWy + bounds.maxWy) / 2;
  const sx = Math.max(0.005, bounds.maxWx - bounds.minWx);
  const sy = Math.max(0.005, bounds.maxWy - bounds.minWy);
  const uw = canvasWidth * (1 - pad * 2);
  const uh = canvasHeight * (1 - pad * 2.5);
  const z = Math.max(
    2.2,
    Math.min(
      maxZ,
      Math.min(Math.log2(uw / (sx * 256)), Math.log2(uh / (sy * 256)))
    )
  );
  return { wx: cx, wy: cy, zoom: z };
}

function sampleTripWorldPos(trip: Trip, frac: number): { wx: number; wy: number } {
  const targetKm = trip.totalKm * Math.max(0, Math.min(1, frac));
  for (const e of trip.edges) {
    if (targetKm <= e.cumEnd || e === trip.edges[trip.edges.length - 1]) {
      const ep = Math.max(
        0,
        Math.min(1, (targetKm - e.cumStart) / Math.max(0.01, e.distKm))
      );
      return {
        wx: e.fromWorld.x + (e.toWorld.x - e.fromWorld.x) * ep,
        wy: e.fromWorld.y + (e.toWorld.y - e.fromWorld.y) * ep,
      };
    }
  }
  return {
    wx: (trip.bounds.minWx + trip.bounds.maxWx) / 2,
    wy: (trip.bounds.minWy + trip.bounds.maxWy) / 2,
  };
}

export function getTargetCamera(
  t: number,
  data: RenderContextData,
  canvasWidth: number,
  canvasHeight: number
): CameraState {
  const { settings, activeTrips, globalBounds, routeDuration } = data;
  const prov = MAP_PROVIDERS[settings.mapStyle] || MAP_PROVIDERS.satellite;
  const pMaxZ = prov.maxZ || 9;
  if (!activeTrips.length) {
    return boundsToCam(null, canvasWidth, canvasHeight, settings.privacyMask, 0.14, pMaxZ);
  }
  if (settings.cameraMode === 'overview' || t >= routeDuration) {
    return boundsToCam(
      globalBounds,
      canvasWidth,
      canvasHeight,
      settings.privacyMask,
      0.14,
      pMaxZ
    );
  }

  let active = activeTrips[0];
  for (const tr of activeTrips) {
    if (t >= tr.tStart && t <= tr.tEnd) {
      active = tr;
      break;
    }
    if (t > tr.tEnd) active = tr;
  }

  const rawFrac = Math.max(
    0,
    Math.min(1, (t - active.tStart) / Math.max(0.01, active.tEnd - active.tStart))
  );
  // Ease-out arrival hold: finish drawing by 86%, hold camera softly on destination 86% -> 100%
  const frac = Math.min(1, rawFrac / 0.86);

  if (settings.cameraMode === 'cinematic') {
    const pos = sampleTripWorldPos(active, Math.min(1, frac + 0.04));
    const baseCam = boundsToCam(
      active.bounds,
      canvasWidth,
      canvasHeight,
      settings.privacyMask,
      0.16,
      pMaxZ
    );
    const maxZ = Math.min(pMaxZ, settings.privacyMask ? 7.6 : 9.0);
    return {
      wx: pos.wx,
      wy: pos.wy,
      zoom: Math.min(maxZ, baseCam.zoom + 0.65),
    };
  }

  const baseCam = boundsToCam(
    active.bounds,
    canvasWidth,
    canvasHeight,
    settings.privacyMask,
    settings.cameraMode === 'dynamic' ? 0.13 : 0.16,
    pMaxZ
  );

  if (settings.cameraMode === 'dynamic') {
    const arcZoomDrop = Math.sin(frac * Math.PI) * 0.68;
    const pos = sampleTripWorldPos(active, frac);
    const blend = 0.28;
    return {
      wx: baseCam.wx * (1 - blend) + pos.wx * blend,
      wy: baseCam.wy * (1 - blend) + pos.wy * blend,
      zoom: Math.max(2.2, baseCam.zoom - arcZoomDrop + 0.25),
    };
  }

  return baseCam;
}

export function stepCamera(
  cam: CameraState,
  target: CameraState,
  dt: number,
  settings: StudioSettings,
  reducedMotion = false
) {
  if (reducedMotion) {
    cam.wx = target.wx;
    cam.wy = target.wy;
    cam.zoom = target.zoom;
    return;
  }
  const speed =
    settings.cameraMode === 'cinematic'
      ? 4.4
      : settings.cameraMode === 'dynamic'
        ? 3.0
        : 3.6;
  const k = 1 - Math.exp(-speed * dt);
  const provMaxZ = (MAP_PROVIDERS[settings.mapStyle] || MAP_PROVIDERS.satellite).maxZ || 9;
  const maxZ = Math.min(provMaxZ, settings.privacyMask ? 7.6 : 9.0);
  cam.wx += (target.wx - cam.wx) * k;
  cam.wy += (target.wy - cam.wy) * k;
  cam.zoom = Math.max(2.0, Math.min(maxZ, cam.zoom + (target.zoom - cam.zoom) * k));
}

function drawVectorLand(
  ctx: CanvasRenderingContext2D,
  cam: CameraState,
  W: number,
  H: number,
  isLight: boolean
) {
  ctx.fillStyle = isLight ? '#cbd5e1' : '#060c17';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.strokeStyle = isLight ? 'rgba(100,116,139,0.16)' : 'rgba(148,163,184,0.06)';
  ctx.lineWidth = 1;
  for (let lng = -180; lng <= 180; lng += 15) {
    const w1 = latLngToWorld(80, lng);
    const w2 = latLngToWorld(-80, lng);
    const p1 = worldToScreen(w1.x, w1.y, cam, W, H);
    const p2 = worldToScreen(w2.x, w2.y, cam, W, H);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 75; lat += 15) {
    const w1 = latLngToWorld(lat, -180);
    const w2 = latLngToWorld(lat, 180);
    const p1 = worldToScreen(w1.x, w1.y, cam, W, H);
    const p2 = worldToScreen(w2.x, w2.y, cam, W, H);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  ctx.restore();

  const landFill = isLight ? '#e2e8f0' : '#121c2c';
  const landStroke = isLight ? '#94a3b8' : '#233550';

  for (const poly of VECTOR_POLYGONS) {
    ctx.beginPath();
    poly.forEach(([lat, lng], i) => {
      const w = latLngToWorld(lat, lng);
      const p = worldToScreen(w.x, w.y, cam, W, H);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = landFill;
    ctx.fill();
    ctx.strokeStyle = landStroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

// Cache filtered map tiles so ctx.filter runs ONCE per tile instead of 60x/sec
const filteredTileCache = new Map<string, HTMLCanvasElement>();
const MAX_FILTERED_CACHE = 320;

function getFilteredTile(
  url: string,
  img: HTMLImageElement,
  filter: string
): CanvasImageSource {
  if (!filter || filter === 'none' || typeof document === 'undefined') {
    return img;
  }
  const key = `${filter}|${url}`;
  const cached = filteredTileCache.get(key);
  if (cached) return cached;

  const off = document.createElement('canvas');
  off.width = img.naturalWidth || img.width || 256;
  off.height = img.naturalHeight || img.height || 256;
  const g = off.getContext('2d');
  if (!g) return img;
  g.filter = filter;
  g.drawImage(img, 0, 0, off.width, off.height);
  filteredTileCache.set(key, off);
  if (filteredTileCache.size > MAX_FILTERED_CACHE) {
    const oldest = filteredTileCache.keys().next().value;
    if (oldest) filteredTileCache.delete(oldest);
  }
  return off;
}

// Per-context gradient caches (avoids allocating CanvasGradient every frame)
interface GradientSet {
  w: number;
  h: number;
  vignette: number;
  topG: CanvasGradient;
  botG: CanvasGradient;
  vigG: CanvasGradient | null;
}
const gradientCache = new WeakMap<CanvasRenderingContext2D, GradientSet>();

function getGradients(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  vignette: number
): GradientSet {
  const existing = gradientCache.get(ctx);
  if (
    existing &&
    existing.w === W &&
    existing.h === H &&
    existing.vignette === vignette
  ) {
    return existing;
  }
  const topG = ctx.createLinearGradient(0, 0, 0, H * 0.22);
  topG.addColorStop(0, 'rgba(5,8,15,0.78)');
  topG.addColorStop(1, 'rgba(5,8,15,0)');

  const botG = ctx.createLinearGradient(0, H * 0.78, 0, H);
  botG.addColorStop(0, 'rgba(5,8,15,0)');
  botG.addColorStop(1, 'rgba(5,8,15,0.82)');

  let vigG: CanvasGradient | null = null;
  if (vignette > 0) {
    vigG = ctx.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.35,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.72
    );
    vigG.addColorStop(0, 'rgba(0,0,0,0)');
    vigG.addColorStop(1, `rgba(4,6,12,${(vignette / 100) * 0.65})`);
  }

  const next = { w: W, h: H, vignette, topG, botG, vigG };
  gradientCache.set(ctx, next);
  return next;
}

function drawMapTiles(
  ctx: CanvasRenderingContext2D,
  cam: CameraState,
  settings: StudioSettings,
  W: number,
  H: number
) {
  const prov = MAP_PROVIDERS[settings.mapStyle] || MAP_PROVIDERS.satellite;
  const z = Math.max(1, Math.min(prov.maxZ, Math.round(cam.zoom)));
  const n = Math.pow(2, z);
  const scale = Math.pow(2, cam.zoom) * 256;
  const tilePx = scale / n;

  const isLight = settings.mapStyle === 'positron';
  drawVectorLand(ctx, cam, W, H, isLight);

  if (prov.url) {
    const lW = cam.wx - W / 2 / scale;
    const rW = cam.wx + W / 2 / scale;
    const tW = cam.wy - H / 2 / scale;
    const bW = cam.wy + H / 2 / scale;
    const minTx = Math.floor(lW * n);
    const maxTx = Math.floor(rW * n);
    const minTy = Math.max(0, Math.floor(tW * n));
    const maxTy = Math.min(n - 1, Math.floor(bW * n));

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const wx = ((tx % n) + n) % n;
        const sx = W / 2 + (tx / n - cam.wx) * scale;
        const sy = H / 2 + (ty / n - cam.wy) * scale;
        const tileUrl = prov.url(z, wx, ty);
        const entry = tileManager.requestTile(tileUrl);
        const nowPerf = typeof performance !== 'undefined' ? performance.now() : 0;
        const fade =
          entry.status === 'loaded' && entry.loadedAt > 0
            ? Math.min(1, (nowPerf - entry.loadedAt) / 160)
            : 1;

        // Draw parent fallback when tile is loading OR mid cross-fade
        if (entry.status !== 'loaded' || fade < 1) {
          for (let pz = z - 1; pz >= 1; pz--) {
            const f = Math.pow(2, z - pz);
            const pUrl = prov.url(pz, Math.floor(wx / f), Math.floor(ty / f));
            const pe = tileManager.getCached(pUrl);
            if (pe && pe.status === 'loaded') {
              const pSrc = getFilteredTile(pUrl, pe.img, prov.filter);
              const sw = pe.img.width / f;
              const sh = pe.img.height / f;
              ctx.drawImage(
                pSrc,
                (wx % f) * sw,
                (ty % f) * sh,
                sw,
                sh,
                sx - 0.5,
                sy - 0.5,
                tilePx + 1,
                tilePx + 1
              );
              break;
            }
          }
        }

        if (entry.status === 'loaded') {
          const src = getFilteredTile(tileUrl, entry.img, prov.filter);
          if (fade < 1) {
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.drawImage(src, sx - 0.5, sy - 0.5, tilePx + 1, tilePx + 1);
            ctx.restore();
          } else {
            ctx.drawImage(src, sx - 0.5, sy - 0.5, tilePx + 1, tilePx + 1);
          }
        }

        if (prov.overlay) {
          const ov = tileManager.requestTile(prov.overlay(z, wx, ty));
          if (ov.status === 'loaded') {
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            ctx.globalAlpha = 0.85;
            ctx.drawImage(ov.img, sx - 0.5, sy - 0.5, tilePx + 1, tilePx + 1);
            ctx.restore();
          }
        }
      }
    }
  }

  const fs = FILM_STYLES[settings.filmStyle];
  if (fs && fs.tint) {
    ctx.fillStyle = fs.tint;
    ctx.fillRect(0, 0, W, H);
  }
}

// Subtle seasonal color-temperature tint based on trip month (0-11)
function getSeasonTint(month: number): string {
  if (month >= 2 && month <= 4) return 'rgba(45, 212, 191, 0.055)';   // Spring mint
  if (month >= 5 && month <= 6) return 'rgba(251, 191, 36, 0.07)';    // Summer gold
  if (month >= 7 && month <= 8) return 'rgba(56, 189, 248, 0.075)';   // Monsoon slate-blue
  if (month >= 9 && month <= 10) return 'rgba(251, 146, 60, 0.065)';  // Autumn amber
  return 'rgba(99, 102, 241, 0.07)';                                  // Winter indigo
}

// Polaroid-style Memory Photo Pin popped above destination on arrival
function drawMemoryPhotoCard(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  label: string,
  progress: number,
  W: number,
  H: number
) {
  const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, progress)), 3);
  const scale = 0.72 + ease * 0.28;
  const cw = Math.round(Math.min(W, H) * 0.27);
  const ch = Math.round(cw * 1.08);
  const px = Math.max(24, Math.min(W - cw - 24, x - cw / 2));
  const py = Math.max(H * 0.16, Math.min(H * 0.72 - ch, y - ch - 34 + (1 - ease) * 18));

  ctx.save();
  ctx.globalAlpha = Math.min(1, progress * 1.8);
  ctx.translate(px + cw / 2, py + ch / 2);
  ctx.scale(scale, scale);
  ctx.translate(-cw / 2, -ch / 2);

  // Soft card shadow via translucent fill offset (fast, no shadowBlur)
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.roundRect(4, 10, cw, ch, 16);
  ctx.fill();

  // White polaroid frame
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(0, 0, cw, ch, 16);
  ctx.fill();

  // Photo inside frame (center-crop cover)
  const pad = 10;
  const imgW = cw - pad * 2;
  const imgH = ch - pad * 2 - 26;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, imgW, imgH, 10);
  ctx.clip();
  const srcRatio = img.width / Math.max(1, img.height);
  const dstRatio = imgW / Math.max(1, imgH);
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (srcRatio > dstRatio) {
    sw = img.height * dstRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / dstRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, pad, pad, imgW, imgH);
  ctx.restore();

  // Caption
  ctx.fillStyle = '#18181b';
  ctx.font = '600 13px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.slice(0, 22), cw / 2, ch - 18);

  ctx.restore();
}

// Note: home city privacy is enforced cleanly by max zoom capping + hiding exact dates/streets (no black circle overlay).

interface ScreenPt {
  x: number;
  y: number;
  breakBefore?: boolean;
}

// Collapse dense overlapping GPS points in screen space to prevent beaded strokes & spikes
function simplifyScreenPoints(pts: ScreenPt[], minStepPx = 3.5): ScreenPt[] {
  if (pts.length <= 2) return pts;
  const out: ScreenPt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const last = out[out.length - 1];
    if (p.breakBefore || Math.hypot(p.x - last.x, p.y - last.y) >= minStepPx) {
      out.push(p);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// Offset a simplified polyline smoothly along averaged vertex normals (never shoots spikes!)
function applySmoothOffset(pts: ScreenPt[], offsetPx: number): ScreenPt[] {
  if (!offsetPx || pts.length < 2) return pts;
  return pts.map((p, i) => {
    const prev = i > 0 && !p.breakBefore ? pts[i - 1] : p;
    const next = i < pts.length - 1 && !pts[i + 1].breakBefore ? pts[i + 1] : p;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) return p;
    return {
      x: p.x + (-dy / len) * offsetPx,
      y: p.y + (dx / len) * offsetPx,
      breakBefore: p.breakBefore,
    };
  });
}

function tracePolyline(ctx: CanvasRenderingContext2D, pts: ScreenPt[]) {
  ctx.beginPath();
  let penDown = false;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.breakBefore || !penDown) {
      ctx.moveTo(p.x, p.y);
      penDown = true;
    } else {
      ctx.lineTo(p.x, p.y);
    }
  }
}

// Draws an entire trip as ONE silky-smooth unified stroke (eliminates beads, seams & spikes)
function drawTripPath(
  ctx: CanvasRenderingContext2D,
  trip: Trip,
  tKm: number,
  cam: CameraState,
  alpha: number,
  offsetPx: number,
  settings: StudioSettings,
  W: number,
  H: number
): Omit<HeadPoint, 'color'> | null {
  if (!trip.edges.length || tKm <= 0) return null;

  const rawPts: ScreenPt[] = [];
  let headLat = trip.edges[0].from.lat;
  let headLng = trip.edges[0].from.lng;

  for (let i = 0; i < trip.edges.length; i++) {
    const edge = trip.edges[i];
    if (tKm <= edge.cumStart) break;
    const ep = Math.min(1, (tKm - edge.cumStart) / Math.max(0.01, edge.distKm));

    headLat = edge.from.lat + (edge.to.lat - edge.from.lat) * ep;
    headLng = edge.from.lng + (edge.to.lng - edge.from.lng) * ep;

    if (edge.curved) {
      const p1 = worldToScreen(edge.fromWorld.x, edge.fromWorld.y, cam, W, H);
      const p2 = worldToScreen(edge.toWorld.x, edge.toWorld.y, cam, W, H);
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy) || 1;
      const cnx = (-dy / dist) * (edge.curveSign || 1);
      const cny = (dx / dist) * (edge.curveSign || 1);
      const arcLift = Math.min(120, dist * 0.14);

      const gcPts = interpolateGreatCircle(
        edge.from.lat,
        edge.from.lng,
        edge.to.lat,
        edge.to.lng,
        28
      );
      const limit = Math.max(1, Math.floor((gcPts.length - 1) * ep));
      let lastLng = gcPts[0].lng;

      for (let j = 0; j <= limit; j++) {
        const pt = gcPts[j];
        const dateLineJump = Math.abs(pt.lng - lastLng) > 180;
        lastLng = pt.lng;
        const u = j / (gcPts.length - 1);
        const lift = Math.sin(u * Math.PI) * arcLift;
        const w = latLngToWorld(pt.lat, pt.lng);
        const sp = worldToScreen(w.x, w.y, cam, W, H);
        rawPts.push({
          x: sp.x + cnx * lift,
          y: sp.y + cny * lift,
          breakBefore: dateLineJump || (j === 0 && i > 0),
        });
      }
    } else {
      const p1 = worldToScreen(edge.fromWorld.x, edge.fromWorld.y, cam, W, H);
      if (i === 0) {
        rawPts.push({ x: p1.x, y: p1.y });
      }
      const p2x =
        edge.fromWorld.x + (edge.toWorld.x - edge.fromWorld.x) * ep;
      const p2y =
        edge.fromWorld.y + (edge.toWorld.y - edge.fromWorld.y) * ep;
      const p2 = worldToScreen(p2x, p2y, cam, W, H);
      rawPts.push({ x: p2.x, y: p2.y });
    }
  }

  if (rawPts.length < 2) return null;

  // Drop only sub-pixel duplicate points so the line hugs the exact recorded path
  let pts = simplifyScreenPoints(rawPts, 1.0);
  if (offsetPx !== 0) {
    pts = applySmoothOffset(pts, offsetPx);
  }

  const headPt = pts[pts.length - 1];
  const prevPt = pts[Math.max(0, pts.length - 2)];
  const lw = Math.max(2, settings.lineThickness * 0.85);
  const glowAmt = settings.routeGlow / 100;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([]);

  // Layer 1: Clean subtle dark casing for crisp legibility on any map
  ctx.strokeStyle = 'rgba(4, 7, 14, 0.45)';
  ctx.globalAlpha = alpha * 0.55;
  ctx.lineWidth = lw + 2.6;
  tracePolyline(ctx, pts);
  ctx.stroke();

  // Layer 2: Restrained outer glow (single unified pass, never stacked!)
  if (glowAmt > 0) {
    ctx.strokeStyle = trip.color;
    ctx.globalAlpha = alpha * 0.22 * glowAmt;
    ctx.lineWidth = lw * 2.2;
    tracePolyline(ctx, pts);
    ctx.stroke();
  }

  // Layer 3: Crisp solid core line
  ctx.strokeStyle = trip.color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = lw;
  tracePolyline(ctx, pts);
  ctx.stroke();

  // Layer 4: Subtle bright comet highlight along only the last ~15% of active stroke
  if (settings.cometTail && alpha >= 0.99 && pts.length >= 4) {
    const tailStart = Math.max(0, pts.length - Math.max(4, Math.floor(pts.length * 0.18)));
    const tailPts = pts.slice(tailStart);
    const t0 = tailPts[0];
    const grad = ctx.createLinearGradient(t0.x, t0.y, headPt.x, headPt.y);
    grad.addColorStop(0, `${trip.color}00`);
    grad.addColorStop(0.65, `${trip.color}aa`);
    grad.addColorStop(1, '#ffffff');
    ctx.strokeStyle = grad;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = Math.max(1.8, lw * 0.72);
    tracePolyline(ctx, tailPts);
    ctx.stroke();
  }

  ctx.restore();

  return {
    x: headPt.x,
    y: headPt.y,
    lat: headLat,
    lng: headLng,
    angle: screenBearing(prevPt.x, prevPt.y, headPt.x, headPt.y),
  };
}

function drawMarker(
  ctx: CanvasRenderingContext2D,
  head: HeadPoint,
  mode: TransportMode,
  t: number,
  settings: StudioSettings,
  photoImg: HTMLImageElement | null,
  reducedMotion: boolean
) {
  ctx.save();

  if (!reducedMotion) {
    const pulse = (t * 2.0) % 1;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 12 + pulse * 28, 0, Math.PI * 2);
    ctx.strokeStyle = head.color;
    ctx.globalAlpha = (1 - pulse) * 0.5;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    const pulse2 = (t * 2.0 + 0.5) % 1;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 10 + pulse2 * 24, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = (1 - pulse2) * 0.22;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  if (settings.markerType === 'photo' && photoImg) {
    const r = 24;
    ctx.beginPath();
    ctx.arc(head.x, head.y, r + 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(head.x, head.y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(photoImg, head.x - r, head.y - r, r * 2, r * 2);
  } else if (settings.markerType === 'emoji' || settings.markerType === 'auto') {
    const autoMap: Record<TransportMode, string> = {
      flight: '✈️',
      train: '🚆',
      bike: '🏍️',
      car: '🚗',
    };
    const icon =
      settings.markerType === 'auto' ? autoMap[mode] || '🚗' : settings.markerEmoji;

    ctx.beginPath();
    ctx.arc(head.x, head.y, 23, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10,13,22,0.94)';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = head.color;
    ctx.stroke();

    ctx.save();
    ctx.translate(head.x, head.y);
    if (settings.markerType === 'auto' && mode === 'flight') {
      ctx.rotate(head.angle + Math.PI / 4);
    }
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, 0, 1);
    ctx.restore();
  } else {
    // Fast layered glow ring (no expensive shadowBlur)
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 18, 0, Math.PI * 2);
    ctx.fillStyle = head.color;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 11.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(head.x, head.y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = head.color;
    ctx.fill();
  }

  ctx.restore();
}

function drawSmartLabels(
  ctx: CanvasRenderingContext2D,
  stops: City[],
  activeStopNames: Set<string>,
  cam: CameraState,
  data: RenderContextData,
  W: number,
  H: number,
  avoidHead?: HeadPoint | null
) {
  const { settings } = data;
  if (settings.placeNames === 'hidden') return;

  const placed: { x: number; y: number; w: number; h: number }[] = [];
  if (avoidHead) {
    // Keep city labels from overlapping the moving marker ring
    placed.push({ x: avoidHead.x - 24, y: avoidHead.y - 24, w: 48, h: 48 });
  }
  const offsets: [number, number, CanvasTextAlign][] = [
    [16, 0, 'left'],
    [-16, 0, 'right'],
    [0, -22, 'center'],
    [0, 24, 'center'],
    [14, -18, 'left'],
    [-14, -18, 'right'],
    [14, 20, 'left'],
    [-14, 20, 'right'],
  ];

  ctx.save();
  ctx.textBaseline = 'middle';

  // Sort active-trip stops first so they always win label placement collisions
  const sortedStops = [...stops].sort(
    (a, b) =>
      Number(activeStopNames.has(b.name)) - Number(activeStopNames.has(a.name))
  );

  for (const s of sortedStops) {
    const isActive = activeStopNames.has(s.name);
    if (settings.placeNames === 'minimal' && !s.major && !isActive) continue;

    const w = latLngToWorld(s.lat, s.lng);
    const pt = worldToScreen(w.x, w.y, cam, W, H);
    if (pt.x < 45 || pt.x > W - 45 || pt.y < H * 0.17 || pt.y > H * 0.83) {
      continue;
    }

    ctx.font = isActive
      ? '700 21px "Inter", sans-serif'
      : '600 18px "Inter", sans-serif';
    ctx.globalAlpha = activeStopNames.size > 0 ? (isActive ? 1 : 0.68) : 0.92;

    const label =
      settings.placeNames === 'short' || cam.zoom < 4.7
        ? s.short || s.name
        : s.name;
    const tw = ctx.measureText(label).width;

    for (const [ox, oy, align] of offsets) {
      const lx = pt.x + ox;
      const ly = pt.y + oy;
      const bx =
        align === 'left' ? lx : align === 'right' ? lx - tw : lx - tw / 2;
      const box = { x: bx - 4, y: ly - 13, w: tw + 8, h: 26 };
      if (box.x < 24 || box.x + box.w > W - 24) continue;
      const collides = placed.some(
        (b) =>
          !(
            box.x + box.w < b.x ||
            box.x > b.x + b.w ||
            box.y + box.h < b.y ||
            box.y > b.y + b.h
          )
      );
      if (!collides) {
        placed.push(box);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isActive ? 4.5 : 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.textAlign = align;
        ctx.lineWidth = isActive ? 4.8 : 3.8;
        ctx.strokeStyle = 'rgba(6,9,15,0.9)';
        ctx.strokeText(label, lx, ly);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(label, lx, ly);
        break;
      }
    }
  }
  ctx.restore();
}

function drawRouteGuideMiniMap(
  ctx: CanvasRenderingContext2D,
  head: HeadPoint | null,
  data: RenderContextData,
  W: number,
  H: number
) {
  const { settings, globalBounds, activeTrips, privacyClusters } = data;
  if (!settings.routeGuide || !globalBounds || !head) return;

  const mw = Math.round(Math.min(W, H) * 0.16);
  const mh = Math.round(mw * 1.12);
  const mx = W - mw - 28;
  const my = H - mh - 148;

  ctx.save();
  ctx.fillStyle = 'rgba(8,10,16,0.68)';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 14);
  ctx.fill();
  ctx.stroke();

  const b = globalBounds;
  const sx = Math.max(0.005, b.maxWx - b.minWx);
  const sy = Math.max(0.005, b.maxWy - b.minWy);
  const pad = 12;
  const mapPt = (wx: number, wy: number) => ({
    x: mx + pad + ((wx - b.minWx) / sx) * (mw - pad * 2),
    y: my + pad + ((wy - b.minWy) / sy) * (mh - pad * 2),
  });

  ctx.lineWidth = 1.8;
  for (const tr of activeTrips) {
    ctx.strokeStyle = tr.color;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    tr.edges.forEach((e, i) => {
      const p1 = mapPt(e.fromWorld.x, e.fromWorld.y);
      const p2 = mapPt(e.toWorld.x, e.toWorld.y);
      if (i === 0) ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
    });
    ctx.stroke();
  }

  const hw = latLngToWorld(head.lat, head.lng);
  const hp = mapPt(hw.x, hw.y);
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(hp.x, hp.y, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = head.color;
  ctx.stroke();

  if (
    settings.placeNames !== 'hidden' &&
    !isInPrivacyZone(
      head.lat,
      head.lng,
      privacyClusters,
      settings.privacyMask,
      14
    )
  ) {
    const near = findNearestCity(head.lat, head.lng, 65);
    if (near) {
      ctx.font = '600 16px "Inter", sans-serif';
      const txt = near.name;
      const tw = ctx.measureText(txt).width + 20;
      ctx.fillStyle = 'rgba(8,10,16,0.78)';
      ctx.beginPath();
      ctx.roundRect(mx + mw - tw, my - 34, tw, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, mx + mw - tw / 2, my - 21);
    }
  }
  ctx.restore();
}

// Strava-inspired editorial poster overlay: borderless typography floating over a smooth map scrim
function drawHighlightsPoster(
  ctx: CanvasRenderingContext2D,
  totalKm: number,
  posterAlpha: number,
  data: RenderContextData,
  W: number,
  H: number
) {
  const { settings, analytics, datePresets, activeDatePresetId, activeTrips } =
    data;
  const fs = FILM_STYLES[settings.filmStyle] || FILM_STYLES.classic;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, posterAlpha));

  const base = Math.min(W, H);
  const padX = Math.round(W * 0.068);
  const padBottom = Math.round(H * 0.052);
  const contentW = W - padX * 2;
  const isWide = W > H * 1.15;

  const isLightMap = ['voyager', 'natgeo', 'street', 'positron'].includes(
    settings.mapStyle
  );
  const ink = isLightMap ? '#111827' : '#ffffff';
  const inkMuted = isLightMap
    ? 'rgba(17, 24, 39, 0.58)'
    : 'rgba(255, 255, 255, 0.62)';
  const ruleColor = isLightMap
    ? 'rgba(17, 24, 39, 0.18)'
    : 'rgba(255, 255, 255, 0.2)';
  const accent = isLightMap ? '#ea580c' : fs.accent;

  // Smooth full-bleed atmospheric gradient scrim (zero boxy card border!)
  const scrimTop = isWide ? H * 0.42 : H * 0.52;
  const botScrim = ctx.createLinearGradient(0, scrimTop, 0, H);
  if (isLightMap) {
    botScrim.addColorStop(0, 'rgba(248, 249, 251, 0)');
    botScrim.addColorStop(0.45, 'rgba(248, 249, 251, 0.68)');
    botScrim.addColorStop(1, 'rgba(248, 249, 251, 0.94)');
  } else {
    botScrim.addColorStop(0, 'rgba(6, 9, 14, 0)');
    botScrim.addColorStop(0.45, 'rgba(6, 9, 14, 0.64)');
    botScrim.addColorStop(1, 'rgba(6, 9, 14, 0.94)');
  }
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, scrimTop, W, H - scrimTop);

  // Subtle top film-poster framing scrim for clean visual balance
  const topScrim = ctx.createLinearGradient(0, 0, 0, H * 0.16);
  topScrim.addColorStop(
    0,
    isLightMap ? 'rgba(248, 249, 251, 0.48)' : 'rgba(6, 9, 14, 0.42)'
  );
  topScrim.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, W, H * 0.16);

  // Top-left subtle date eyebrow
  const topDate = settings.hideDates
    ? 'PATHFILM'
    : (
        datePresets.find((p) => p.id === activeDatePresetId)?.range ||
        'PATHFILM'
      ).toUpperCase();

  // Compute bottom anchor geometry upwards from bottom safe margin
  const footerY = H - padBottom;
  const statsLabelY = footerY - Math.round(base * 0.068);
  const statsValueY = statsLabelY - Math.round(base * 0.028);
  const ruleY = statsValueY - Math.round(base * (isWide ? 0.068 : 0.072));
  const titleY = ruleY - Math.round(base * 0.028);
  const eyebrowY = titleY - Math.round(base * 0.044);

  // Multi-segment color bar using the user's actual trip colors (Strava-inspired signature touch)
  const barW = Math.min(contentW * 0.24, 150);
  const barH = Math.max(3, Math.round(base * 0.0055));
  const paletteColors = Array.from(
    new Set(activeTrips.map((tr) => tr.color).filter(Boolean))
  ).slice(0, 5);
  if (paletteColors.length > 0) {
    const segW = barW / paletteColors.length;
    paletteColors.forEach((hex, idx) => {
      ctx.fillStyle = hex;
      ctx.fillRect(padX + idx * segW, eyebrowY - Math.round(base * 0.026), segW - 1.5, barH);
    });
  }

  // Eyebrow date / label
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 ${Math.round(base * 0.017)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = accent;
  ctx.fillText(topDate, padX, eyebrowY);

  // Bold editorial left-aligned title
  ctx.font = `700 ${Math.round(base * 0.048)}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = ink;
  ctx.fillText(settings.title || 'Pathfilm Recap', padX, titleY);

  // Clean hairline divider
  ctx.fillStyle = ruleColor;
  ctx.fillRect(padX, ruleY, contentW, 1.5);

  // Hero stat + clean tabular KPI grid (left-aligned, athletic/editorial clarity)
  const distStr = fmtDist(totalKm, settings.unit);
  const [distNum, distUnit] = distStr.split(' ');
  const heroValSize = Math.round(base * (isWide ? 0.068 : 0.072));
  const subValSize = Math.round(base * (isWide ? 0.052 : 0.054));
  const lblSize = Math.round(base * 0.0155);

  const col1X = padX;
  const col2X = padX + contentW * (isWide ? 0.34 : 0.48);
  const col3X = padX + contentW * (isWide ? 0.54 : 0.72);
  const col4X = padX + contentW * 0.74;

  // Column 1: Distance (Hero KPI)
  ctx.font = `800 ${heroValSize}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = ink;
  ctx.fillText(distNum || distStr, col1X, statsValueY);
  const numW = ctx.measureText(distNum || distStr).width;
  if (distUnit) {
    ctx.font = `600 ${Math.round(heroValSize * 0.42)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = inkMuted;
    ctx.fillText(distUnit.toUpperCase(), col1X + numW + 8, statsValueY);
  }
  ctx.font = `600 ${lblSize}px "JetBrains Mono", monospace`;
  ctx.fillStyle = inkMuted;
  ctx.fillText('DISTANCE', col1X, statsLabelY);

  // Column 2: Trips
  ctx.font = `700 ${subValSize}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = ink;
  ctx.fillText(`${analytics.totalTrips}`, col2X, statsValueY);
  ctx.font = `600 ${lblSize}px "JetBrains Mono", monospace`;
  ctx.fillStyle = inkMuted;
  ctx.fillText(analytics.totalTrips === 1 ? 'TRIP' : 'TRIPS', col2X, statsLabelY);

  // Column 3: Cities
  ctx.font = `700 ${subValSize}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = ink;
  ctx.fillText(`${analytics.uniqueCities}`, col3X, statsValueY);
  ctx.font = `600 ${lblSize}px "JetBrains Mono", monospace`;
  ctx.fillStyle = inkMuted;
  ctx.fillText(analytics.uniqueCities === 1 ? 'CITY' : 'CITIES', col3X, statsLabelY);

  // Optional Column 4 on wide 16:9 exports: Peak Month or Days Away
  if (isWide) {
    ctx.font = `700 ${subValSize}px "Inter", system-ui, sans-serif`;
    ctx.fillStyle = ink;
    const val4 = settings.hideDates
      ? `${analytics.travelDays}`
      : analytics.topMonthLabel.split(' ')[0];
    ctx.fillText(val4, col4X, statsValueY);
    ctx.font = `600 ${lblSize}px "JetBrains Mono", monospace`;
    ctx.fillStyle = inkMuted;
    ctx.fillText(settings.hideDates ? 'DAYS AWAY' : 'PEAK MONTH', col4X, statsLabelY);
  }

  // Quiet bottom micro-row: relatable Earth comparison + subtle peak/handle
  const earthRatio = totalKm / 40075;
  const compareText =
    earthRatio >= 1
      ? `${earthRatio.toFixed(1)}× around Earth`
      : earthRatio >= 0.08
        ? `${Math.round(earthRatio * 100)}% of Earth's circumference`
        : `${Math.max(1, Math.round(totalKm / 42.195)).toLocaleString()} marathons`;

  ctx.font = `500 ${Math.round(base * 0.0175)}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = inkMuted;
  ctx.fillText(compareText, padX, footerY);

  // Right-aligned subtle peak month or handle
  const rightMeta =
    settings.showHandle && settings.handle
      ? settings.handle
      : !isWide && !settings.hideDates
        ? `Peak ${analytics.topMonthLabel}`
        : 'PATHFILM';
  ctx.textAlign = 'right';
  ctx.font = `600 ${Math.round(base * 0.0155)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = inkMuted;
  ctx.fillText(rightMeta.toUpperCase(), W - padX, footerY);

  // Hairline Earth-progress bar tucked cleanly beneath comparison label when applicable
  if (earthRatio > 0.02 && earthRatio < 1) {
    const pBarW = Math.min(contentW * 0.34, 210);
    const pBarY = footerY - Math.round(base * 0.028);
    ctx.fillStyle = ruleColor;
    ctx.fillRect(padX, pBarY, pBarW, 2);
    ctx.fillStyle = accent;
    ctx.fillRect(padX, pBarY, Math.max(4, pBarW * Math.min(1, earthRatio)), 2);
  }

  ctx.restore();
}

export function renderStudioFrame(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  t: number,
  cam: CameraState,
  data: RenderContextData
) {
  const W = canvasWidth;
  const H = canvasHeight;
  const { settings, activeTrips, privacyClusters, routeDuration, finaleDuration, totalDuration } =
    data;

  drawMapTiles(ctx, cam, settings, W, H);

  const posterStart = routeDuration + finaleDuration;
  const isFinalePhase = t >= routeDuration && t < posterStart;
  const isPosterPhase =
    settings.endPoster && t >= posterStart && activeTrips.length > 0;
  const posterAlpha = isPosterPhase
    ? Math.min(1, (t - posterStart) / 0.45)
    : 0;

  let liveKm = 0;
  let activeTrip: Trip | null = null;
  let activeTripKm = 0;
  let activeTripHolding = false;
  let activeHoldProg = 0;
  let head: HeadPoint | null = null;
  const stopsToDraw: City[] = [];
  const seenStops = new Set<string>();
  const activeStopNames = new Set<string>();

  for (const trip of activeTrips) {
    if (t < trip.tStart) continue;
    const done = t >= trip.tEnd;
    const rawFrac = done
      ? 1
      : Math.max(
          0,
          Math.min(1, (t - trip.tStart) / Math.max(0.01, trip.tEnd - trip.tStart))
        );
    // Ease-out arrival hold: draw finishes at 86%, hold 86% -> 100% on arrived city
    const frac = done ? 1 : Math.min(1, rawFrac / 0.86);
    const tKm = trip.totalKm * frac;
    liveKm += tKm;

    if (!done && !isFinalePhase && !isPosterPhase) {
      activeTrip = trip;
      activeTripKm = tKm;
      if (rawFrac > 0.86) {
        activeTripHolding = true;
        activeHoldProg = (rawFrac - 0.86) / 0.14;
      }
      trip.stops.forEach((st) => activeStopNames.add(st.name));
    }

    const trailAlpha =
      done && !isFinalePhase && !isPosterPhase
        ? settings.keepTrail
          ? 0.62
          : 0.14
        : 1.0;
    const offsetPx = settings.corridorOffset ? trip.corridorOffsetIdx * 3.5 : 0;

    const h = drawTripPath(
      ctx,
      trip,
      tKm,
      cam,
      trailAlpha,
      offsetPx,
      settings,
      W,
      H
    );
    if (h && !done && !isFinalePhase && !isPosterPhase) {
      head = { ...h, color: trip.color };
    }

    for (const s of trip.stops) {
      if (!seenStops.has(s.name)) {
        seenStops.add(s.name);
        stopsToDraw.push(s);
      }
    }
  }

  // Subtle seasonal atmospheric tint based on active trip month
  if (settings.seasonTint && activeTrip && !isPosterPhase) {
    const m = new Date(activeTrip.startTs).getUTCMonth();
    ctx.fillStyle = getSeasonTint(m);
    ctx.fillRect(0, 0, W, H);
  }

  // Soft feathered city pin glows (replaces harsh opaque flat circles)
  if (stopsToDraw.length > 0 && !isPosterPhase) {
    ctx.save();
    const glowColor = activeTrip?.color || '#f5c451';
    for (const st of stopsToDraw) {
      const ws = latLngToWorld(st.lat, st.lng);
      const sp = worldToScreen(ws.x, ws.y, cam, W, H);
      if (sp.x < -30 || sp.x > W + 30 || sp.y < -30 || sp.y > H + 30) continue;
      const isAct = activeStopNames.has(st.name);
      const r = isAct ? 22 : 14;
      const rg = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, r);
      rg.addColorStop(0, `${glowColor}${isAct ? '55' : '30'}`);
      rg.addColorStop(1, `${glowColor}00`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Subtle origin start pin on the active trip
  if (activeTrip && activeTrip.edges.length > 0 && !isPosterPhase) {
    const e0 = activeTrip.edges[0];
    const sp0 = worldToScreen(e0.fromWorld.x, e0.fromWorld.y, cam, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.arc(sp0.x, sp0.y, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = '#09090b';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();
  }

  // City arrival ripple during the short pause at each destination
  if (activeTripHolding && head && !data.reducedMotion) {
    ctx.save();
    const r = 12 + activeHoldProg * 52;
    ctx.beginPath();
    ctx.arc(head.x, head.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = head.color;
    ctx.globalAlpha = (1 - activeHoldProg) * 0.72;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  if (!isPosterPhase || posterAlpha < 0.95) {
    drawSmartLabels(ctx, stopsToDraw, activeStopNames, cam, data, W, H, head);
  }
  if (head && activeTrip) {
    drawMarker(
      ctx,
      head,
      activeTrip.mode,
      t,
      settings,
      data.markerPhotoImg,
      Boolean(data.reducedMotion)
    );
    // Memory Photo Pin popup when arriving at a trip that has an attached photo
    const memImg = data.tripPhotoImgs?.[activeTrip.id];
    if (memImg && activeTripHolding) {
      drawMemoryPhotoCard(
        ctx,
        memImg,
        head.x,
        head.y,
        activeTrip.stops[activeTrip.stops.length - 1]?.name || activeTrip.label,
        activeHoldProg,
        W,
        H
      );
    }
    drawRouteGuideMiniMap(ctx, head, data, W, H);
  }

  // Cached Atmospheric Vignette
  const grads = getGradients(ctx, W, H, settings.vignette);
  if (grads.vigG && !isPosterPhase) {
    ctx.fillStyle = grads.vigG;
    ctx.fillRect(0, 0, W, H);
  }

  // Animated Procedural Film Grain (throttled to 12fps step for lower CPU)
  if (settings.filmGrain > 0 && !isPosterPhase && !data.reducedMotion) {
    const pat = getGrainPattern(ctx);
    if (pat) {
      ctx.save();
      const step = Math.floor(t * 12);
      const ox = (step * 37) % 160;
      const oy = (step * 53) % 160;
      ctx.translate(-ox, -oy);
      ctx.globalAlpha = (settings.filmGrain / 100) * 0.4;
      ctx.fillStyle = pat;
      ctx.fillRect(ox, oy, W, H);
      ctx.restore();
    }
  }

  // HUD (uses fast strokeText instead of expensive shadowBlur!)
  if (!isPosterPhase || posterAlpha < 1) {
    const hudAlpha = isPosterPhase ? 1 - posterAlpha : 1;
    ctx.save();
    ctx.globalAlpha = hudAlpha;

    ctx.fillStyle = grads.topG;
    ctx.fillRect(0, 0, W, H * 0.22);

    ctx.fillStyle = grads.botG;
    ctx.fillRect(0, H * 0.78, W, H * 0.22);

    const base = Math.min(W, H);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';

    const drawCrispText = (text: string, x: number, y: number, fill: string, strokeW = 5) => {
      ctx.lineWidth = strokeW;
      ctx.strokeStyle = 'rgba(5,8,15,0.68)';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = fill;
      ctx.fillText(text, x, y);
    };

    if (settings.hudLayout === 'passport') {
      const pw = Math.round(W * 0.54);
      const ph = Math.round(base * 0.14);
      const px = Math.round(W * 0.06);
      const py = Math.round(H * 0.045);
      ctx.fillStyle = 'rgba(10,14,24,0.82)';
      ctx.strokeStyle = 'rgba(245,196,81,0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 16);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `700 ${Math.round(base * 0.019)}px "Inter", sans-serif`;
      ctx.fillStyle = '#f5c451';
      ctx.fillText('TRAVEL LOG', px + 22, py + ph * 0.28);

      ctx.font = `700 ${Math.round(base * 0.036)}px "Playfair Display", Georgia, serif`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(settings.title || 'Travel Recap', px + 22, py + ph * 0.58);

      ctx.font = `700 ${Math.round(base * 0.028)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(fmtDist(liveKm, settings.unit), px + 22, py + ph * 0.84);
      ctx.textAlign = 'center';
    } else if (settings.hudLayout === 'minimal') {
      ctx.font = `600 ${Math.round(base * 0.040)}px "Playfair Display", Georgia, serif`;
      drawCrispText(settings.title || 'Travel Recap', W / 2, H * 0.068, 'rgba(255,255,255,0.95)', 4);

      ctx.font = `700 ${Math.round(base * 0.062)}px "JetBrains Mono", monospace`;
      drawCrispText(fmtDist(liveKm, settings.unit), W / 2, H * 0.125, '#ffffff', 5);
    } else {
      ctx.font = `800 ${Math.round(base * 0.086)}px "JetBrains Mono", monospace`;
      drawCrispText(fmtDist(liveKm, settings.unit), W / 2, H * 0.085, '#ffffff', 6);

      ctx.font = `600 ${Math.round(base * 0.044)}px "Playfair Display", Georgia, serif`;
      drawCrispText(
        settings.title || 'Travel Recap',
        W / 2,
        H * 0.085 + base * 0.068,
        '#ffffff',
        4
      );
    }

    if (isFinalePhase) {
      const span =
        data.datePresets.find((p) => p.id === data.activeDatePresetId)?.range ||
        '2025 – 2026';
      ctx.font = `700 ${Math.round(base * 0.026)}px "Inter", sans-serif`;
      drawCrispText(
        `${activeTrips.length} TRIPS  ·  ${settings.hideDates ? 'RECAP' : span.toUpperCase()}`,
        W / 2,
        H * 0.9,
        '#f5c451',
        4
      );
    } else if (activeTrip) {
      const dateStr = settings.hideDates
        ? activeTrip.monthDate
        : activeTrip.exactDate;
      ctx.font = `700 ${Math.round(base * 0.022)}px "Inter", sans-serif`;
      drawCrispText(
        `${dateStr.toUpperCase()}  ·  +${fmtDist(activeTripKm, settings.unit)}`,
        W / 2,
        H * 0.875,
        activeTrip.color,
        4
      );

      ctx.font = `800 ${Math.round(base * 0.040)}px "Inter", sans-serif`;
      drawCrispText(activeTrip.label, W / 2, H * 0.922, '#ffffff', 5);

      if (settings.hudLayout === 'telemetry' && head) {
        ctx.font = `500 ${Math.round(base * 0.019)}px "JetBrains Mono", monospace`;
        const coordText = settings.privacyMask
          ? `MODE ${activeTrip.mode.toUpperCase()}`
          : `LAT ${head.lat.toFixed(2)}°  LNG ${head.lng.toFixed(2)}°  MODE ${activeTrip.mode.toUpperCase()}`;
        drawCrispText(coordText, W / 2, H * 0.956, 'rgba(203,213,225,0.92)', 3);
      }
    }

    if (settings.showHandle && settings.handle.trim()) {
      ctx.font = `600 ${Math.round(base * 0.020)}px "JetBrains Mono", monospace`;
      drawCrispText(settings.handle.trim(), W / 2, H * 0.976, 'rgba(255,255,255,0.78)', 3);
    }

    if (settings.showProgressBar && totalDuration > 0) {
      const pct = Math.max(0, Math.min(1, t / totalDuration));
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(0, H - 4, W, 4);
      ctx.fillStyle = '#f5c451';
      ctx.fillRect(0, H - 4, W * pct, 4);
    }

    ctx.restore();
  }

  if (isPosterPhase) {
    drawHighlightsPoster(ctx, liveKm, posterAlpha, data, W, H);
  }

  ctx.save();
  ctx.textAlign = 'right';
  ctx.font = '500 13px "Inter", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.36)';
  ctx.fillText(
    (MAP_PROVIDERS[settings.mapStyle] || MAP_PROVIDERS.satellite).attr,
    W - 14,
    H - 12
  );
  ctx.restore();
}
