import { ActiveBiome } from './scenery';
import { ArchitectureTheme } from './scenery';

type Rgb = [number, number, number];

const SUPPORTED_REALMS: ReadonlySet<ArchitectureTheme> = new Set([
  // Group 1 (1–10)
  'pagoda',
  'egypt_pyramids',
  'mayan_aztec',
  'greek_temples',
  'angkor_jungle',
  'nordic_fjords',
  'inca_andes',
  'petra_canyons',
  'indian_palaces',
  'babylon_gardens',
  // Group 2 (11–20)
  'roman_aqueduct',
  'bamboo',
  'shrine',
  'lantern_village',
  'battleground',
  'windmill_meadows',
  'easter_moai',
  'medieval_castle',
  'persian_oasis',
  'great_wall',
  // Group 3 (21–30)
  'ocean_ships',
  'farmland_crops',
  'himalayan_monasteries',
  'bosphorus_domes',
  'venetian_lagoon',
  'moroccan_kasbah',
  'polynesian_atoll',
  'mekong_village',
  'swiss_alps',
  'sahara_caravan',
  // Group 4 (31–40)
  'scottish_highlands',
  'ocean_dolphins',
  'blank_desert',
  'african_savanna',
  'arctic_glaciers',
  'red_canyon',
  'misty_swamp',
  'volcanic_caldera',
  'bamboo_marsh',
  'autumn_valley',
  // Group 5 (41–48)
  'archipelago',
  'cactus_desert',
  'salt_flats',
  'redwood_forest',
  'basalt_stacks',
  'northern_taiga',
  'bioluminescent_bay',
  'crystal_tundra',
]);

export const BONUS_COLOSSAL_STATUES = [
  'statue_angel',
  'statue_emperor',
  'statue_lion',
  'statue_dragon',
  'statue_steampunk',
  'statue_phoenix',
  'statue_greek_goddess',
  'monument_cathedral',
  'monument_giant_skeleton',
  'statue_giant_hand',
  'statue_atlas_sphere',
] as const;

export type BonusColossalStatue = (typeof BONUS_COLOSSAL_STATUES)[number];
export type ColossalLandmarkId = ArchitectureTheme | BonusColossalStatue;

export const FULL_COLOSSAL_UNLOCK_SCORE = 1750;

const BONUS_UNLOCK_ORDER: readonly { id: BonusColossalStatue; minScore: number }[] = [
  { id: 'statue_angel', minScore: 0 },
  { id: 'statue_emperor', minScore: 0 },
  { id: 'statue_lion', minScore: 0 },
  { id: 'statue_greek_goddess', minScore: 0 },
  { id: 'statue_dragon', minScore: 350 },
  { id: 'monument_cathedral', minScore: 350 },
  { id: 'statue_phoenix', minScore: 750 },
  { id: 'statue_steampunk', minScore: 750 },
  { id: 'statue_giant_hand', minScore: 1200 },
  { id: 'statue_atlas_sphere', minScore: 1200 },
  { id: 'monument_giant_skeleton', minScore: FULL_COLOSSAL_UNLOCK_SCORE },
];

const REALM_MONUMENT_ORDER: readonly ArchitectureTheme[] = [
  // Tier 1 (0+ pts — 16 realms)
  'pagoda',
  'egypt_pyramids',
  'mayan_aztec',
  'greek_temples',
  'angkor_jungle',
  'nordic_fjords',
  'inca_andes',
  'petra_canyons',
  'indian_palaces',
  'babylon_gardens',
  'roman_aqueduct',
  'bamboo',
  'shrine',
  'lantern_village',
  'battleground',
  'windmill_meadows',
  // Tier 2 (350+ pts — +8 = 24 realms)
  'easter_moai',
  'medieval_castle',
  'persian_oasis',
  'great_wall',
  'ocean_ships',
  'farmland_crops',
  'himalayan_monasteries',
  'bosphorus_domes',
  // Tier 3 (750+ pts — +8 = 32 realms)
  'venetian_lagoon',
  'moroccan_kasbah',
  'polynesian_atoll',
  'mekong_village',
  'swiss_alps',
  'sahara_caravan',
  'scottish_highlands',
  'ocean_dolphins',
  // Tier 4 (1,200+ pts — +10 = 42 realms)
  'blank_desert',
  'african_savanna',
  'arctic_glaciers',
  'red_canyon',
  'misty_swamp',
  'volcanic_caldera',
  'bamboo_marsh',
  'autumn_valley',
  'archipelago',
  'cactus_desert',
  // Tier 5 (1,750+ pts — final 6 = all 48 realms)
  'salt_flats',
  'redwood_forest',
  'basalt_stacks',
  'northern_taiga',
  'bioluminescent_bay',
  'crystal_tundra',
];

export function getUnlockedBonusStatues(runScore: number): BonusColossalStatue[] {
  const safeScore = Math.max(0, Number.isFinite(runScore) ? runScore : 0);
  return BONUS_UNLOCK_ORDER.filter((entry) => safeScore >= entry.minScore).map((entry) => entry.id);
}

export function getUnlockedRealmMonuments(runScore: number): ArchitectureTheme[] {
  const safeScore = Math.max(0, Number.isFinite(runScore) ? runScore : 0);
  let limit = 16;
  if (safeScore >= FULL_COLOSSAL_UNLOCK_SCORE) limit = REALM_MONUMENT_ORDER.length;
  else if (safeScore >= 1200) limit = 42;
  else if (safeScore >= 750) limit = 32;
  else if (safeScore >= 350) limit = 24;
  return REALM_MONUMENT_ORDER.slice(0, limit);
}

function hashStageSeed(n: number, seed: number): number {
  let x = (n * 374761393 + seed * 668265263) | 0;
  x = ((x ^ (x >>> 13)) * 1274126177) | 0;
  return (x ^ (x >>> 16)) >>> 0;
}

/**
 * Deterministically mixes unlocked bonus colossal statues across unlocked realm monuments so:
 * - No player can see all colossal monuments until reaching at least 1,750 points in a single run.
 * - Unlocked statues appear in shuffled order each cycle.
 * - Two bonus statues can NEVER appear back-to-back (offset 2 of every 3-stage block is always a realm monument).
 */
export function resolveColossalLandmarkId(
  stage: number,
  seed: number,
  fallbackArch: ArchitectureTheme,
  runScore = 0
): ColossalLandmarkId {
  const safeStage = Math.max(0, Math.floor(stage));
  const block = Math.floor(safeStage / 3);
  const offset = safeStage - block * 3;
  // Choosing offset 0 or 1 inside every 3-stage block guarantees at least 1 normal realm gap
  const chosenOffset = hashStageSeed(block, seed + 17) & 1;

  const unlockedRealms = getUnlockedRealmMonuments(runScore);
  const resolvedRealm: ArchitectureTheme = unlockedRealms.includes(fallbackArch)
    ? fallbackArch
    : unlockedRealms[hashStageSeed(safeStage, seed + 53) % unlockedRealms.length];

  if (offset !== chosenOffset) {
    return resolvedRealm;
  }

  const unlockedBonus = getUnlockedBonusStatues(runScore);
  const count = unlockedBonus.length;
  if (count === 0) return resolvedRealm;

  const cycle = Math.floor(block / count);
  const indexInCycle = block - cycle * count;
  const order: BonusColossalStatue[] = [...unlockedBonus];
  for (let i = count - 1; i > 0; i--) {
    const j = hashStageSeed(cycle * 31 + i, seed + 97) % (i + 1);
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  return order[indexInCycle];
}

interface MonumentPalette {
  mainFill: CanvasGradient;
  shadeFill: CanvasGradient;
  rimFill: CanvasGradient;
}

const BUFFER_HALF_W = 290;
const BUFFER_W = BUFFER_HALF_W * 2;
const BUFFER_TOP = -418;
const BUFFER_BOTTOM = 84;
const BUFFER_H = BUFFER_BOTTOM - BUFFER_TOP;
const BUFFER_ORIGIN_X = BUFFER_HALF_W;
const BUFFER_ORIGIN_Y = -BUFFER_TOP;

let cachedOffscreen: HTMLCanvasElement | null = null;
let cachedOffCtx: CanvasRenderingContext2D | null = null;
let cachedBevelOffscreen: HTMLCanvasElement | null = null;
let cachedBevelCtx: CanvasRenderingContext2D | null = null;
let cachedOffDpr = 0;
let cachedMonumentKey = '';

function getOffscreenBuffer(dpr: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  bevelCanvas: HTMLCanvasElement | null;
  bevelCtx: CanvasRenderingContext2D | null;
} | null {
  if (typeof document === 'undefined') return null;
  const clampedDpr = Math.min(2, Math.max(1, dpr || 1));
  if (!cachedOffscreen) {
    cachedOffscreen = document.createElement('canvas');
    cachedOffCtx = cachedOffscreen.getContext('2d');
  }
  if (!cachedBevelOffscreen) {
    cachedBevelOffscreen = document.createElement('canvas');
    cachedBevelCtx = cachedBevelOffscreen.getContext('2d');
  }
  if (!cachedOffCtx) return null;

  const targetW = Math.ceil(BUFFER_W * clampedDpr);
  const targetH = Math.ceil(BUFFER_H * clampedDpr);
  if (
    cachedOffDpr !== clampedDpr ||
    cachedOffscreen.width !== targetW ||
    cachedOffscreen.height !== targetH
  ) {
    cachedOffscreen.width = targetW;
    cachedOffscreen.height = targetH;
    if (cachedBevelOffscreen) {
      cachedBevelOffscreen.width = targetW;
      cachedBevelOffscreen.height = targetH;
    }
    cachedOffDpr = clampedDpr;
    cachedMonumentKey = '';
  }
  return {
    canvas: cachedOffscreen,
    ctx: cachedOffCtx,
    bevelCanvas: cachedBevelOffscreen,
    bevelCtx: cachedBevelCtx,
  };
}

function withCutout(ctx: CanvasRenderingContext2D, drawFn: () => void): void {
  if (!cachedOffCtx || ctx !== cachedOffCtx) return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';
  drawFn();
  ctx.restore();
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smootherstep(t: number): number {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

const landmarkRgbCache = new Map<string, Rgb>();

function parseRgb(input: string): Rgb {
  const cached = landmarkRgbCache.get(input);
  if (cached) return cached;
  const s = input.trim();
  let result: Rgb = [120, 118, 150];
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3) {
      result = [
        parseInt(hex[0] + hex[0], 16) || 0,
        parseInt(hex[1] + hex[1], 16) || 0,
        parseInt(hex[2] + hex[2], 16) || 0,
      ];
    } else if (hex.length >= 6) {
      result = [
        parseInt(hex.slice(0, 2), 16) || 0,
        parseInt(hex.slice(2, 4), 16) || 0,
        parseInt(hex.slice(4, 6), 16) || 0,
      ];
    }
  } else {
    const m = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (m) {
      result = [Number(m[1]) || 0, Number(m[2]) || 0, Number(m[3]) || 0];
    }
  }
  if (landmarkRgbCache.size > 512) landmarkRgbCache.clear();
  landmarkRgbCache.set(input, result);
  return result;
}

function quantizeRgbKey(input: string): string {
  const c = parseRgb(input);
  return `${(c[0] >> 1)},${(c[1] >> 1)},${(c[2] >> 1)}`;
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const k = clamp01(t);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function rgbStr(rgb: Rgb): string {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

/**
 * Builds 100% opaque 3D sculptural gradients with strong lit-plane, shadow-plane, and
 * matte cornice bevel contrast so overlapping shapes stay seamless and solid against the Sun.
 */
function buildOpaquePalette(
  ctx: CanvasRenderingContext2D,
  biome: ActiveBiome,
  topY: number,
  baseY: number
): MonumentPalette {
  const skyTop = parseRgb(biome.palette.top);
  const skyMid = parseRgb(biome.palette.mid);
  const skyLow = parseRgb(biome.palette.low);
  const landFar = parseRgb(biome.palette.landFar);
  const landNear = parseRgb(biome.palette.landNear);
  const celestial = parseRgb(biome.celestialTint);
  const daylight = clamp01(biome.palette.daylight);

  // Warm solar key light by day/sunset, crisp silver-slate light at night (matte, zero glow)
  const litAccent = mixRgb(skyLow, celestial, 0.24 + daylight * 0.26);
  const coolAmbient = mixRgb(landNear, skyTop, 0.36);

  // Primary sunlit structural faces: rich solid stone anchored above distant sky value
  const upperStone = mixRgb(mixRgb(landFar, skyMid, 0.28), litAccent, 0.20 + daylight * 0.10);
  const midStone = mixRgb(mixRgb(landFar, landNear, 0.16), litAccent, 0.14);
  const baseStone = mixRgb(landFar, landNear, 0.34);

  // Deep receding 3D shadow planes: distinctly darker & cooler for bold volumetric separation
  const shadeTop = mixRgb(mixRgb(landFar, skyTop, 0.34), coolAmbient, 0.34);
  const shadeMid = mixRgb(mixRgb(landFar, landNear, 0.44), coolAmbient, 0.44);
  const shadeBase = mixRgb(landNear, coolAmbient, 0.56);

  // Matte sunlit architectural edges, cornices, roof ridges & brow highlights
  const rimTop = mixRgb(upperStone, litAccent, 0.46);
  const rimLow = mixRgb(midStone, litAccent, 0.34);

  const mainFill = ctx.createLinearGradient(0, topY, 0, baseY);
  mainFill.addColorStop(0, rgbStr(upperStone));
  mainFill.addColorStop(0.32, rgbStr(midStone));
  mainFill.addColorStop(0.74, rgbStr(mixRgb(midStone, baseStone, 0.65)));
  mainFill.addColorStop(1, rgbStr(baseStone));

  const shadeFill = ctx.createLinearGradient(0, topY, 0, baseY);
  shadeFill.addColorStop(0, rgbStr(shadeTop));
  shadeFill.addColorStop(0.45, rgbStr(shadeMid));
  shadeFill.addColorStop(1, rgbStr(shadeBase));

  const rimFill = ctx.createLinearGradient(0, topY, 0, baseY);
  rimFill.addColorStop(0, rgbStr(rimTop));
  rimFill.addColorStop(0.6, rgbStr(mixRgb(rimTop, rimLow, 0.55)));
  rimFill.addColorStop(1, rgbStr(rimLow));

  return {
    mainFill,
    shadeFill,
    rimFill,
  };
}

// ---------------------------------------------------------------------------
// 1. ANCIENT CHINA — Heavenly Nine-Tiered Pagoda & Cloud Spire
// ---------------------------------------------------------------------------
function drawChinaPagoda(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 0;

  // Distant flanking palace pavilions rising softly out of horizon mist
  const drawWing = (sign: -1 | 1) => {
    const x = sign * 112;
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(x - 62, baseY);
    ctx.lineTo(x - 56, -48);
    ctx.lineTo(x + 56, -48);
    ctx.lineTo(x + 62, baseY);
    ctx.closePath();
    ctx.fill();

    // Sweeping pavilion roof
    ctx.beginPath();
    ctx.moveTo(x - 80, -44);
    ctx.quadraticCurveTo(x - 42, -52, x - 34, -74);
    ctx.lineTo(x + 34, -74);
    ctx.quadraticCurveTo(x + 42, -52, x + 80, -44);
    ctx.quadraticCurveTo(x + 48, -38, x + 36, -42);
    ctx.lineTo(x - 36, -42);
    ctx.quadraticCurveTo(x - 48, -38, x - 80, -44);
    ctx.closePath();
    ctx.fill();

    // True sky cutout for arched gallery windows
    withCutout(ctx, () => {
      ctx.fillRect(x - 24, -36, 12, 24);
      ctx.fillRect(x + 12, -36, 12, 24);
    });
  };
  drawWing(-1);
  drawWing(1);

  // Solid lower terrace skirt anchoring foundation cleanly behind opaque far mountains
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(-174, baseY - 1, 348, 45);

  // Broad imperial stone terrace foundation
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-124, baseY);
  ctx.lineTo(-108, -28);
  ctx.lineTo(108, -28);
  ctx.lineTo(124, baseY);
  ctx.closePath();
  ctx.fill();

  // Nine graceful tapering tiers with upturned sweeping eaves
  const tiers = 9;
  let y = -28;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const bodyHalfW = 54 - t * 34;
    const roofHalfW = bodyHalfW + 26 - t * 13;
    const tierH = 26 - t * 6.5;
    const roofH = 11 - t * 3;
    const tipLift = 9 - t * 3.5;

    // Tier wall
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(-bodyHalfW, y - tierH, bodyHalfW * 2, tierH + 1);

    // Subtle shadow side (right third) for architectural form
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(bodyHalfW * 0.25, y - tierH, bodyHalfW * 0.75, tierH);

    // True arched central lantern bay sky cutout
    if (i < 7) {
      withCutout(ctx, () => {
        const archW = Math.max(4, bodyHalfW * 0.22);
        const archH = tierH * 0.54;
        ctx.beginPath();
        ctx.moveTo(-archW, y - 2);
        ctx.lineTo(-archW, y - 2 - archH * 0.65);
        ctx.quadraticCurveTo(0, y - 2 - archH * 1.15, archW, y - 2 - archH * 0.65);
        ctx.lineTo(archW, y - 2);
        ctx.closePath();
        ctx.fill();
      });
    }

    // Sweeping upturned roof eaves
    const eaveY = y - tierH;
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(-roofHalfW, eaveY - tipLift);
    ctx.quadraticCurveTo(-roofHalfW * 0.55, eaveY + 1, -bodyHalfW * 0.85, eaveY - roofH);
    ctx.lineTo(bodyHalfW * 0.85, eaveY - roofH);
    ctx.quadraticCurveTo(roofHalfW * 0.55, eaveY + 1, roofHalfW, eaveY - tipLift);
    ctx.quadraticCurveTo(roofHalfW * 0.72, eaveY + 6, bodyHalfW + 3, eaveY + 3);
    ctx.lineTo(-bodyHalfW - 3, eaveY + 3);
    ctx.quadraticCurveTo(-roofHalfW * 0.72, eaveY + 6, -roofHalfW, eaveY - tipLift);
    ctx.closePath();
    ctx.fill();

    // Soft sunlit rim tracing the left upturned roof ridge
    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-roofHalfW + 1, eaveY - tipLift);
    ctx.quadraticCurveTo(-roofHalfW * 0.52, eaveY, -bodyHalfW * 0.8, eaveY - roofH + 0.5);
    ctx.stroke();

    y = eaveY - roofH + 2;
  }

  // Slender celestial finial spire crowned with rings (trimmed cleanly inside horizon envelope)
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-8, y + 2);
  ctx.lineTo(-1.8, y - 50);
  ctx.lineTo(1.8, y - 50);
  ctx.lineTo(8, y + 2);
  ctx.closePath();
  ctx.fill();

  for (let r = 0; r < 4; r++) {
    const ry = y - 12 - r * 9;
    const rw = 9.5 - r * 1.5;
    ctx.fillRect(-rw, ry - 1.5, rw * 2, 3);
  }
  ctx.beginPath();
  ctx.arc(0, y - 52, 4, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// 2. ANCIENT EGYPT — Great Celestial Pyramid, Twin Granite Obelisks & Karnak Pylons
// ---------------------------------------------------------------------------
function drawEgyptMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 0;
  const skirtY = 44;

  // Grounded sandstone plateau base anchoring pyramids firmly behind opaque far mountains
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(-222, baseY - 1, 444, skirtY - baseY + 1);

  // Distant secondary pyramid on the right horizon
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(42, baseY);
  ctx.lineTo(148, -214);
  ctx.lineTo(222, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(148, -214);
  ctx.lineTo(222, baseY);
  ctx.lineTo(162, baseY);
  ctx.closePath();
  ctx.fill();

  // Monumental Great Pyramid centered gracefully
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-212, baseY);
  ctx.lineTo(-14, -318);
  ctx.lineTo(182, baseY);
  ctx.closePath();
  ctx.fill();

  // Shaded eastern facet creating crisp sculptural volume
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(-14, -318);
  ctx.lineTo(182, baseY);
  ctx.lineTo(22, baseY);
  ctx.closePath();
  ctx.fill();

  // Subtle sunlit limestone capstone shimmer & left ridge line
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-210, baseY - 2);
  ctx.lineTo(-14, -318);
  ctx.stroke();

  // Subtle horizontal masonry course bands across the shadow face
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 1;
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const py = -318 + t * 318;
    const lx = -14 + t * 36;
    const rx = -14 + t * 194;
    ctx.beginPath();
    ctx.moveTo(lx, py);
    ctx.lineTo(rx, py);
    ctx.stroke();
  }

  // Twin towering sky-piercing granite obelisks flanking the sacred causeway
  for (const [ox, h] of [
    [-176, 264],
    [136, 212],
  ] as const) {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(ox - 16, baseY);
    ctx.lineTo(ox - 10, -h + 36);
    ctx.lineTo(ox, -h);
    ctx.lineTo(ox + 10, -h + 36);
    ctx.lineTo(ox + 16, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(ox, -h);
    ctx.lineTo(ox + 10, -h + 36);
    ctx.lineTo(ox + 16, baseY);
    ctx.lineTo(ox + 2, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(ox - 10, -h + 36);
    ctx.lineTo(ox, -h);
    ctx.stroke();
  }

  // Left carved Karnak temple pylon gateway with true sky cutout
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-136, baseY + 2);
  ctx.lineTo(-128, -96);
  ctx.lineTo(-52, -96);
  ctx.lineTo(-44, baseY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(-90, -96);
  ctx.lineTo(-52, -96);
  ctx.lineTo(-44, baseY + 2);
  ctx.lineTo(-90, baseY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-130, -98, 80, 3.5);
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-102, baseY);
    ctx.lineTo(-102, -52);
    ctx.quadraticCurveTo(-90, -68, -78, -52);
    ctx.lineTo(-78, baseY);
    ctx.closePath();
    ctx.fill();
  });

  // Balancing right battered Karnak forecourt pylon flanking the sandstone causeway
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(32, baseY + 2);
  ctx.lineTo(40, -78);
  ctx.lineTo(108, -78);
  ctx.lineTo(116, baseY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(74, -78);
  ctx.lineTo(108, -78);
  ctx.lineTo(116, baseY + 2);
  ctx.lineTo(74, baseY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(38, -80, 72, 3);
  withCutout(ctx, () => {
    ctx.fillRect(62, -46, 24, 46);
  });
}

// ---------------------------------------------------------------------------
// 3. MAYAN HIGHLANDS — Temple of the Feathered Sun
// ---------------------------------------------------------------------------
function drawMayanMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 0;

  // Flanking distant jungle shrine silhouettes
  const drawSideShrine = (x: number, w: number, h: number) => {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(x - w, baseY);
    ctx.lineTo(x - w * 0.72, -h * 0.55);
    ctx.lineTo(x - w * 0.45, -h);
    ctx.lineTo(x + w * 0.45, -h);
    ctx.lineTo(x + w * 0.72, -h * 0.55);
    ctx.lineTo(x + w, baseY);
    ctx.closePath();
    ctx.fill();
  };
  drawSideShrine(-162, 58, 128);
  drawSideShrine(164, 52, 114);

  // Grounded stone terrace skirt preventing floating foundations on deep troughs
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(-220, baseY - 1, 436, 45);

  // Monumental 7-tier stepped Mesoamerican pyramid
  const tiers = 7;
  const maxW = 192;
  const minW = 54;
  const tierH = 29;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const botW = maxW - t * (maxW - minW);
    const topW = botW - 14;
    const yb = baseY - i * tierH;
    const yt = yb - tierH;

    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(-botW, yb + 1);
    ctx.lineTo(-topW, yt);
    ctx.lineTo(topW, yt);
    ctx.lineTo(botW, yb + 1);
    ctx.closePath();
    ctx.fill();

    // Right-side receding shadow step
    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(topW * 0.42, yt);
    ctx.lineTo(topW, yt);
    ctx.lineTo(botW, yb + 1);
    ctx.lineTo(botW * 0.44, yb + 1);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit horizontal terrace rim
    ctx.fillStyle = p.rimFill;
    ctx.fillRect(-topW, yt, topW * 1.4, 2.2);
  }

  // Grand central ceremonial stairway slicing up the pyramid face
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(-42, baseY);
  ctx.lineTo(-22, -tiers * tierH);
  ctx.lineTo(22, -tiers * tierH);
  ctx.lineTo(42, baseY);
  ctx.closePath();
  ctx.fill();

  // Horizontal stair striations
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 1;
  for (let s = 1; s < 14; s++) {
    const f = s / 14;
    const sy = -tiers * tierH * f;
    const sw = 42 - f * 20;
    ctx.beginPath();
    ctx.moveTo(-sw, sy);
    ctx.lineTo(sw, sy);
    ctx.stroke();
  }

  // Crowning sanctuary & soaring carved roof-comb
  const templeBase = -tiers * tierH;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-46, templeBase - 38, 92, 39);
  ctx.fillRect(-52, templeBase - 46, 104, 10);
  // Decorative stepped Mayan roof-comb
  ctx.beginPath();
  ctx.moveTo(-36, templeBase - 46);
  ctx.lineTo(-26, templeBase - 84);
  ctx.lineTo(0, templeBase - 94);
  ctx.lineTo(26, templeBase - 84);
  ctx.lineTo(36, templeBase - 46);
  ctx.closePath();
  ctx.fill();

  // Sanctuary doorway & carved sun-disc oculus cutout
  withCutout(ctx, () => {
    ctx.fillRect(-10, templeBase - 28, 20, 28);
    ctx.beginPath();
    ctx.arc(0, templeBase - 68, 12, 0, Math.PI * 2);
    ctx.fill();
  });
}

// ---------------------------------------------------------------------------
// 4. ANCIENT GREECE — Grand Marble Parthenon & Stepped Acropolis Terrace
// ---------------------------------------------------------------------------
function drawGreekMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Carved stepped marble retaining terrace & bastion wall (zero natural cliff)
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-224, -46, 448, 46 + baseY);
  ctx.fillRect(-206, -78, 412, 34);
  ctx.fillRect(-190, -104, 380, 28);

  // Shaded right terrace courses & vertical pilaster buttresses
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(92, -104, 98, 28);
  ctx.fillRect(108, -78, 98, 34);
  ctx.fillRect(126, -46, 98, 46 + baseY);
  for (let bx = -196; bx <= 196; bx += 44) {
    if (Math.abs(bx) < 38) continue;
    ctx.fillRect(bx - 5, -46, 10, 46 + baseY);
  }

  // Grand ceremonial central marble stairway ascending the terrace
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(-34, -104, 68, 104 + baseY);
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 1.6;
  for (let sy = -96; sy <= 0; sy += 12) {
    ctx.beginPath();
    ctx.moveTo(-34, sy);
    ctx.lineTo(34, sy);
    ctx.stroke();
  }

  // Crisp sunlit marble cornice ledges marking each retaining tier
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-224, -46, 448, 3.5);
  ctx.fillRect(-206, -78, 412, 3.5);
  ctx.fillRect(-190, -104, 380, 3.5);

  // Grand stepped stylobate platform centered right of center
  const px = 28;
  const py = -104;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(px - 156, py - 18, 312, 19);
  ctx.fillRect(px - 146, py - 28, 292, 11);

  // Recessed temple cella shadow wall behind the open colonnade
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(px - 110, py - 122, 220, 94);

  // Monumental row of 10 classical Doric columns (open sky gaps at outer bays)
  const cols = 10;
  const span = 264;
  ctx.fillStyle = p.mainFill;
  for (let i = 0; i < cols; i++) {
    const cx = px - span / 2 + (i * span) / (cols - 1);
    ctx.beginPath();
    ctx.moveTo(cx - 8.5, py - 28);
    ctx.lineTo(cx - 6.8, py - 124);
    ctx.lineTo(cx + 6.8, py - 124);
    ctx.lineTo(cx + 8.5, py - 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 10, py - 130, 20, 6);
  }

  // Entablature frieze & classical triangular pediment
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(px - 146, py - 150, 292, 22);
  ctx.beginPath();
  ctx.moveTo(px - 156, py - 150);
  ctx.lineTo(px, py - 208);
  ctx.lineTo(px + 156, py - 150);
  ctx.closePath();
  ctx.fill();

  // True recessed/open pediment tympanum window showing clean sky mist through
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(px - 106, py - 157);
    ctx.lineTo(px, py - 194);
    ctx.lineTo(px + 106, py - 157);
    ctx.closePath();
    ctx.fill();
  });

  // Sunlit marble rim tracing the left pediment slope & entablature top
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(px - 154, py - 150);
  ctx.lineTo(px, py - 207);
  ctx.stroke();

  // Towering Fluted Doric Victory Stele Column & Carved Urn Finial on the left terrace
  const sx = -154;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(sx - 30, py - 22, 60, 23);
  ctx.fillRect(sx - 24, py - 38, 48, 18);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(sx + 2, py - 38, 22, 39);

  // Tapered classical fluted marble shaft
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(sx - 15, py - 38);
  ctx.lineTo(sx - 11, py - 158);
  ctx.lineTo(sx + 11, py - 158);
  ctx.lineTo(sx + 15, py - 38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(sx + 1, py - 158);
  ctx.lineTo(sx + 11, py - 158);
  ctx.lineTo(sx + 15, py - 38);
  ctx.lineTo(sx + 2, py - 38);
  ctx.closePath();
  ctx.fill();

  // Doric echinus & abacus capital block
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(sx - 12, py - 158);
  ctx.lineTo(sx - 20, py - 170);
  ctx.lineTo(sx + 20, py - 170);
  ctx.lineTo(sx + 12, py - 158);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(sx - 22, py - 180, 44, 10);

  // Carved stone classical amphora urn & stepped plinth crowning the victory column
  ctx.fillRect(sx - 12, py - 188, 24, 9);
  ctx.beginPath();
  ctx.moveTo(sx - 8, py - 188);
  ctx.lineTo(sx - 13, py - 204);
  ctx.lineTo(sx - 7, py - 216);
  ctx.lineTo(sx + 7, py - 216);
  ctx.lineTo(sx + 13, py - 204);
  ctx.lineTo(sx + 8, py - 188);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(sx - 9, py - 222, 18, 6);

  // Sunlit western rim line along victory column
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx - 15, py - 38);
  ctx.lineTo(sx - 11, py - 158);
  ctx.moveTo(sx - 22, py - 180);
  ctx.lineTo(sx + 22, py - 180);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 5. ANGKOR TEMPLES — Colossal Five-Tower Lotus Sanctuary
// ---------------------------------------------------------------------------
function drawAngkorMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 0;

  const drawLotusTower = (x: number, bottomY: number, halfW: number, height: number) => {
    const tiers = 6;
    let y = bottomY;
    ctx.fillStyle = p.mainFill;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      const w = halfW * (1 - t * 0.62);
      const h = (height / tiers) * (1.16 - t * 0.25);
      // Curved carved Angkor lotus tier silhouette
      ctx.beginPath();
      ctx.moveTo(x - w, y + 1);
      ctx.quadraticCurveTo(x - w * 1.06, y - h * 0.55, x - w * 0.72, y - h);
      ctx.lineTo(x + w * 0.72, y - h);
      ctx.quadraticCurveTo(x + w * 1.06, y - h * 0.55, x + w, y + 1);
      ctx.closePath();
      ctx.fill();

      // Subtle vertical shadow rib on right flank
      ctx.fillStyle = p.shadeFill;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.22, y + 1);
      ctx.lineTo(x + w * 0.24, y - h);
      ctx.lineTo(x + w * 0.72, y - h);
      ctx.quadraticCurveTo(x + w * 1.06, y - h * 0.55, x + w, y + 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.mainFill;

      y -= h;
    }
    // Lotus-bud crown finial
    ctx.beginPath();
    ctx.moveTo(x - halfW * 0.34, y + 2);
    ctx.quadraticCurveTo(x - halfW * 0.42, y - 16, x, y - 34);
    ctx.quadraticCurveTo(x + halfW * 0.42, y - 16, x + halfW * 0.34, y + 2);
    ctx.closePath();
    ctx.fill();
  };

  // Broad horizontal gallery cloisters grounding the sanctuary cleanly behind far mountains
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-210, -48, 420, 92);
  ctx.fillRect(-156, -86, 312, 42);
  ctx.fillRect(-88, -120, 176, 38);

  // Outer wing towers
  drawLotusTower(-168, -48, 28, 128);
  drawLotusTower(168, -48, 28, 128);

  // Inner flanking towers
  drawLotusTower(-96, -84, 34, 174);
  drawLotusTower(96, -84, 34, 174);

  // Soaring colossal central lotus prang
  drawLotusTower(0, -108, 48, 206);

  // True sky colonnade openings along lower gallery
  withCutout(ctx, () => {
    for (let gx = -190; gx <= 190; gx += 24) {
      if (Math.abs(gx) < 20) continue;
      ctx.fillRect(gx - 5, -34, 10, 22);
    }
    ctx.fillRect(-16, -78, 32, 34);
  });
}

// ---------------------------------------------------------------------------
// 6. NORDIC FJORDS — Carved Runestone Ring-Gate & Dragon-Prow Great Hall
// ---------------------------------------------------------------------------
function drawNordicMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Massive stepped runestone causeway plinth anchoring all structures
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-214, -36, 428, 36 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(68, -36, 146, 36 + baseY);
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-214, -36, 428, 3.5);

  // Colossal carved concentric Runestone Ring-Gate (replaces World-Tree Yggdrasil)
  const gx = -32;
  const gy = -168;
  ctx.fillStyle = p.mainFill;
  // Wide battered stone portal piers
  ctx.beginPath();
  ctx.moveTo(gx - 124, -34);
  ctx.lineTo(gx - 108, gy + 12);
  ctx.lineTo(gx + 108, gy + 12);
  ctx.lineTo(gx + 124, -34);
  ctx.closePath();
  ctx.fill();

  // Outer carved monolith wheel crown
  ctx.beginPath();
  ctx.arc(gx, gy, 128, 0, Math.PI * 2);
  ctx.fill();

  // Shaded eastern arc of the ring-gate
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.arc(gx, gy, 128, -Math.PI * 0.35, Math.PI * 0.52);
  ctx.lineTo(gx + 124, -34);
  ctx.lineTo(gx + 34, -34);
  ctx.closePath();
  ctx.fill();

  // Stepped Nordic runic keystone finials crowning the ring arch
  ctx.fillStyle = p.mainFill;
  for (let i = -3; i <= 3; i++) {
    const ang = -Math.PI / 2 + i * 0.36;
    ctx.save();
    ctx.translate(gx + Math.cos(ang) * 130, gy + Math.sin(ang) * 130);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillRect(-9, -18, 18, 22);
    ctx.restore();
  }

  // True see-through circular sky portal punched clean through the ring-gate
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.arc(gx, gy, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(gx - 54, gy, 108, Math.abs(gy) - 34);
  });

  // Subtle carved runic ring rim circling the open sky portal
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(gx, gy, 88, 0, Math.PI * 2);
  ctx.stroke();

  // Ornate carved Norse dragon-prow great hall rising on the left terrace
  const hx = -152;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(hx - 54, -92, 108, 58);
  ctx.beginPath();
  ctx.moveTo(hx - 74, -86);
  ctx.quadraticCurveTo(hx - 32, -138, hx, -162);
  ctx.quadraticCurveTo(hx + 32, -138, hx + 74, -86);
  ctx.closePath();
  ctx.fill();
  // Carved curving dragon-head prow finials
  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx - 6, -158);
  ctx.quadraticCurveTo(hx - 24, -182, hx - 12, -196);
  ctx.moveTo(hx + 6, -158);
  ctx.quadraticCurveTo(hx + 24, -182, hx + 12, -196);
  ctx.stroke();
  withCutout(ctx, () => {
    ctx.fillRect(hx - 14, -76, 28, 30);
  });

  // Tall carved stave-hall spire standing cleanly on the right terrace
  const sx = 132;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(sx - 56, -86, 112, 52);
  const gables = [
    { hw: 74, base: -82, h: 36 },
    { hw: 52, base: -112, h: 34 },
    { hw: 32, base: -140, h: 36 },
  ];
  for (const g of gables) {
    ctx.beginPath();
    ctx.moveTo(sx - g.hw, g.base);
    ctx.quadraticCurveTo(sx - g.hw * 0.4, g.base - g.h * 0.35, sx, g.base - g.h);
    ctx.quadraticCurveTo(sx + g.hw * 0.4, g.base - g.h * 0.35, sx + g.hw, g.base);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(sx - 5, -172);
  ctx.lineTo(sx, -242);
  ctx.lineTo(sx + 5, -172);
  ctx.closePath();
  ctx.fill();
  // Crossbar stave-spire finial & timber shadow ribs
  ctx.fillRect(sx - 12, -214, 24, 5);
  ctx.fillStyle = p.shadeFill;
  for (let rx = -40; rx <= 40; rx += 16) {
    ctx.fillRect(sx + rx - 2, -80, 4, 44);
  }
}

// ---------------------------------------------------------------------------
// 7. INCAN ANDES — Stepped Cyclopean Citadel & Condor Sun Gate
// ---------------------------------------------------------------------------
function drawIncaMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Stepped trapezoidal stone citadel bastions & masonry terraces (zero mountain ridge)
  const tiers = [
    { hwBot: 228, hwTop: 208, yBot: baseY, yTop: -46 },
    { hwBot: 196, hwTop: 174, yBot: -44, yTop: -96 },
    { hwBot: 162, hwTop: 138, yBot: -94, yTop: -144 },
    { hwBot: 124, hwTop: 98, yBot: -142, yTop: -176 },
  ];
  for (const t of tiers) {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(-t.hwBot, t.yBot);
    ctx.lineTo(-t.hwTop, t.yTop);
    ctx.lineTo(t.hwTop, t.yTop);
    ctx.lineTo(t.hwBot, t.yBot);
    ctx.closePath();
    ctx.fill();

    // Right-side receding shaded bastion face
    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(t.hwTop * 0.25, t.yTop);
    ctx.lineTo(t.hwTop, t.yTop);
    ctx.lineTo(t.hwBot, t.yBot);
    ctx.lineTo(t.hwBot * 0.25, t.yBot);
    ctx.closePath();
    ctx.fill();

    // Sunlit stone terrace coping rim
    ctx.fillStyle = p.rimFill;
    ctx.fillRect(-t.hwTop, t.yTop, t.hwTop * 2, 3.5);
  }

  // Carved angled trapezoidal bastion buttresses along lower terraces
  ctx.fillStyle = p.shadeFill;
  for (const bx of [-164, -98, 98, 164]) {
    ctx.beginPath();
    ctx.moveTo(bx - 16, baseY);
    ctx.lineTo(bx - 10, -46);
    ctx.lineTo(bx + 10, -46);
    ctx.lineTo(bx + 16, baseY);
    ctx.closePath();
    ctx.fill();
  }

  // Central monumental trapezoidal grand staircase
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(-48, baseY);
  ctx.lineTo(-32, -174);
  ctx.lineTo(32, -174);
  ctx.lineTo(48, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 1.6;
  for (let i = 1; i <= 10; i++) {
    const f = i / 11;
    const sy = baseY - (baseY + 174) * f;
    const hw = 48 - f * 16;
    ctx.beginPath();
    ctx.moveTo(-hw, sy);
    ctx.lineTo(hw, sy);
    ctx.stroke();
  }

  // Flanking carved condor-wing stone parapets crowning the upper bastion
  const gateY = -172;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-162, gateY - 24);
  ctx.quadraticCurveTo(-96, gateY - 62, -46, gateY - 48);
  ctx.lineTo(-46, gateY + 14);
  ctx.lineTo(-118, gateY + 14);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(162, gateY - 24);
  ctx.quadraticCurveTo(96, gateY - 62, 46, gateY - 48);
  ctx.lineTo(46, gateY + 14);
  ctx.lineTo(118, gateY + 14);
  ctx.closePath();
  ctx.fill();

  // Corner watchtower shrines on the middle citadel terrace
  for (const sx of [-152, 152]) {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(sx - 22, -94);
    ctx.lineTo(sx - 16, -152);
    ctx.lineTo(sx + 16, -152);
    ctx.lineTo(sx + 22, -94);
    ctx.closePath();
    ctx.fill();
    withCutout(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(sx - 7, -110);
      ctx.lineTo(sx - 5, -138);
      ctx.lineTo(sx + 5, -138);
      ctx.lineTo(sx + 7, -110);
      ctx.closePath();
      ctx.fill();
    });
  }

  // Monumental trapezoidal Andean Sun Gate crowning the citadel
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-60, gateY + 12);
  ctx.lineTo(-50, gateY - 124);
  ctx.lineTo(50, gateY - 124);
  ctx.lineTo(60, gateY + 12);
  ctx.closePath();
  ctx.fill();

  // True open trapezoidal sky portal punched cleanly through the Sun Gate
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-25, gateY + 14);
    ctx.lineTo(-18, gateY - 72);
    ctx.lineTo(18, gateY - 72);
    ctx.lineTo(25, gateY + 14);
    ctx.closePath();
    ctx.fill();
  });

  // Carved sun-crest lintel crown
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-48, gateY - 108, 96, 10);
  ctx.beginPath();
  ctx.arc(0, gateY - 86, 9, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// 8. ROSE CITY OF PETRA — Monolithic Treasury Facade & Temple Pylons
// ---------------------------------------------------------------------------
function drawPetraMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Symmetric carved monolithic temple pylons with battered walls & stepped cornices (zero canyon cliffs)
  for (const sign of [-1, 1] as const) {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(sign * 102, baseY);
    ctx.lineTo(sign * 112, -264);
    ctx.lineTo(sign * 188, -264);
    ctx.lineTo(sign * 204, baseY);
    ctx.closePath();
    ctx.fill();

    // Stepped Nabataean crowstep crenellations crowning each carved pylon
    for (let s = 0; s < 3; s++) {
      const topW = 80 - s * 18;
      ctx.fillRect(sign * 150 - topW / 2, -274 - s * 12, topW, 13);
    }

    // Recessed pylon shadow band
    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(sign * 144, -264);
    ctx.lineTo(sign * 188, -264);
    ctx.lineTo(sign * 204, baseY);
    ctx.lineTo(sign * 148, baseY);
    ctx.closePath();
    ctx.fill();

    // Carved cornice moldings & sunlit inner vertical edge
    ctx.fillStyle = p.rimFill;
    ctx.fillRect(sign === -1 ? -192 : 108, -264, 84, 5);
    ctx.fillRect(sign === -1 ? -196 : 104, -142, 92, 4);

    // Colonnaded side gallery wing extending outward from each pylon
    ctx.fillStyle = p.mainFill;
    const wingX = sign === -1 ? -238 : 196;
    ctx.fillRect(wingX, -112, 42, 112 + baseY);
    withCutout(ctx, () => {
      const wx = sign === -1 ? -224 : 210;
      ctx.fillRect(wx, -86, 14, 52);
    });
  }

  // Grand central recessed masonry wall connecting the twin temple pylons
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(-108, -252, 216, 252 + baseY);

  // Lower monumental colonnade story
  ctx.fillStyle = p.mainFill;
  const cols = 6;
  for (let i = 0; i < cols; i++) {
    const cx = -84 + i * (168 / (cols - 1));
    ctx.fillRect(cx - 7, -124, 14, 124 + baseY);
  }

  // True open sanctuary doorway portal showing clean sky mist through
  withCutout(ctx, () => {
    ctx.fillRect(-20, -76, 40, 76 + baseY);
  });

  // Classical lower cornice & wide central pediment
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-104, -142, 208, 20);
  ctx.beginPath();
  ctx.moveTo(-98, -142);
  ctx.lineTo(0, -182);
  ctx.lineTo(98, -142);
  ctx.closePath();
  ctx.fill();

  // Upper broken pediment bays flanking the signature central Tholos urn dome
  const drawSideBay = (sign: -1 | 1) => {
    const bx = sign * 68;
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(bx - 22, -238, 44, 88);
    ctx.beginPath();
    ctx.moveTo(bx - sign * 22, -238);
    ctx.lineTo(bx + sign * 26, -258);
    ctx.lineTo(bx + sign * 26, -236);
    ctx.closePath();
    ctx.fill();
    withCutout(ctx, () => {
      ctx.fillRect(bx - 10, -220, 20, 52);
    });
  };
  drawSideBay(-1);
  drawSideBay(1);

  // Iconic central Tholos rotunda & towering urn finial
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-26, -234, 52, 82);
  ctx.beginPath();
  ctx.moveTo(-30, -234);
  ctx.quadraticCurveTo(0, -278, 30, -234);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -270, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Soft sunlit rim tracing inner left pylon edge
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-102, baseY);
  ctx.lineTo(-112, -264);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 9. ANCIENT INDIA — Grand Lotus Mahal & Sky Minarets
// ---------------------------------------------------------------------------
function drawIndiaMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 0;

  // Elevated grand marble plinth terrace anchored deeply behind far mountains
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-208, -32, 416, 76);

  // Soaring twin outer tapered minarets framing the sky panorama
  const drawMinaret = (x: number, h: number) => {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(x - 16, -32);
    ctx.lineTo(x - 8.5, -32 - h);
    ctx.lineTo(x + 8.5, -32 - h);
    ctx.lineTo(x + 16, -32);
    ctx.closePath();
    ctx.fill();

    // Balcony cornice rings
    for (const frac of [0.36, 0.68, 0.96]) {
      const by = -32 - h * frac;
      const bw = 17 - frac * 6.5;
      ctx.fillRect(x - bw, by - 3, bw * 2, 6);
    }
    // Delicate minaret domelet & spire
    const topY = -32 - h;
    ctx.beginPath();
    ctx.moveTo(x - 9, topY);
    ctx.quadraticCurveTo(x - 11, topY - 16, x, topY - 26);
    ctx.quadraticCurveTo(x + 11, topY - 16, x + 9, topY);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 1.2, topY - 40, 2.4, 15);
  };
  drawMinaret(-182, 224);
  drawMinaret(182, 224);

  // Main grand symmetrical palace facade
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-132, -138, 264, 107);

  // Shaded right facade wing for subtle architectural depth
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(46, -138, 86, 107);

  // Deep iconic central cusped iwan archway & flanking gallery alcoves
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-36, -32);
    ctx.lineTo(-36, -90);
    ctx.quadraticCurveTo(-24, -118, 0, -126);
    ctx.quadraticCurveTo(24, -118, 36, -90);
    ctx.lineTo(36, -32);
    ctx.closePath();
    ctx.fill();

    for (const ax of [-86, 86]) {
      ctx.beginPath();
      ctx.moveTo(ax - 18, -32);
      ctx.lineTo(ax - 18, -76);
      ctx.quadraticCurveTo(ax, -98, ax + 18, -76);
      ctx.lineTo(ax + 18, -32);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Twin flanking chhatri domed pavilions
  const drawOnionDome = (cx: number, by: number, rx: number, h: number, finialH: number) => {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.84, by + 2);
    ctx.bezierCurveTo(
      cx - rx * 1.18,
      by - h * 0.36,
      cx - rx * 0.96,
      by - h * 0.78,
      cx,
      by - h
    );
    ctx.bezierCurveTo(
      cx + rx * 0.96,
      by - h * 0.78,
      cx + rx * 1.18,
      by - h * 0.36,
      cx + rx * 0.84,
      by + 2
    );
    ctx.closePath();
    ctx.fill();
    // Spire finial
    ctx.fillRect(cx - 1.5, by - h - finialH, 3, finialH + 2);
    ctx.beginPath();
    ctx.arc(cx, by - h - finialH * 0.6, 3.6, 0, Math.PI * 2);
    ctx.fill();
  };

  for (const cx of [-82, 82]) {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(cx - 22, -166, 44, 30);
    drawOnionDome(cx, -164, 25, 42, 20);
  }

  // Colossal central drum & scalloped lotus dome soaring half-sky high
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-54, -172, 108, 36);
  drawOnionDome(0, -170, 62, 98, 42);

  // Subtle sunlit highlight sweeping left curve of the central dome
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-52, -172);
  ctx.bezierCurveTo(-72, -206, -56, -246, -2, -267);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 10. BABYLON GARDENS — Colossal Hanging Ziggurat of Banners & Lanterns
// ---------------------------------------------------------------------------
function drawBabylonMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  const tiers = 6;
  const maxW = 216;
  const minW = 58;
  const tierH = 38;

  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const hw = maxW - t * (maxW - minW);
    const yb = -i * tierH;
    const yt = yb - tierH;
    const slabBottom = i === 0 ? baseY : yb + 1;

    // Massive terraced glazed-brick ziggurat slab
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(-hw, yt, hw * 2, slabBottom - yt);

    // Subtle shaded right quadrant
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(hw * 0.35, yt, hw * 0.65, slabBottom - yt);

    // Repeating vaulted aqueduct arch bays truly cut open across each terrace face
    const archSpacing = 28;
    const count = Math.max(2, Math.floor((hw * 1.75) / archSpacing));
    withCutout(ctx, () => {
      for (let a = 0; a < count; a++) {
        const ax = -((count - 1) * archSpacing) / 2 + a * archSpacing;
        ctx.beginPath();
        ctx.moveTo(ax - 7, yb - 2);
        ctx.lineTo(ax - 7, yt + 16);
        ctx.quadraticCurveTo(ax, yt + 5, ax + 7, yt + 16);
        ctx.lineTo(ax + 7, yb - 2);
        ctx.closePath();
        ctx.fill();
      }
    });

    // Ceremonial hanging silk banners & suspended bronze lantern chains (zero foliage)
    const bannerCount = Math.max(2, Math.floor(hw / 54));
    for (let b = 0; b < bannerCount; b++) {
      const bx = -hw + 18 + (bannerCount === 1 ? 0 : (b * (hw * 2 - 36)) / (bannerCount - 1));
      const bLen = 18 + ((b + i) % 2) * 8;
      // Vertical silk banner tapering to forked pennant
      ctx.fillStyle = p.mainFill;
      ctx.beginPath();
      ctx.moveTo(bx - 5, yt);
      ctx.lineTo(bx + 5, yt);
      ctx.lineTo(bx + 5, yt + bLen);
      ctx.lineTo(bx, yt + bLen - 5);
      ctx.lineTo(bx - 5, yt + bLen);
      ctx.closePath();
      ctx.fill();
    }

    // Slender architectural water-spout aqueduct ribbons along terrace outer corners
    if (i > 0) {
      ctx.fillStyle = p.rimFill;
      ctx.fillRect(-hw + 3, yt, 2.5, tierH);
      ctx.fillRect(hw - 5.5, yt, 2.5, tierH);
    }

    // Crisp horizontal crenellated parapet coping
    ctx.fillStyle = p.rimFill;
    ctx.fillRect(-hw, yt - 1, hw * 2, 2.6);
  }

  // Towering domed star-observatory shrine crowning the ziggurat
  const topY = -tiers * tierH;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-48, topY - 36, 96, 38);
  ctx.beginPath();
  ctx.moveTo(-40, topY - 36);
  ctx.quadraticCurveTo(-36, topY - 82, 0, topY - 88);
  ctx.quadraticCurveTo(36, topY - 82, 40, topY - 36);
  ctx.closePath();
  ctx.fill();

  // Flanking slender bronze brazier obelisks crowning summit terrace
  for (const fx of [-48, 48]) {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(fx - 4, topY - 58, 8, 26);
    ctx.fillStyle = p.rimFill;
    ctx.beginPath();
    ctx.arc(fx, topY - 62, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-2, topY - 114, 4, 28);
  ctx.fillStyle = p.rimFill;
  ctx.beginPath();
  ctx.arc(0, topY - 116, 4.8, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// 11. ANCIENT ROME — Grand Amphitheatre & Sky Aqueduct
// ---------------------------------------------------------------------------
function drawRomanMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Soaring multi-tier stone aqueduct marching across the right ridge
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(10, -148, 232, 16);
  ctx.fillRect(10, -82, 232, 12);
  for (let ax = 28; ax <= 232; ax += 36) {
    ctx.fillRect(ax - 6, -138, 12, 138 + baseY);
  }
  // Upper & lower aqueduct arches carved cleanly to the sky
  withCutout(ctx, () => {
    for (let ax = 46; ax <= 214; ax += 36) {
      ctx.beginPath();
      ctx.moveTo(ax - 11, -82);
      ctx.lineTo(ax - 11, -118);
      ctx.quadraticCurveTo(ax, -134, ax + 11, -118);
      ctx.lineTo(ax + 11, -82);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(ax - 11, baseY);
      ctx.lineTo(ax - 11, -46);
      ctx.quadraticCurveTo(ax, -68, ax + 11, -46);
      ctx.lineTo(ax + 11, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Monumental Colosseum amphitheatre dominating the left horizon
  const cx = -74;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(cx - 146, baseY);
  ctx.lineTo(cx - 142, -264);
  ctx.quadraticCurveTo(cx - 84, -276, cx - 10, -262);
  // Iconic ruined stepped eastern crown descending gracefully
  ctx.lineTo(cx + 22, -214);
  ctx.lineTo(cx + 56, -192);
  ctx.lineTo(cx + 88, -152);
  ctx.lineTo(cx + 124, -128);
  ctx.lineTo(cx + 138, baseY);
  ctx.closePath();
  ctx.fill();

  // Crowning triumphal attic arch & bronze finial rising above the Colosseum west crest
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(cx - 106, -296, 62, 34);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(cx - 72, -296, 28, 34);
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(cx - 114, -296);
  ctx.lineTo(cx - 75, -314);
  ctx.lineTo(cx - 36, -296);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 77, -330, 4, 18);

  // Subtle vertical curved shade on outer eastern flank
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(cx + 16, -218);
  ctx.lineTo(cx + 88, -152);
  ctx.lineTo(cx + 124, -128);
  ctx.lineTo(cx + 138, baseY);
  ctx.lineTo(cx + 24, baseY);
  ctx.closePath();
  ctx.fill();

  // Three stacked tiers of classic arched Roman arcades carved cleanly to the sky
  const rows = [
    { y: -12, h: 48, maxX: 112 },
    { y: -78, h: 46, maxX: 102 },
    { y: -144, h: 44, maxX: 74 },
  ];
  withCutout(ctx, () => {
    for (const row of rows) {
      for (let ox = -120; ox <= row.maxX; ox += 26) {
        ctx.beginPath();
        ctx.moveTo(cx + ox - 8, row.y);
        ctx.lineTo(cx + ox - 8, row.y - row.h * 0.62);
        ctx.quadraticCurveTo(cx + ox, row.y - row.h * 1.05, cx + ox + 8, row.y - row.h * 0.62);
        ctx.lineTo(cx + ox + 8, row.y);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Attic triumphal crest archway cutout
    ctx.beginPath();
    ctx.moveTo(cx - 86, -264);
    ctx.lineTo(cx - 86, -280);
    ctx.arc(cx - 75, -280, 11, Math.PI, Math.PI * 2);
    ctx.lineTo(cx - 64, -264);
    ctx.closePath();
    ctx.fill();
  });

  // Sunlit rim tracing cornice belts
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 1.8;
  for (const ly of [-70, -136, -202]) {
    ctx.beginPath();
    ctx.moveTo(cx - 142, ly);
    ctx.lineTo(cx + (ly < -190 ? 20 : 120), ly);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// 12. BAMBOO VALLEY — Grand Jade Pagoda Pavilion & Arched Moon-Bridge
// ---------------------------------------------------------------------------
function drawBambooMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Sweeping carved stone moon-bridge embankment spanning the horizon
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-228, baseY);
  ctx.lineTo(-228, -44);
  ctx.quadraticCurveTo(0, -108, 228, -44);
  ctx.lineTo(228, baseY);
  ctx.closePath();
  ctx.fill();

  // Subtle shaded right half of the stone bridge flank
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(22, -88);
  ctx.quadraticCurveTo(132, -82, 228, -44);
  ctx.lineTo(228, baseY);
  ctx.lineTo(36, baseY);
  ctx.closePath();
  ctx.fill();

  // Grand open circular moon-bridge arch punched straight through to sky mist
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.arc(0, 6, 66, Math.PI * 0.9, Math.PI * 2.1);
    ctx.lineTo(66, baseY);
    ctx.lineTo(-66, baseY);
    ctx.closePath();
    ctx.fill();
  });

  // Sunlit balustrade rim tracing the curving bridge crest
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-226, -44);
  ctx.quadraticCurveTo(0, -108, 226, -44);
  ctx.stroke();

  // Flanking tall carved octagonal jade lantern pillars
  for (const sign of [-1, 1] as const) {
    const lx = sign * 168;
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(lx - 14, -184, 28, 148 + baseY);
    ctx.fillRect(lx - 22, -196, 44, 14);
    // Flared carved stone lantern firebox & tiered cap
    ctx.fillRect(lx - 18, -228, 36, 34);
    ctx.beginPath();
    ctx.moveTo(lx - 34, -224);
    ctx.quadraticCurveTo(lx, -252, lx + 34, -224);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(lx - 3, -264, 6, 18);

    // Open carved lantern window pane
    withCutout(ctx, () => {
      ctx.fillRect(lx - 8, -218, 16, 16);
    });
  }

  // Towering three-tier Jade Mist Pavilion crowning the moon-bridge center
  const tiers = [
    { y: -88, bodyW: 112, bodyH: 56, eaveW: 158, eaveH: 30 },
    { y: -158, bodyW: 84, bodyH: 48, eaveW: 122, eaveH: 26 },
    { y: -218, bodyW: 54, bodyH: 42, eaveW: 88, eaveH: 26 },
  ];
  for (const t of tiers) {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(-t.bodyW / 2, t.y - t.bodyH, t.bodyW, t.bodyH + 14);
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(t.bodyW * 0.14, t.y - t.bodyH, t.bodyW * 0.36, t.bodyH + 14);

    // Open lattice gallery arches cut through each story
    withCutout(ctx, () => {
      const n = t.bodyW > 95 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const ax = n === 1 ? 0 : (i - 1) * 28;
        ctx.fillRect(ax - 7, t.y - t.bodyH + 14, 14, t.bodyH - 22);
      }
    });

    // Upturned sweeping tiled roof eave
    const ey = t.y - t.bodyH;
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(-t.eaveW / 2, ey - 10);
    ctx.quadraticCurveTo(-t.eaveW * 0.25, ey + 6, -t.bodyW * 0.34, ey - t.eaveH);
    ctx.lineTo(t.bodyW * 0.34, ey - t.eaveH);
    ctx.quadraticCurveTo(t.eaveW * 0.25, ey + 6, t.eaveW / 2, ey - 10);
    ctx.quadraticCurveTo(t.eaveW * 0.3, ey + 12, 0, ey + 6);
    ctx.quadraticCurveTo(-t.eaveW * 0.3, ey + 12, -t.eaveW / 2, ey - 10);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-t.eaveW / 2 + 2, ey - 9);
    ctx.quadraticCurveTo(-t.eaveW * 0.24, ey + 5, -t.bodyW * 0.34, ey - t.eaveH + 1);
    ctx.stroke();
  }

  // Slender ceremonial bronze roof finial spire
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-3, -328, 6, 48);
  ctx.fillStyle = p.rimFill;
  ctx.beginPath();
  ctx.arc(0, -330, 6, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// 13. KYOTO SHRINES — Colossal Floating O-Torii Gate
// ---------------------------------------------------------------------------
function drawKyotoToriiMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Massive tapering sacred pillars anchored deeply behind mountains
  ctx.fillStyle = p.mainFill;
  for (const sign of [-1, 1] as const) {
    const px = sign * 108;
    ctx.beginPath();
    ctx.moveTo(px - 24, baseY);
    ctx.lineTo(px - 15, -288);
    ctx.lineTo(px + 15, -288);
    ctx.lineTo(px + 24, baseY);
    ctx.closePath();
    ctx.fill();

    // Subtle shadow flank
    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(px + 4, -288);
    ctx.lineTo(px + 15, -288);
    ctx.lineTo(px + 24, baseY);
    ctx.lineTo(px + 6, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.mainFill;
  }

  // Secondary lower tie-beam (nuki) projecting gracefully past both pillars
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-170, -242, 340, 24);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(-170, -226, 340, 8);

  // Monumental doubly curved upper lintel (kasagi & shimaki) soaring to hero height (-318)
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-222, -318);
  ctx.quadraticCurveTo(-114, -286, 0, -286);
  ctx.quadraticCurveTo(114, -286, 222, -318);
  ctx.lineTo(212, -282);
  ctx.quadraticCurveTo(110, -256, 0, -256);
  ctx.quadraticCurveTo(-110, -256, -212, -282);
  ctx.closePath();
  ctx.fill();

  // Sunlit sky-rim along the sweeping upper curve
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-220, -316);
  ctx.quadraticCurveTo(-112, -284, 0, -284);
  ctx.quadraticCurveTo(112, -284, 220, -316);
  ctx.stroke();

  // Central framed shrine plaque tablet (gakuzuka) suspended between beams
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-24, -270, 48, 48);
  withCutout(ctx, () => {
    ctx.fillRect(-15, -260, 30, 30);
  });

  // Soft distant shrine roofline resting peacefully beneath the central arch
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(-88, -68);
  ctx.quadraticCurveTo(-26, -88, 0, -116);
  ctx.quadraticCurveTo(26, -88, 88, -68);
  ctx.lineTo(74, baseY);
  ctx.lineTo(-74, baseY);
  ctx.closePath();
  ctx.fill();
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-20, baseY);
    ctx.lineTo(-20, -36);
    ctx.arc(0, -36, 20, Math.PI, Math.PI * 2);
    ctx.lineTo(20, baseY);
    ctx.closePath();
    ctx.fill();
  });
}

// ---------------------------------------------------------------------------
// 14. LANTERN VILLAGE — Colossal Sky Festival Lantern Tower
// ---------------------------------------------------------------------------
function drawLanternTowerMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Heavy sweeping curved timber legs supporting the great lantern
  ctx.fillStyle = p.mainFill;
  for (const sign of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(sign * 134, baseY);
    ctx.quadraticCurveTo(sign * 108, -110, sign * 76, -226);
    ctx.lineTo(sign * 52, -226);
    ctx.quadraticCurveTo(sign * 82, -112, sign * 104, baseY);
    ctx.closePath();
    ctx.fill();
  }

  // Crossed hanging ridge collar & sweeping flared pavilion canopy roof
  ctx.fillRect(-108, -232, 216, 16);
  ctx.beginPath();
  ctx.moveTo(-176, -242);
  ctx.quadraticCurveTo(-84, -248, -42, -296);
  ctx.lineTo(42, -296);
  ctx.quadraticCurveTo(84, -248, 176, -242);
  ctx.quadraticCurveTo(106, -224, 0, -228);
  ctx.quadraticCurveTo(-106, -224, -176, -242);
  ctx.closePath();
  ctx.fill();

  // Tall crowning festival roof finial
  ctx.fillRect(-4, -330, 8, 36);
  ctx.beginPath();
  ctx.arc(0, -332, 6, 0, Math.PI * 2);
  ctx.fill();

  // Giant ribbed ceremonial festival lantern suspended majestically inside the arch
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-34, -214, 68, 14);
  ctx.beginPath();
  ctx.ellipse(0, -138, 72, 66, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle carved matte inner paper ribs
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2;
  for (const dy of [-40, -16, 8, 32]) {
    const rw = Math.sqrt(Math.max(0, 1 - (dy / 66) ** 2)) * 70;
    ctx.beginPath();
    ctx.moveTo(-rw, -138 + dy);
    ctx.quadraticCurveTo(0, -138 + dy + 8, rw, -138 + dy);
    ctx.stroke();
  }

  // Central decorative emblem cutout inside the lantern face
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.arc(0, -138, 22, 0, Math.PI * 2);
    ctx.fill();
  });

  // Lower brass collar & swaying silhouette tassel drifting behind the ridge
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-30, -76, 60, 12);
  ctx.beginPath();
  ctx.moveTo(-12, -64);
  ctx.lineTo(-22, baseY);
  ctx.lineTo(22, baseY);
  ctx.lineTo(12, -64);
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------------------
// 15. ANCIENT BATTLEGROUND — Colossal Guardian Blade & War Banners
// ---------------------------------------------------------------------------
function drawBattlegroundMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Flanking tall windswept war-banner standards planted behind the ridge
  const drawBanner = (x: number, h: number, dir: -1 | 1) => {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(x - 3, -h, 6, h + baseY);
    ctx.beginPath();
    ctx.moveTo(x, -h + 12);
    ctx.quadraticCurveTo(x + dir * 48, -h + 26, x + dir * 82, -h + 10);
    ctx.quadraticCurveTo(x + dir * 64, -h + 52, x + dir * 88, -h + 84);
    ctx.quadraticCurveTo(x + dir * 36, -h + 72, x, -h + 106);
    ctx.closePath();
    ctx.fill();
  };
  drawBanner(-132, 242, -1);
  drawBanner(132, 256, 1);

  // Colossal weathered guardian greatsword tilted heroically into the sky
  ctx.save();
  ctx.rotate(-0.14);

  // Broad monumental blade plunging behind the opaque mountains (kept inside buffer bottom)
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-36, baseY);
  ctx.lineTo(-26, -184);
  ctx.lineTo(26, -184);
  ctx.lineTo(36, baseY);
  ctx.closePath();
  ctx.fill();

  // Subtle recessed central fuller groove
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(-5, -172, 10, 172 + baseY);

  // Wide sweeping winged crossguard
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-108, -196);
  ctx.quadraticCurveTo(-54, -172, 0, -178);
  ctx.quadraticCurveTo(54, -172, 108, -196);
  ctx.lineTo(96, -214);
  ctx.quadraticCurveTo(44, -198, 0, -206);
  ctx.quadraticCurveTo(-44, -198, -96, -214);
  ctx.closePath();
  ctx.fill();

  // Tall sculpted grip & radiant ring pommel soaring into sky mist
  ctx.fillRect(-13, -278, 26, 76);
  ctx.beginPath();
  ctx.arc(0, -296, 22, 0, Math.PI * 2);
  ctx.fill();
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.arc(0, -296, 9, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();

  // Low weathered stone battlements flanking the base
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(-208, -44, 118, 44 + baseY);
  ctx.fillRect(92, -38, 116, 38 + baseY);
}

// ---------------------------------------------------------------------------
// 16. WINDMILL MEADOWS — Grand Heritage Sky-Mill
// ---------------------------------------------------------------------------
function drawWindmillMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Soft distant vaulted barn/granary silhouette off the right shoulder
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(46, baseY);
  ctx.lineTo(46, -68);
  ctx.quadraticCurveTo(120, -124, 194, -68);
  ctx.lineTo(194, baseY);
  ctx.closePath();
  ctx.fill();

  // Towering tapered stone-and-timber mill tower
  const mx = -28;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(mx - 88, baseY);
  ctx.lineTo(mx - 42, -212);
  ctx.lineTo(mx + 42, -212);
  ctx.lineTo(mx + 88, baseY);
  ctx.closePath();
  ctx.fill();

  // Shaded right curvature for soft cylindrical volume
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(mx + 6, -212);
  ctx.lineTo(mx + 42, -212);
  ctx.lineTo(mx + 88, baseY);
  ctx.lineTo(mx + 14, baseY);
  ctx.closePath();
  ctx.fill();

  // Domed mill cap roof & upper wooden gallery rim
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(mx - 58, -112, 116, 10);
  ctx.beginPath();
  ctx.moveTo(mx - 46, -210);
  ctx.quadraticCurveTo(mx - 42, -264, mx, -268);
  ctx.quadraticCurveTo(mx + 42, -264, mx + 46, -210);
  ctx.closePath();
  ctx.fill();

  // Tall arched mill windows
  withCutout(ctx, () => {
    for (const wy of [-166, -138, -68]) {
      ctx.beginPath();
      ctx.arc(mx, wy, 9, Math.PI, 0);
      ctx.lineTo(mx + 9, wy + 18);
      ctx.lineTo(mx - 9, wy + 18);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Immense sweeping four-blade latticed sky-mill sails dominating the sky
  ctx.save();
  ctx.translate(mx, -212);
  ctx.rotate(0.58);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    // Primary spar (sized cleanly inside buffer top envelope)
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(-3.5, 0, 7, 146);
    // Open timber lattice frame showing live sky cleanly between rungs
    ctx.strokeStyle = p.mainFill;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(4, 22, 28, 116);
    for (let r = 42; r <= 126; r += 20) {
      ctx.beginPath();
      ctx.moveTo(4, r);
      ctx.lineTo(32, r);
      ctx.stroke();
    }
  }
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 17. MOAI CLIFFS — Stepped Ahu Sanctuary & Chiseled Basalt Trilithon Monoliths
// ---------------------------------------------------------------------------
function drawMoaiMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Ceremonial stepped stone ahu platform grounding all monoliths across the horizon
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(-208, -18, 416, baseY + 18);
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-186, -34, 372, 18);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(0, -34, 186, 18);
  withCutout(ctx, () => {
    for (const gx of [-152, 0, 152]) {
      ctx.beginPath();
      ctx.moveTo(gx - 12, baseY);
      ctx.lineTo(gx - 12, -2);
      ctx.arc(gx, -2, 12, Math.PI, Math.PI * 2);
      ctx.lineTo(gx + 12, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Flanking chiseled rectangular megalithic monolith steles with overhanging capstones
  const drawStelePillar = (cx: number, w: number, h: number) => {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.56, -32);
    ctx.lineTo(cx - w * 0.42, -32 - h);
    ctx.lineTo(cx + w * 0.42, -32 - h);
    ctx.lineTo(cx + w * 0.56, -32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(cx + 2, -32 - h);
    ctx.lineTo(cx + w * 0.42, -32 - h);
    ctx.lineTo(cx + w * 0.56, -32);
    ctx.lineTo(cx + 4, -32);
    ctx.closePath();
    ctx.fill();

    // Heavy rectangular basalt lintel capstone
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(cx - w * 0.54, -32 - h - 24, w * 1.08, 26);
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(cx + 2, -32 - h - 24, w * 0.52, 26);

    // Crisp rectangular slit window cutout
    withCutout(ctx, () => {
      ctx.fillRect(cx - 5, -32 - h * 0.72, 10, h * 0.44);
    });

    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.56, -32);
    ctx.lineTo(cx - w * 0.42, -32 - h);
    ctx.moveTo(cx - w * 0.54, -32 - h - 24);
    ctx.lineTo(cx + 12, -32 - h - 24);
    ctx.stroke();
  };

  drawStelePillar(-136, 56, 174);
  drawStelePillar(136, 56, 182);

  // Towering central stepped Megalithic Trilithon Sanctuary Arch
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-78, -32);
  ctx.lineTo(-64, -242);
  ctx.lineTo(64, -242);
  ctx.lineTo(78, -32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(14, -242);
  ctx.lineTo(64, -242);
  ctx.lineTo(78, -32);
  ctx.lineTo(16, -32);
  ctx.closePath();
  ctx.fill();

  // Hollow rectangular sky portal carved cleanly through the central trilithon piers
  withCutout(ctx, () => {
    ctx.fillRect(-26, -214, 52, 182);
  });

  // Colossal trapezoidal megalithic capstone lintel & stepped upper altar crowning the sky
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-88, -242);
  ctx.lineTo(-74, -284);
  ctx.lineTo(74, -284);
  ctx.lineTo(88, -242);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-46, -314, 92, 32);
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(12, -284);
  ctx.lineTo(74, -284);
  ctx.lineTo(88, -242);
  ctx.lineTo(14, -242);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(8, -314, 38, 32);

  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-78, -32);
  ctx.lineTo(-64, -242);
  ctx.moveTo(-88, -242);
  ctx.lineTo(-74, -284);
  ctx.lineTo(24, -284);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 18. HIGHLAND KEEP — Colossal Stone Citadel & Twin Watchtowers
// ---------------------------------------------------------------------------
function drawCastleMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  const drawSpireTower = (x: number, w: number, wallH: number, roofH: number, flagDir: -1 | 1) => {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(x - w / 2, -wallH, w, wallH + baseY);
    // Shaded eastern turret curve
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(x + w * 0.14, -wallH, w * 0.36, wallH + baseY);
    // Corbelled parapet battlement band
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(x - w * 0.62, -wallH - 12, w * 1.24, 14);
    // Tall pointed slate turret cone
    ctx.beginPath();
    ctx.moveTo(x - w * 0.66, -wallH - 12);
    ctx.lineTo(x, -wallH - 12 - roofH);
    ctx.lineTo(x + w * 0.66, -wallH - 12);
    ctx.closePath();
    ctx.fill();
    // Fluttering swallowtail sky pennant
    const py = -wallH - 12 - roofH;
    ctx.fillRect(x - 1.5, py - 24, 3, 26);
    ctx.beginPath();
    ctx.moveTo(x, py - 24);
    ctx.lineTo(x + flagDir * 30, py - 18);
    ctx.lineTo(x + flagDir * 22, py - 12);
    ctx.lineTo(x + flagDir * 30, py - 6);
    ctx.lineTo(x, py - 4);
    ctx.closePath();
    ctx.fill();
  };

  // Curtain fortress wall linking outer ramparts
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-176, -138, 352, 138 + baseY);
  // Crenellations along upper rampart
  for (let cx = -168; cx <= 168; cx += 22) {
    ctx.fillRect(cx - 6, -152, 12, 16);
  }

  // Twin flanking watchtowers
  drawSpireTower(-154, 52, 186, 78, -1);
  drawSpireTower(154, 52, 186, 78, 1);

  // Towering central grand citadel keep
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-66, -214, 132, 214 + baseY);
  drawSpireTower(-46, 36, 224, 62, -1);
  drawSpireTower(46, 36, 224, 62, 1);
  drawSpireTower(0, 62, 232, 92, 1);

  // Narrow gothic arched lancet windows carved cleanly into keep facade
  withCutout(ctx, () => {
    for (const wx of [-102, -32, 0, 32, 102]) {
      ctx.beginPath();
      ctx.moveTo(wx - 6, -98);
      ctx.lineTo(wx - 6, -124);
      ctx.quadraticCurveTo(wx, -136, wx + 6, -124);
      ctx.lineTo(wx + 6, -98);
      ctx.closePath();
      ctx.fill();
    }
  });
}

// ---------------------------------------------------------------------------
// 19. PERSIAN OASIS — Grand Pishtaq Iwan, Dome & Windcatchers
// ---------------------------------------------------------------------------
function drawPersianMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Flanking tall slatted windcatcher towers (badgirs)
  const drawBadgir = (x: number, h: number) => {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(x - 24, -h, 48, h + baseY);
    // Decorative cap cornice
    ctx.fillRect(x - 30, -h - 8, 60, 10);
    // Classic vertical wind-shaft louver vents
    withCutout(ctx, () => {
      for (let lx = -14; lx <= 14; lx += 9.5) {
        ctx.fillRect(x + lx - 2.2, -h + 12, 4.4, 58);
      }
    });
  };
  drawBadgir(-164, 212);
  drawBadgir(164, 212);

  // Sweeping symmetrical arched courtyard wing walls
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-146, -126, 292, 126 + baseY);

  // Soaring central bulbous Persian mosque dome behind the grand gateway
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-52, -192, 104, 70);
  ctx.beginPath();
  ctx.moveTo(-48, -190);
  ctx.bezierCurveTo(-72, -226, -54, -278, 0, -296);
  ctx.bezierCurveTo(54, -278, 72, -226, 48, -190);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-2, -322, 4, 28);

  // Highlight rim along left sweep of the turquoise-style dome
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-46, -192);
  ctx.bezierCurveTo(-68, -226, -50, -276, 0, -294);
  ctx.stroke();

  // Monumental rectangular Pishtaq gateway framing a soaring pointed iwan arch
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-68, -196, 136, 196 + baseY);
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-44, baseY);
    ctx.lineTo(-44, -122);
    ctx.quadraticCurveTo(-30, -168, 0, -180);
    ctx.quadraticCurveTo(30, -168, 44, -122);
    ctx.lineTo(44, baseY);
    ctx.closePath();
    ctx.fill();

    // Flanking double-story arcade niches
    for (const ax of [-106, 106]) {
      ctx.beginPath();
      ctx.moveTo(ax - 16, -68);
      ctx.lineTo(ax - 16, -104);
      ctx.quadraticCurveTo(ax, -118, ax + 16, -104);
      ctx.lineTo(ax + 16, -68);
      ctx.closePath();
      ctx.fill();
    }
  });
}

// ---------------------------------------------------------------------------
// 20. GREAT WALL — Colossal Mountain Watchtower & Serpent Ridge Wall
// ---------------------------------------------------------------------------
function drawGreatWallMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Sweeping serpentine fortified wall curtains plunging diagonally along both ridges
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-252, -16);
  ctx.quadraticCurveTo(-144, -126, -42, -138);
  ctx.lineTo(-42, baseY);
  ctx.lineTo(-252, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(42, -138);
  ctx.quadraticCurveTo(138, -96, 252, -166);
  ctx.lineTo(252, baseY);
  ctx.lineTo(42, baseY);
  ctx.closePath();
  ctx.fill();

  // Rhythmic crenellations marching along both curved wall parapets
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const lx = -236 + t * 184;
    const ly = -28 - Math.sin(t * Math.PI * 0.52) * 116;
    ctx.fillRect(lx - 6, ly - 12, 12, 14);

    const rx = 56 + t * 184;
    const ry = -138 + Math.sin(t * Math.PI * 0.45) * 42 - t * 66;
    ctx.fillRect(rx - 6, ry - 12, 12, 14);
  }

  // Towering multi-story central imperial watchtower commanding the pass
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-84, baseY);
  ctx.lineTo(-68, -196);
  ctx.lineTo(68, -196);
  ctx.lineTo(84, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(18, -196);
  ctx.lineTo(68, -196);
  ctx.lineTo(84, baseY);
  ctx.lineTo(24, baseY);
  ctx.closePath();
  ctx.fill();

  // Parapet crenellations crowning lower bastion deck
  ctx.fillStyle = p.mainFill;
  for (let cx = -64; cx <= 64; cx += 21) {
    ctx.fillRect(cx - 6, -210, 12, 16);
  }

  // Arched arrow-slit & sentry passage cutouts
  withCutout(ctx, () => {
    for (const wx of [-38, 0, 38]) {
      ctx.beginPath();
      ctx.moveTo(wx - 9, -124);
      ctx.lineTo(wx - 9, -158);
      ctx.quadraticCurveTo(wx, -172, wx + 9, -158);
      ctx.lineTo(wx + 9, -124);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Sweeping twin upturned watchtower timber roofs crowning the skyline
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-46, -248, 92, 42);
  for (const roof of [
    { y: -242, hw: 88, h: 24, lift: 10 },
    { y: -272, hw: 64, h: 24, lift: 8 },
  ]) {
    ctx.beginPath();
    ctx.moveTo(-roof.hw, roof.y - roof.lift);
    ctx.quadraticCurveTo(-roof.hw * 0.45, roof.y + 4, -roof.hw * 0.34, roof.y - roof.h);
    ctx.lineTo(roof.hw * 0.34, roof.y - roof.h);
    ctx.quadraticCurveTo(roof.hw * 0.45, roof.y + 4, roof.hw, roof.y - roof.lift);
    ctx.quadraticCurveTo(roof.hw * 0.56, roof.y + 8, 0, roof.y + 4);
    ctx.quadraticCurveTo(-roof.hw * 0.56, roof.y + 8, -roof.hw, roof.y - roof.lift);
    ctx.closePath();
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// 21. OPEN SEAS — Pharos of Alexandria Tiered Stone Lighthouse & Sea-Arch Bastion
// ---------------------------------------------------------------------------
function drawOceanShipsMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Broad rusticated harbor seawall arcade anchoring the Pharos complex cleanly into the sea
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-218, -76, 436, 76 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(24, -76, 194, 76 + baseY);

  // Crenellated seawall parapet merlons & cornice rim
  ctx.fillStyle = p.mainFill;
  for (let mx = -212; mx <= 198; mx += 26) {
    ctx.fillRect(mx, -90, 14, 16);
  }
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-218, -76, 436, 3.5);

  // Vaulted harbor sea-gate arches carved cleanly through the seawall base
  withCutout(ctx, () => {
    for (const ax of [-154, -92, -32, 86]) {
      ctx.beginPath();
      ctx.moveTo(ax - 15, baseY);
      ctx.lineTo(ax - 15, -24);
      ctx.arc(ax, -24, 15, Math.PI, Math.PI * 2);
      ctx.lineTo(ax + 15, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Pharos Tier 1 — Massive battered square stone masonry shaft centered left
  const px = -34;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(px - 66, -74);
  ctx.lineTo(px - 54, -196);
  ctx.lineTo(px + 54, -196);
  ctx.lineTo(px + 66, -74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(px + 8, -196);
  ctx.lineTo(px + 54, -196);
  ctx.lineTo(px + 66, -74);
  ctx.lineTo(px + 10, -74);
  ctx.closePath();
  ctx.fill();

  // Tier 1 corbelled stone parapet gallery
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(px - 62, -208, 124, 14);
  for (let mx = px - 58; mx <= px + 48; mx += 22) {
    ctx.fillRect(mx, -220, 12, 14);
  }

  // Pharos Tier 2 — Tapered octagonal stone drum rising above parapet
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(px - 44, -206);
  ctx.lineTo(px - 34, -276);
  ctx.lineTo(px + 34, -276);
  ctx.lineTo(px + 44, -206);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(px + 6, -276);
  ctx.lineTo(px + 34, -276);
  ctx.lineTo(px + 44, -206);
  ctx.lineTo(px + 8, -206);
  ctx.closePath();
  ctx.fill();

  // Pharos Tier 3 — Open colonnade beacon lantern pavilion & conical stone cupola
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(px - 38, -284, 76, 10);
  ctx.fillRect(px - 26, -314, 52, 32);
  withCutout(ctx, () => {
    for (const bx of [px - 12, px + 12]) {
      ctx.fillRect(bx - 6, -308, 12, 20);
    }
    ctx.fillRect(px - 8, -164, 16, 44);
    ctx.fillRect(px - 6, -256, 12, 28);
  });
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(px - 30, -314);
  ctx.lineTo(px, -352);
  ctx.lineTo(px + 30, -314);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(px - 3, -366, 6, 16);

  // Sunlit western stone ridge along the Pharos tower
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(px - 66, -74);
  ctx.lineTo(px - 54, -196);
  ctx.moveTo(px - 44, -206);
  ctx.lineTo(px - 34, -276);
  ctx.moveTo(px - 30, -314);
  ctx.lineTo(px, -352);
  ctx.stroke();

  // Balancing flanking harbor beacon watchtower turret on the right sea-bastion
  const lx = 166;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(lx - 30, -74);
  ctx.lineTo(lx - 19, -208);
  ctx.lineTo(lx + 19, -208);
  ctx.lineTo(lx + 30, -74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(lx + 2, -208);
  ctx.lineTo(lx + 19, -208);
  ctx.lineTo(lx + 30, -74);
  ctx.lineTo(lx + 4, -74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(lx - 24, -216, 48, 9);
  ctx.fillRect(lx - 15, -242, 30, 28);
  ctx.beginPath();
  ctx.moveTo(lx - 20, -242);
  ctx.lineTo(lx, -276);
  ctx.lineTo(lx + 20, -242);
  ctx.closePath();
  ctx.fill();
  withCutout(ctx, () => {
    ctx.fillRect(lx - 8, -236, 16, 16);
    ctx.beginPath();
    ctx.moveTo(lx - 11, baseY);
    ctx.lineTo(lx - 11, -10);
    ctx.arc(lx, -10, 11, Math.PI, Math.PI * 2);
    ctx.lineTo(lx + 11, baseY);
    ctx.closePath();
    ctx.fill();
  });
}

// ---------------------------------------------------------------------------
// 22. GOLDEN FARMLANDS — Colossal Harvest Silo & Gambrel Sky-Barn
// ---------------------------------------------------------------------------
function drawFarmlandMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Towering domed cylindrical harvest grain silo rising half-sky high
  const sx = -102;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(sx - 44, -228, 88, 228 + baseY);
  ctx.beginPath();
  ctx.arc(sx, -228, 44, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Subtle vertical shade band & silo hoop rings
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(sx + 8, -228, 36, 228 + baseY);
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 1.8;
  for (let ry = -46; ry >= -214; ry -= 34) {
    ctx.beginPath();
    ctx.moveTo(sx - 44, ry);
    ctx.lineTo(sx + 44, ry);
    ctx.stroke();
  }
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(sx - 2, -296, 4, 28);

  // Monumental gambrel-roofed timber harvest barn flanking right
  const bx = 54;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(bx - 134, baseY);
  ctx.lineTo(bx - 134, -92);
  ctx.lineTo(bx - 148, -90);
  ctx.lineTo(bx - 92, -168);
  ctx.lineTo(bx, -214);
  ctx.lineTo(bx + 92, -168);
  ctx.lineTo(bx + 148, -90);
  ctx.lineTo(bx + 134, -92);
  ctx.lineTo(bx + 134, baseY);
  ctx.closePath();
  ctx.fill();

  // Soaring barn cupola lantern perched on the ridge
  ctx.fillRect(bx - 22, -238, 44, 30);
  ctx.beginPath();
  ctx.moveTo(bx - 30, -238);
  ctx.lineTo(bx, -268);
  ctx.lineTo(bx + 30, -238);
  ctx.closePath();
  ctx.fill();

  // Tall hayloft window & wide barn doorway carved cleanly to the sky
  withCutout(ctx, () => {
    ctx.fillRect(bx - 22, -164, 44, 38);
    ctx.fillRect(bx - 48, -82, 96, 82 + baseY * 0.25);
  });

  // Flanking dressed-stone granary gate piers crowned with pyramidal stone caps
  for (const sign of [-1, 1] as const) {
    const px = sign * 198;
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(px - 22, baseY);
    ctx.lineTo(px - 18, -214);
    ctx.lineTo(px + 18, -214);
    ctx.lineTo(px + 22, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(px + 2, -214);
    ctx.lineTo(px + 18, -214);
    ctx.lineTo(px + 22, baseY);
    ctx.lineTo(px + 4, baseY);
    ctx.closePath();
    ctx.fill();

    // Stone pier cornice collar, lantern belfry & pyramidal cap
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(px - 24, -220, 48, 8);
    ctx.fillRect(px - 14, -244, 28, 24);
    withCutout(ctx, () => {
      ctx.beginPath();
      ctx.arc(px, -234, 6, Math.PI, 0);
      ctx.lineTo(px + 6, -222);
      ctx.lineTo(px - 6, -222);
      ctx.closePath();
      ctx.fill();
    });
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(px - 19, -244);
    ctx.lineTo(px, -276);
    ctx.lineTo(px + 19, -244);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.rimFill;
    ctx.fillRect(px - 24, -220, 48, 3);
  }
}

// ---------------------------------------------------------------------------
// 23. HIMALAYAN MONASTERIES — Buttressed Dzong Sky-Fortress & Prayer Flags
// ---------------------------------------------------------------------------
function drawHimalayanMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Towering tapered masonry retaining walls & sky-bridge aqueduct base (zero natural cliff)
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-222, baseY);
  ctx.lineTo(-206, -148);
  ctx.lineTo(206, -148);
  ctx.lineTo(222, baseY);
  ctx.closePath();
  ctx.fill();

  // Right-side receding masonry shadow bastion
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(46, -148);
  ctx.lineTo(206, -148);
  ctx.lineTo(222, baseY);
  ctx.lineTo(54, baseY);
  ctx.closePath();
  ctx.fill();

  // Monumental arched retaining buttress openings punched clean through to sky mist
  withCutout(ctx, () => {
    for (const ax of [-152, -88, 0, 88, 152]) {
      const hw = ax === 0 ? 22 : 18;
      const archTop = ax === 0 ? -104 : -92;
      ctx.beginPath();
      ctx.moveTo(ax - hw, baseY);
      ctx.lineTo(ax - hw, -46);
      ctx.quadraticCurveTo(ax, archTop, ax + hw, -46);
      ctx.lineTo(ax + hw, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Elevated deck coping rim separating substructure from monastery fortress
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-208, -150, 416, 4);

  // Towering slanted Himalayan fortress monastery walls stacked steeply upward
  const blocks = [
    { x: -138, w: 276, y: -148, h: 52 },
    { x: -108, w: 216, y: -196, h: 48 },
    { x: -64, w: 128, y: -242, h: 44 },
  ];
  for (const b of blocks) {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(b.x - 6, b.y + 4);
    ctx.lineTo(b.x + 6, b.y - b.h);
    ctx.lineTo(b.x + b.w - 6, b.y - b.h);
    ctx.lineTo(b.x + b.w + 6, b.y + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(b.x + b.w * 0.56, b.y - b.h);
    ctx.lineTo(b.x + b.w - 6, b.y - b.h);
    ctx.lineTo(b.x + b.w + 6, b.y + 4);
    ctx.lineTo(b.x + b.w * 0.58, b.y + 4);
    ctx.closePath();
    ctx.fill();

    // Rhythmic recessed Himalayan window openings
    withCutout(ctx, () => {
      const cols = Math.floor((b.w - 32) / 24);
      for (let i = 0; i < cols; i++) {
        const wx = b.x + 22 + i * 24;
        ctx.fillRect(wx, b.y - b.h * 0.62, 10, 12);
      }
    });

    // Subtle sunlit upper cornice rim
    ctx.fillStyle = p.rimFill;
    ctx.fillRect(b.x + 6, b.y - b.h, b.w - 12, 3);
  }

  // Sweeping gilded sanctuary roof & towering stupa finial crowning the summit
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-78, -282);
  ctx.quadraticCurveTo(-24, -298, 0, -308);
  ctx.quadraticCurveTo(24, -298, 78, -282);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -304);
  ctx.lineTo(0, -340);
  ctx.lineTo(16, -304);
  ctx.closePath();
  ctx.fill();

  // Flanking sacred stupas perched atop the elevated retaining deck
  for (const sx of [-166, 166]) {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(sx - 20, -162, 40, 14);
    ctx.beginPath();
    ctx.arc(sx, -160, 18, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(sx - 2, -202, 4, 28);
  }

  // Stepped Dzong stone gallery buttress shoulders linking outer stupas cleanly to the keep
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-158, -112, 54, 112 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(104, -112, 54, 112 + baseY);
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-158, -112, 54, 3);
}

// ---------------------------------------------------------------------------
// 24. BOSPHORUS DOMES — Cascading Imperial Mosque & Four Sky Minarets
// ---------------------------------------------------------------------------
function drawBosphorusMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Four soaring slender pencil minarets framing the misty skyline
  const drawMinaret = (x: number, h: number) => {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(x - 6.5, -h, 13, h + baseY);
    for (const frac of [0.46, 0.72]) {
      ctx.fillRect(x - 10, -h * frac - 3, 20, 6);
    }
    // Iconic sharply pointed Ottoman conical needle spire
    ctx.beginPath();
    ctx.moveTo(x - 7, -h);
    ctx.lineTo(x, -h - 62);
    ctx.lineTo(x + 7, -h);
    ctx.closePath();
    ctx.fill();
  };
  drawMinaret(-198, 232);
  drawMinaret(-142, 268);
  drawMinaret(142, 268);
  drawMinaret(198, 232);

  // Broad stepped sanctuary masonry piers
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-132, -112, 264, 112 + baseY);
  ctx.fillRect(-98, -162, 196, 56);

  // Cascading side semi-domes stepping up toward the grand central dome
  for (const sign of [-1, 1] as const) {
    ctx.beginPath();
    ctx.arc(sign * 66, -158, 56, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(sign * 96, -114, 38, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Colossal flattened central imperial dome
  ctx.beginPath();
  ctx.moveTo(-88, -160);
  ctx.bezierCurveTo(-92, -238, -46, -278, 0, -280);
  ctx.bezierCurveTo(46, -278, 92, -238, 88, -160);
  ctx.closePath();
  ctx.fill();

  // Soft sunlit rim curving across the great western dome lip
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-86, -164);
  ctx.bezierCurveTo(-90, -236, -44, -276, 0, -278);
  ctx.stroke();

  // Delicate crescent finial needle
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-1.8, -314, 3.6, 36);

  // Rhythmic arched clerestory windows encircling the dome drum & lower facade
  withCutout(ctx, () => {
    for (let wx = -64; wx <= 64; wx += 18) {
      ctx.fillRect(wx - 4, -182, 8, 16);
    }
    for (let wx = -96; wx <= 96; wx += 24) {
      ctx.beginPath();
      ctx.arc(wx, -66, 8, Math.PI, 0);
      ctx.lineTo(wx + 8, -34);
      ctx.lineTo(wx - 8, -34);
      ctx.closePath();
      ctx.fill();
    }
  });
}

// ---------------------------------------------------------------------------
// 25. VENETIAN LAGOON — Soaring Campanile & Clustered Basilica Domes
// ---------------------------------------------------------------------------
function drawVenetianMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Balancing arched Doge's quay arcade wing left of the Campanile
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-198, -84, 78, 84 + baseY);
  withCutout(ctx, () => {
    for (const ax of [-178, -148]) {
      ctx.beginPath();
      ctx.moveTo(ax - 9, -28);
      ctx.lineTo(ax - 9, -58);
      ctx.quadraticCurveTo(ax, -74, ax + 9, -58);
      ctx.lineTo(ax + 9, -28);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Iconic soaring square Campanile belltower commanding the left-center sky
  const tx = -112;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(tx - 26, -222, 52, 222 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(tx + 8, -222, 18, 222 + baseY);

  // Arched open belfry loggia gallery
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(tx - 30, -258, 60, 38);
  withCutout(ctx, () => {
    for (const lx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(tx + lx, -242, 4.5, Math.PI, 0);
      ctx.lineTo(tx + lx + 4.5, -226);
      ctx.lineTo(tx + lx - 4.5, -226);
      ctx.closePath();
      ctx.fill();
    }
  });
  // Steep pyramidal spire crowning the Campanile
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(tx - 32, -266, 64, 10);
  ctx.beginPath();
  ctx.moveTo(tx - 28, -266);
  ctx.lineTo(tx, -340);
  ctx.lineTo(tx + 28, -266);
  ctx.closePath();
  ctx.fill();

  // Grand Byzantine basilica arcade & five clustered scalloped domes on right
  const bx = 64;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(bx - 126, -112, 252, 112 + baseY);

  const domes = [
    { x: bx - 84, y: -112, r: 30, h: 42 },
    { x: bx + 84, y: -112, r: 30, h: 42 },
    { x: bx - 42, y: -112, r: 38, h: 56 },
    { x: bx + 42, y: -112, r: 38, h: 56 },
    { x: bx, y: -116, r: 46, h: 74 },
  ];
  for (const d of domes) {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(d.x - d.r * 0.9, d.y + 4);
    ctx.bezierCurveTo(d.x - d.r * 1.15, d.y - d.h * 0.45, d.x - d.r * 0.85, d.y - d.h * 0.86, d.x, d.y - d.h);
    ctx.bezierCurveTo(d.x + d.r * 0.85, d.y - d.h * 0.86, d.x + d.r * 1.15, d.y - d.h * 0.45, d.x + d.r * 0.9, d.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(d.x - 1.5, d.y - d.h - 22, 3, 24);
  }

  // Graceful Venetian lagoon palace arches carved cleanly to the sky
  withCutout(ctx, () => {
    for (let ax = -102; ax <= 102; ax += 34) {
      ctx.beginPath();
      ctx.moveTo(bx + ax - 11, -34);
      ctx.lineTo(bx + ax - 11, -74);
      ctx.quadraticCurveTo(bx + ax, -94, bx + ax + 11, -74);
      ctx.lineTo(bx + ax + 11, -34);
      ctx.closePath();
      ctx.fill();
    }
  });
}

// ---------------------------------------------------------------------------
// 26. MOROCCAN KASBAH — Colossal Citadel Ksar & Tapered Minaret
// ---------------------------------------------------------------------------
function drawMoroccanMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  const drawTower = (x: number, w: number, h: number) => {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.56, baseY);
    ctx.lineTo(x - w * 0.42, -h);
    ctx.lineTo(x + w * 0.42, -h);
    ctx.lineTo(x + w * 0.56, baseY);
    ctx.closePath();
    ctx.fill();

    // Right sunlit shadow facet
    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.12, -h);
    ctx.lineTo(x + w * 0.42, -h);
    ctx.lineTo(x + w * 0.56, baseY);
    ctx.lineTo(x + w * 0.16, baseY);
    ctx.closePath();
    ctx.fill();

    // Stepped Moroccan clay merlon battlements crowning each tower
    ctx.fillStyle = p.mainFill;
    const count = 4;
    for (let i = 0; i < count; i++) {
      const mx = x - w * 0.36 + (i * (w * 0.72)) / (count - 1);
      ctx.beginPath();
      ctx.moveTo(mx - 6, -h + 2);
      ctx.lineTo(mx - 6, -h - 8);
      ctx.lineTo(mx, -h - 14);
      ctx.lineTo(mx + 6, -h - 8);
      ctx.lineTo(mx + 6, -h + 2);
      ctx.closePath();
      ctx.fill();
    }
  };

  // Stacked desert citadel walls & stepped mud-brick terraces
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-196, -124, 392, 124 + baseY);
  ctx.fillRect(-118, -172, 236, 52);

  // Cluster of bold geometric Kasbah corner towers
  drawTower(-168, 62, 206);
  drawTower(-84, 54, 248);
  drawTower(92, 58, 224);
  drawTower(172, 60, 198);

  // Soaring square Maghrebi minaret with crowning triple-orb finial
  const mx = 0;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(mx - 28, -286, 56, 286 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(mx + 6, -286, 22, 286 + baseY);
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(mx - 16, -314, 32, 30);
  ctx.beginPath();
  ctx.arc(mx, -326, 8, 0, Math.PI * 2);
  ctx.arc(mx, -338, 5, 0, Math.PI * 2);
  ctx.fill();

  // Iconic keyhole horseshoe archway portal & recessed geometric window slits
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-26, baseY);
    ctx.lineTo(-26, -66);
    ctx.arc(0, -76, 30, Math.PI * 0.78, Math.PI * 2.22);
    ctx.lineTo(26, baseY);
    ctx.closePath();
    ctx.fill();

    for (const wx of [-168, -84, 0, 92, 172]) {
      ctx.fillRect(wx - 4, -158, 8, 18);
    }
  });
}

// ---------------------------------------------------------------------------
// 27. POLYNESIAN ATOLL VILLAGE — Stacked-Basalt Nan Madol Lagoon Citadel & Temple
// ---------------------------------------------------------------------------
function drawPolynesianMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Monumental coral-and-basalt seawall breakwater terrace anchored in the lagoon
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-216, -64, 432, 64 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(18, -64, 198, 64 + baseY);
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-216, -64, 432, 3.5);

  // Clean sea-canal archways carved through the lagoon breakwater
  withCutout(ctx, () => {
    for (const ax of [-138, 0, 138]) {
      ctx.beginPath();
      ctx.moveTo(ax - 16, baseY);
      ctx.lineTo(ax - 16, -14);
      ctx.arc(ax, -14, 16, Math.PI, Math.PI * 2);
      ctx.lineTo(ax + 16, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Helper for authentic stacked prismatic basalt-log masonry towers (Nan Madol style)
  const drawBasaltTower = (cx: number, w: number, h: number) => {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.56, -62);
    ctx.lineTo(cx - w * 0.44, -62 - h);
    ctx.lineTo(cx + w * 0.44, -62 - h);
    ctx.lineTo(cx + w * 0.56, -62);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(cx + 2, -62 - h);
    ctx.lineTo(cx + w * 0.44, -62 - h);
    ctx.lineTo(cx + w * 0.56, -62);
    ctx.lineTo(cx + 4, -62);
    ctx.closePath();
    ctx.fill();

    // Projecting interlocking basalt-log cornice courses
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(cx - w * 0.52, -62 - h - 12, w * 1.04, 14);
    ctx.fillStyle = p.rimFill;
    for (let cy = -62 - 34; cy > -62 - h; cy -= 32) {
      ctx.fillRect(cx - w * 0.44, cy, w * 0.62, 2);
    }

    withCutout(ctx, () => {
      ctx.fillRect(cx - 6, -62 - h * 0.72, 12, h * 0.42);
    });
  };

  // Flanking outer lagoon basalt watch-bastions
  drawBasaltTower(-168, 62, 138);
  drawBasaltTower(168, 62, 138);

  // Towering central 5-tier stepped basalt lagoon temple platform
  const tiers = [
    { hw: 118, y0: -64, y1: -112 },
    { hw: 94, y0: -112, y1: -158 },
    { hw: 70, y0: -158, y1: -204 },
    { hw: 48, y0: -204, y1: -248 },
  ];
  for (const t of tiers) {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(-t.hw, t.y1, t.hw * 2, t.y0 - t.y1 + 2);
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(10, t.y1, t.hw - 10, t.y0 - t.y1 + 2);
    ctx.fillStyle = p.rimFill;
    ctx.fillRect(-t.hw, t.y1, t.hw * 1.35, 2.8);
  }

  // Grand central recessed basalt ceremonial stairway
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(-34, -64);
  ctx.lineTo(-18, -248);
  ctx.lineTo(18, -248);
  ctx.lineTo(34, -64);
  ctx.closePath();
  ctx.fill();

  // Crowning megalithic basalt sanctuary portal atop the stepped lagoon temple
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-44, -304, 88, 58);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(6, -304, 38, 58);
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-52, -318, 104, 16);
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-52, -318, 104, 3);
  withCutout(ctx, () => {
    ctx.fillRect(-14, -292, 28, 44);
  });
}

// ---------------------------------------------------------------------------
// 28. MEKONG STILT VILLAGE — Towering Spirit Pavilion & Sweeping Lift-Nets
// ---------------------------------------------------------------------------
function drawMekongMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Carved stone-and-timber Mekong river watchtower & arched harbor water-gate on left
  const gx = -124;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(gx - 78, baseY);
  ctx.lineTo(gx - 68, -118);
  ctx.lineTo(gx + 68, -118);
  ctx.lineTo(gx + 78, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(gx + 10, -118);
  ctx.lineTo(gx + 68, -118);
  ctx.lineTo(gx + 78, baseY);
  ctx.lineTo(gx + 12, baseY);
  ctx.closePath();
  ctx.fill();

  // Grand arched harbor water-gate carved cleanly through the stone base
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(gx - 28, baseY);
    ctx.lineTo(gx - 28, -44);
    ctx.quadraticCurveTo(gx, -84, gx + 28, -44);
    ctx.lineTo(gx + 28, baseY);
    ctx.closePath();
    ctx.fill();
  });

  // Tapered stone river watchtower & double pagoda roof rising above the water-gate
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(gx - 38, -118);
  ctx.lineTo(gx - 28, -228);
  ctx.lineTo(gx + 28, -228);
  ctx.lineTo(gx + 38, -118);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(gx + 4, -228);
  ctx.lineTo(gx + 28, -228);
  ctx.lineTo(gx + 38, -118);
  ctx.lineTo(gx + 6, -118);
  ctx.closePath();
  ctx.fill();

  for (const [ry, rhw, rh] of [
    [-178, 52, 26],
    [-228, 42, 34],
  ]) {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(gx - rhw, ry - 10);
    ctx.quadraticCurveTo(gx - rhw * 0.4, ry + 4, gx, ry - rh);
    ctx.quadraticCurveTo(gx + rhw * 0.4, ry + 4, gx + rhw, ry - 10);
    ctx.quadraticCurveTo(gx + rhw * 0.5, ry + 6, gx, ry + 3);
    ctx.quadraticCurveTo(gx - rhw * 0.5, ry + 6, gx - rhw, ry - 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(gx - 3, -296, 6, 38);
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(gx - 70, -120, 140, 3.5);

  // Majestic high-stilt multi-gabled river house dominating center-right
  const hx = 68;
  ctx.fillStyle = p.mainFill;
  for (let sx = -102; sx <= 102; sx += 34) {
    ctx.fillRect(hx + sx - 4, -84, 8, 84 + baseY);
  }
  ctx.fillRect(hx - 118, -148, 236, 68);

  // Stacked sweeping curved river-house gable roofs
  const roofs = [
    { y: -146, hw: 146, h: 48, lift: 18 },
    { y: -196, hw: 108, h: 46, lift: 16 },
    { y: -242, hw: 68, h: 44, lift: 14 },
  ];
  for (const r of roofs) {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(hx - r.hw, r.y - r.lift);
    ctx.quadraticCurveTo(hx - r.hw * 0.42, r.y + 8, hx, r.y - r.h);
    ctx.quadraticCurveTo(hx + r.hw * 0.42, r.y + 8, hx + r.hw, r.y - r.lift);
    ctx.quadraticCurveTo(hx + r.hw * 0.56, r.y + 10, hx, r.y + 6);
    ctx.quadraticCurveTo(hx - r.hw * 0.56, r.y + 10, hx - r.hw, r.y - r.lift);
    ctx.closePath();
    ctx.fill();
  }

  // Open balcony gallery sky cutouts
  withCutout(ctx, () => {
    for (const ox of [-68, -24, 24, 68]) {
      ctx.fillRect(hx + ox - 12, -132, 24, 34);
    }
  });
}

// ---------------------------------------------------------------------------
// 29. SWISS ALPS — Alpine Clock-Tower Citadel, Cable Station & Stone Viaduct
// ---------------------------------------------------------------------------
function drawSwissAlpsMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Grand terraced masonry keep & iron cable-car summit station (zero mountain peak)
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-198, -118, 196, 118 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(-92, -118, 90, 118 + baseY);

  // Steep-pitched Alpine gable chalet wing on the left terrace
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-212, -118);
  ctx.lineTo(-144, -184);
  ctx.lineTo(-76, -118);
  ctx.closePath();
  ctx.fill();

  // Soaring central Gothic clock-tower spire rising half-sky high
  const tx = -42;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(tx - 40, -236, 80, 236 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(tx + 8, -236, 32, 236 + baseY);

  // Flanking corner turret pinnacles
  for (const sx of [-42, 42]) {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(tx + sx - 10, -252, 20, 32);
    ctx.beginPath();
    ctx.moveTo(tx + sx - 13, -252);
    ctx.lineTo(tx + sx, -288);
    ctx.lineTo(tx + sx + 13, -252);
    ctx.closePath();
    ctx.fill();
  }

  // Towering central faceted clock-tower needle spire
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(tx - 44, -236);
  ctx.lineTo(tx, -342);
  ctx.lineTo(tx + 44, -236);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(tx, -342);
  ctx.lineTo(tx + 44, -236);
  ctx.lineTo(tx + 6, -236);
  ctx.closePath();
  ctx.fill();

  // Iconic open circular clock dial with radial hands carved cleanly through
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.arc(tx, -196, 22, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(tx, -196);
  ctx.lineTo(tx, -212);
  ctx.moveTo(tx, -196);
  ctx.lineTo(tx + 12, -190);
  ctx.stroke();

  // Sunlit edge highlight along spire left face
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(tx - 42, -236);
  ctx.lineTo(tx, -340);
  ctx.stroke();

  // Solid Alpine stone viaduct gatehouse watchtower on the right abutment
  const rx = 186;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(rx - 26, -182, 52, 120);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(rx + 4, -182, 22, 120);
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(rx - 30, -190, 60, 10);
  ctx.beginPath();
  ctx.moveTo(rx - 28, -190);
  ctx.lineTo(rx, -244);
  ctx.lineTo(rx + 28, -190);
  ctx.closePath();
  ctx.fill();
  withCutout(ctx, () => {
    ctx.fillRect(rx - 6, -158, 12, 28);
  });

  // Soaring curved Alpine stone railway viaduct arching grandly across lower right
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-98, -62);
  ctx.quadraticCurveTo(64, -92, 232, -74);
  ctx.lineTo(232, baseY);
  ctx.lineTo(-98, baseY);
  ctx.closePath();
  ctx.fill();

  // Tall graceful Landwasser-style viaduct arches truly cut open to real sky mist
  withCutout(ctx, () => {
    for (let ax = -68; ax <= 196; ax += 44) {
      ctx.beginPath();
      ctx.moveTo(ax - 15, baseY);
      ctx.lineTo(ax - 15, -34);
      ctx.quadraticCurveTo(ax, -66, ax + 15, -34);
      ctx.lineTo(ax + 15, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });
}

// ---------------------------------------------------------------------------
// 30. SAHARA CARAVAN — Colossal Mudbrick Gate, Watchtowers & Guardian Statues
// ---------------------------------------------------------------------------
function drawSaharaCaravanMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Flanking crenellated mudbrick curtain walls anchoring cleanly behind mountains (zero dunes)
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-236, -86, 472, 86 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(72, -86, 164, 86 + baseY);

  // Stepped triangular mudbrick merlons along the curtain parapet
  ctx.fillStyle = p.mainFill;
  for (let mx = -224; mx <= 214; mx += 22) {
    if (Math.abs(mx) < 126) continue;
    ctx.beginPath();
    ctx.moveTo(mx - 8, -86);
    ctx.lineTo(mx, -104);
    ctx.lineTo(mx + 8, -86);
    ctx.closePath();
    ctx.fill();
  }

  // Twin battered desert watchtowers framing the grand central horseshoe gate
  for (const sign of [-1, 1] as const) {
    const tx = sign * 118;
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(tx - 44, baseY);
    ctx.lineTo(tx - 32, -264);
    ctx.lineTo(tx + 32, -264);
    ctx.lineTo(tx + 44, baseY);
    ctx.closePath();
    ctx.fill();

    // Right-side receding shadow facet
    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(tx + 6, -264);
    ctx.lineTo(tx + 32, -264);
    ctx.lineTo(tx + 44, baseY);
    ctx.lineTo(tx + 10, baseY);
    ctx.closePath();
    ctx.fill();

    // Crenellated corner horn finials atop each tower
    ctx.fillStyle = p.mainFill;
    for (const fx of [-28, 0, 28]) {
      ctx.beginPath();
      ctx.moveTo(tx + fx - 8, -264);
      ctx.lineTo(tx + fx, -292);
      ctx.lineTo(tx + fx + 8, -264);
      ctx.closePath();
      ctx.fill();
    }

    // Slit watchtower embrasures punched cleanly through
    withCutout(ctx, () => {
      for (const wy of [-220, -168]) {
        ctx.fillRect(tx - 4, wy, 8, 22);
      }
    });

    ctx.fillStyle = p.rimFill;
    ctx.fillRect(tx - 34, -264, 68, 4);
  }

  // Grand central mudbrick fortress gate block spanning between the twin towers
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-92, -242, 184, 242 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(26, -242, 66, 242 + baseY);

  // Decorative scalloped crown parapet & central beacon domelet
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-36, -242);
  ctx.quadraticCurveTo(0, -304, 36, -242);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-2, -318, 4, 28);
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-94, -242, 188, 4);

  // Iconic grand horseshoe arch portal truly cut open to real sky mist
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-48, baseY);
    ctx.lineTo(-48, -118);
    ctx.quadraticCurveTo(-68, -172, 0, -196);
    ctx.quadraticCurveTo(68, -172, 48, -118);
    ctx.lineTo(48, baseY);
    ctx.closePath();
    ctx.fill();
  });

  // Flanking carved sandstone guardian obelisk-pylons anchoring the outer walls
  for (const sx of [-196, 196]) {
    ctx.fillStyle = sx > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(sx - 24, -108, 48, 26);
    ctx.beginPath();
    ctx.moveTo(sx - 18, -108);
    ctx.lineTo(sx - 12, -186);
    ctx.lineTo(sx, -212);
    ctx.lineTo(sx + 12, -186);
    ctx.lineTo(sx + 18, -108);
    ctx.closePath();
    ctx.fill();

    // Recessed shrine niche carved cleanly through each pylon
    withCutout(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(sx - 6, -118);
      ctx.lineTo(sx - 6, -154);
      ctx.arc(sx, -154, 6, Math.PI, 0);
      ctx.lineTo(sx + 6, -118);
      ctx.closePath();
      ctx.fill();
    });

    ctx.fillStyle = p.rimFill;
    ctx.fillRect(sx - 24, -108, 48, 3);
  }
}

// ---------------------------------------------------------------------------
// 31. SCOTTISH HIGHLANDS — Megalithic Standing Stones & Glen Viaduct
// ---------------------------------------------------------------------------
function drawScottishHighlandsMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Sweeping multi-arch Highland stone viaduct curving quietly across lower ridge
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-244, -92);
  ctx.quadraticCurveTo(0, -118, 244, -84);
  ctx.lineTo(244, baseY);
  ctx.lineTo(-244, baseY);
  ctx.closePath();
  ctx.fill();

  withCutout(ctx, () => {
    for (let ax = -204; ax <= 204; ax += 48) {
      ctx.beginPath();
      ctx.moveTo(ax - 16, baseY);
      ctx.lineTo(ax - 16, -54);
      ctx.quadraticCurveTo(ax, -86, ax + 16, -54);
      ctx.lineTo(ax + 16, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Towering ancient Callanish-style megalithic standing-stone circle (trimmed cleanly inside horizon envelope)
  const stones = [
    { x: -136, w: 34, h: 178, lean: -0.07 },
    { x: -72, w: 38, h: 224, lean: 0.04 },
    { x: -8, w: 46, h: 264, lean: -0.02 },
    { x: 64, w: 36, h: 212, lean: 0.06 },
    { x: 138, w: 32, h: 168, lean: -0.05 },
  ];
  for (const s of stones) {
    ctx.save();
    ctx.translate(s.x, -86);
    ctx.rotate(s.lean);
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(-s.w * 0.56, 20);
    ctx.lineTo(-s.w * 0.44, -s.h * 0.72);
    ctx.lineTo(-s.w * 0.14, -s.h);
    ctx.lineTo(s.w * 0.24, -s.h * 0.92);
    ctx.lineTo(s.w * 0.48, -s.h * 0.58);
    ctx.lineTo(s.w * 0.56, 20);
    ctx.closePath();
    ctx.fill();

    // Vertical chiseled slate shadow facet
    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(s.w * 0.08, -s.h * 0.95);
    ctx.lineTo(s.w * 0.24, -s.h * 0.92);
    ctx.lineTo(s.w * 0.48, -s.h * 0.58);
    ctx.lineTo(s.w * 0.56, 20);
    ctx.lineTo(s.w * 0.12, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Massive horizontal stone trilithon lintels spanning the central & right monolith pairs
  for (const [lx, ly, lw, lh] of [
    [-98, -264, 118, 28],
    [42, -238, 112, 24],
  ]) {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(lx, ly, lw, lh);
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(lx + lw * 0.52, ly + 8, lw * 0.48, lh - 8);
    ctx.fillStyle = p.rimFill;
    ctx.fillRect(lx, ly, lw, 3.5);
  }
}

// ---------------------------------------------------------------------------
// 32. OPEN OCEAN — Colossal Trident Sea-Gate & Beacon Lighthouse Spire
// ---------------------------------------------------------------------------
function drawOceanWhaleMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Low fortified seawall mole connecting the mythic gate and beacon tower
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-224, -46, 448, 46 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(42, -46, 182, 46 + baseY);
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-224, -46, 448, 3.5);

  // Colossal mythic bronze Trident Sea-Gate arching left-center
  const gx = -56;
  ctx.fillStyle = p.mainFill;
  // Massive battered gateway piers
  ctx.beginPath();
  ctx.moveTo(gx - 122, baseY);
  ctx.lineTo(gx - 102, -214);
  ctx.lineTo(gx + 102, -214);
  ctx.lineTo(gx + 122, baseY);
  ctx.closePath();
  ctx.fill();

  // Horizontal sculpted crossbar lintel
  ctx.fillRect(gx - 128, -226, 256, 26);

  // Three soaring bronze trident spires crowning the sea-gate
  const prongs = [
    { ox: -84, h: 98, tipLean: -18 },
    { ox: 0, h: 128, tipLean: 0 },
    { ox: 84, h: 98, tipLean: 18 },
  ];
  for (const pr of prongs) {
    ctx.beginPath();
    ctx.moveTo(gx + pr.ox - 12, -222);
    ctx.quadraticCurveTo(gx + pr.ox + pr.tipLean * 0.5, -222 - pr.h * 0.65, gx + pr.ox + pr.tipLean, -222 - pr.h);
    ctx.lineTo(gx + pr.ox + pr.tipLean * 0.35 + 14, -222 - pr.h * 0.72);
    ctx.lineTo(gx + pr.ox + 12, -222);
    ctx.closePath();
    ctx.fill();
  }

  // Open towering vaulted sea-gate archway showing real horizon sky through
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(gx - 64, baseY);
    ctx.lineTo(gx - 64, -124);
    ctx.quadraticCurveTo(gx, -212, gx + 64, -124);
    ctx.lineTo(gx + 64, baseY);
    ctx.closePath();
    ctx.fill();
  });

  // Sunlit rim tracing left outer arch & prong edge
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(gx - 120, -46);
  ctx.lineTo(gx - 102, -214);
  ctx.moveTo(gx - 10, -224);
  ctx.lineTo(gx, -348);
  ctx.stroke();

  // Tall historic stone coastal beacon lighthouse standing cleanly right
  const lx = 154;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(lx - 34, baseY);
  ctx.lineTo(lx - 18, -242);
  ctx.lineTo(lx + 18, -242);
  ctx.lineTo(lx + 34, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(lx + 4, -242);
  ctx.lineTo(lx + 18, -242);
  ctx.lineTo(lx + 34, baseY);
  ctx.lineTo(lx + 8, baseY);
  ctx.closePath();
  ctx.fill();

  // Gallery balcony, lantern glass room & copper dome cap
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(lx - 26, -248, 52, 8);
  ctx.fillRect(lx - 16, -280, 32, 34);
  ctx.beginPath();
  ctx.arc(lx, -280, 18, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(lx - 2, -314, 4, 18);

  // Open glowing beacon chamber cutout
  withCutout(ctx, () => {
    ctx.fillRect(lx - 9, -274, 18, 22);
  });

  // Subtle lighthouse horizontal masonry band rims
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(lx - 28, -112, 56, 3);
  ctx.fillRect(lx - 23, -176, 46, 3);
}

// ---------------------------------------------------------------------------
// 33. GOLDEN DESERT — Celestial Sun-Dial Astrolabe & Mirage Obelisk
// ---------------------------------------------------------------------------
function drawGoldenDesertMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Stepped geometric sandstone observatory terrace grounding the monument
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-198, -32, 396, 32 + baseY);
  ctx.fillRect(-146, -64, 292, 34);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(46, -64, 100, 34);
  ctx.fillRect(68, -32, 130, 32 + baseY);
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-198, -32, 396, 3.5);
  ctx.fillRect(-146, -64, 292, 3.5);

  // Towering interlocking mythic celestial brass astrolabe rings
  const ax = 0;
  const ay = -194;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.arc(ax, ay, 136, 0, Math.PI * 2);
  ctx.fill();

  // Open celestial sky ring cutouts inside the astrolabe wheel
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.arc(ax, ay, 114, 0, Math.PI * 2);
    ctx.fill();
  });

  // Secondary tilted brass ecliptic ring crossing the open dial
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(-0.46);
  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.ellipse(0, 0, 128, 52, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 128, 52, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Inner concentric sun-compass halo ring
  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(ax, ay, 68, 0, Math.PI * 2);
  ctx.stroke();

  // Slender stepped sun-needle obelisk gnomon piercing the astrolabe heart
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-22, -62);
  ctx.lineTo(-12, -312);
  ctx.lineTo(0, -342);
  ctx.lineTo(12, -312);
  ctx.lineTo(22, -62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(0, -342);
  ctx.lineTo(12, -312);
  ctx.lineTo(22, -62);
  ctx.lineTo(3, -62);
  ctx.closePath();
  ctx.fill();

  // Flanking historic desert sundial pylons anchoring the terrace edges
  for (const sign of [-1, 1] as const) {
    const px = sign * 168;
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(px - 18, -32);
    ctx.lineTo(px - 10, -142);
    ctx.lineTo(px + 10, -142);
    ctx.lineTo(px + 18, -32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.rimFill;
    ctx.beginPath();
    ctx.arc(px, -152, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit rim highlight crowning the astrolabe arc
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(ax, ay, 136, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 34. AFRICAN SAVANNA — Great Carved Stone Citadel & Solar Drum Monolith
// ---------------------------------------------------------------------------
function drawSavannaMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Grand sweeping Great Zimbabwe-inspired curved dry-stone enclosure wall
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-228, baseY);
  ctx.lineTo(-224, -124);
  ctx.quadraticCurveTo(-84, -146, 56, -138);
  ctx.lineTo(224, -112);
  ctx.lineTo(228, baseY);
  ctx.closePath();
  ctx.fill();

  // Shaded curving eastern enclosure flank
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(56, -138);
  ctx.lineTo(224, -112);
  ctx.lineTo(228, baseY);
  ctx.lineTo(68, baseY);
  ctx.closePath();
  ctx.fill();

  // Iconic geometric chevron masonry frieze carved across the upper enclosure wall
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let cx = -212; cx <= 198; cx += 28) {
    ctx.moveTo(cx, -112);
    ctx.lineTo(cx + 14, -126);
    ctx.lineTo(cx + 28, -112);
  }
  ctx.stroke();

  // Towering Great Conical Stone Tower anchoring the left citadel court
  const tx = -94;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(tx - 62, -122);
  ctx.quadraticCurveTo(tx - 44, -238, tx - 26, -296);
  ctx.lineTo(tx + 26, -296);
  ctx.quadraticCurveTo(tx + 44, -238, tx + 62, -122);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(tx + 4, -296);
  ctx.lineTo(tx + 26, -296);
  ctx.quadraticCurveTo(tx + 44, -238, tx + 62, -122);
  ctx.lineTo(tx + 12, -122);
  ctx.closePath();
  ctx.fill();

  // Sculpted stepped solar crown ring atop the conical tower
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(tx - 32, -308, 64, 14);
  ctx.fillRect(tx - 4, -338, 8, 32);
  ctx.fillStyle = p.rimFill;
  ctx.beginPath();
  ctx.arc(tx, -340, 8, 0, Math.PI * 2);
  ctx.fill();

  // Flanking carved mythic Solar Drum Monolith rising right of center
  const dx = 92;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(dx - 52, -118);
  ctx.quadraticCurveTo(dx - 64, -184, dx - 38, -242);
  ctx.lineTo(dx + 38, -242);
  ctx.quadraticCurveTo(dx + 64, -184, dx + 52, -118);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(dx + 10, -242);
  ctx.lineTo(dx + 38, -242);
  ctx.quadraticCurveTo(dx + 64, -184, dx + 52, -118);
  ctx.lineTo(dx + 14, -118);
  ctx.closePath();
  ctx.fill();

  // Open ceremonial keyhole gateway arch punched through the enclosure base
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-24, baseY);
    ctx.lineTo(-24, -64);
    ctx.quadraticCurveTo(-36, -98, 0, -108);
    ctx.quadraticCurveTo(36, -98, 24, -64);
    ctx.lineTo(24, baseY);
    ctx.closePath();
    ctx.fill();

    // Solar medallion aperture inside the drum monolith
    ctx.beginPath();
    ctx.arc(dx, -184, 18, 0, Math.PI * 2);
    ctx.fill();
  });

  // Sunlit rim detailing the drum crown & outer wall coping
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(dx - 38, -242);
  ctx.lineTo(dx + 38, -242);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 35. ARCTIC ICEFIELDS — Boreal Ice-Palace & Celestial Glass Observatory
// ---------------------------------------------------------------------------
function drawArcticIcebergMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Grand symmetrical frost-marble palace plinth & colonnade gallery
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-208, -116, 416, 116 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(62, -116, 146, 116 + baseY);

  // Open Gothic-arched crystal colonnade across the palace base
  withCutout(ctx, () => {
    for (let ax = -168; ax <= 168; ax += 42) {
      ctx.beginPath();
      ctx.moveTo(ax - 11, -18);
      ctx.lineTo(ax - 11, -74);
      ctx.quadraticCurveTo(ax, -98, ax + 11, -74);
      ctx.lineTo(ax + 11, -18);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Towering flanking faceted frost-palace turret spires
  const drawFrostSpire = (cx: number, hw: number, towerH: number, spireH: number) => {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(cx - hw, -towerH, hw * 2, towerH - 112);
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(cx + hw * 0.16, -towerH, hw * 0.84, towerH - 112);

    // Sharp faceted needle roof spire
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(cx - hw - 6, -towerH);
    ctx.lineTo(cx, -towerH - spireH);
    ctx.lineTo(cx + hw + 6, -towerH);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(cx, -towerH - spireH);
    ctx.lineTo(cx + hw + 6, -towerH);
    ctx.lineTo(cx + 2, -towerH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - hw - 5, -towerH);
    ctx.lineTo(cx, -towerH - spireH);
    ctx.stroke();
  };

  drawFrostSpire(-164, 24, 178, 86);
  drawFrostSpire(164, 24, 178, 86);
  drawFrostSpire(-92, 28, 212, 108);
  drawFrostSpire(92, 28, 212, 108);

  // Central grand ribbed celestial glass observatory dome crowning the Ice-Palace
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-62, -206, 124, 94);
  ctx.beginPath();
  ctx.arc(0, -206, 62, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Tall sovereign central star-spire needle above the observatory dome
  ctx.beginPath();
  ctx.moveTo(-14, -264);
  ctx.lineTo(0, -342);
  ctx.lineTo(14, -264);
  ctx.closePath();
  ctx.fill();

  // Delicate curved observatory meridian ribs & open rose window cutout
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2;
  for (const rx of [-32, 0, 32]) {
    ctx.beginPath();
    ctx.moveTo(rx, -206);
    ctx.quadraticCurveTo(rx * 0.6, -252, 0, -268);
    ctx.stroke();
  }
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.arc(0, -162, 20, 0, Math.PI * 2);
    ctx.fill();
  });

  // Crisp cornice rim along the palace gallery deck
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-208, -118, 416, 4);
}

// ---------------------------------------------------------------------------
// 36. RED MESA CANYON — Stepped Sandstone Cliff-Fortress & Sky-Bridge Viaduct
// ---------------------------------------------------------------------------
function drawRedMesaMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Twin monumental stepped red-sandstone fortified keeps (zero natural rock buttes)
  const drawKeep = (cx: number, h: number, shadeRight: boolean) => {
    const tiers = [
      { hw: 76, yBot: baseY, yTop: -h * 0.38 },
      { hw: 62, yBot: -h * 0.36, yTop: -h * 0.72 },
      { hw: 46, yBot: -h * 0.7, yTop: -h },
    ];
    for (const t of tiers) {
      ctx.fillStyle = p.mainFill;
      ctx.fillRect(cx - t.hw, t.yTop, t.hw * 2, t.yBot - t.yTop);
      if (shadeRight) {
        ctx.fillStyle = p.shadeFill;
        ctx.fillRect(cx + t.hw * 0.25, t.yTop, t.hw * 0.75, t.yBot - t.yTop);
      }
      ctx.fillStyle = p.rimFill;
      ctx.fillRect(cx - t.hw, t.yTop, t.hw * 2, 3.5);
    }

    // Stepped geometric battlement crenellations crowning each fortress keep
    ctx.fillStyle = p.mainFill;
    for (let mx = -36; mx <= 36; mx += 18) {
      ctx.fillRect(cx + mx - 5, -h - 16, 10, 18);
    }

    // Slit desert fortress windows cut cleanly through upper story
    withCutout(ctx, () => {
      for (const wx of [-22, 0, 22]) {
        ctx.fillRect(cx + wx - 4, -h + 18, 8, 28);
      }
    });
  };

  drawKeep(-142, 268, true);
  drawKeep(142, 252, true);

  // Soaring high-elevation multi-arch masonry sky-bridge viaduct spanning between keeps
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-108, -214, 216, 46);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(16, -214, 92, 46);

  // Lower arched aqueduct gallery deck tying the two keeps across mid-height
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-108, -112, 216, 36);
  ctx.fillRect(-18, -172, 36, 172 + baseY);

  // Open sky-bridge arch spans punched completely through
  withCutout(ctx, () => {
    for (const ax of [-54, 54]) {
      ctx.beginPath();
      ctx.moveTo(ax - 22, -166);
      ctx.lineTo(ax - 22, -184);
      ctx.quadraticCurveTo(ax, -206, ax + 22, -184);
      ctx.lineTo(ax + 22, -166);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-64, -74);
    ctx.lineTo(-64, -92);
    ctx.quadraticCurveTo(-46, -108, -28, -92);
    ctx.lineTo(-28, -74);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(28, -74);
    ctx.lineTo(28, -92);
    ctx.quadraticCurveTo(46, -108, 64, -92);
    ctx.lineTo(64, -74);
    ctx.closePath();
    ctx.fill();
  });

  // Central carved watchtower finial rising cleanly from the sky-bridge apex
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-20, -296, 40, 84);
  ctx.beginPath();
  ctx.moveTo(-26, -296);
  ctx.lineTo(0, -326);
  ctx.lineTo(26, -296);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-108, -216, 216, 3.5);
  ctx.fillRect(-108, -114, 216, 3.5);
}

// ---------------------------------------------------------------------------
// 37. MISTY SWAMP — Tilted Sunken Gothic Abbey & Fog-Bell Spire
// ---------------------------------------------------------------------------
function drawMistySwampMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Dramatic subtly listing sunken Gothic abbey silhouetted above the mist
  ctx.save();
  ctx.translate(0, baseY);
  ctx.rotate(-0.045);
  ctx.translate(0, -baseY);

  // Broad abbey nave & flanked flying buttress piers
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-146, -148, 292, 148 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(42, -148, 104, 148 + baseY);

  // Sweeping side flying buttresses reaching gracefully outward
  for (const sign of [-1, 1] as const) {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(sign * 176 - 14, -124, 28, 124 + baseY);
    ctx.beginPath();
    ctx.moveTo(sign * 144, -142);
    ctx.quadraticCurveTo(sign * 168, -138, sign * 178, -98);
    ctx.lineTo(sign * 178, -76);
    ctx.quadraticCurveTo(sign * 164, -114, sign * 144, -118);
    ctx.closePath();
    ctx.fill();
    // Buttress pinnacle spirelet
    ctx.beginPath();
    ctx.moveTo(sign * 176 - 12, -124);
    ctx.lineTo(sign * 176, -172);
    ctx.lineTo(sign * 176 + 12, -124);
    ctx.closePath();
    ctx.fill();
  }

  // Towering central Gothic bell tower & soaring needle spire
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-52, -242, 104, 102);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(14, -242, 38, 102);

  // Corner spirelet pinnacles flanking the main steeple
  for (const sx of [-48, 48]) {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(sx - 9, -242);
    ctx.lineTo(sx, -284);
    ctx.lineTo(sx + 9, -242);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-48, -242);
  ctx.lineTo(0, -356);
  ctx.lineTo(48, -242);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(0, -356);
  ctx.lineTo(48, -242);
  ctx.lineTo(8, -242);
  ctx.closePath();
  ctx.fill();

  // Sharp Gothic lancet arch openings & suspended iron fog-bell inside belfry
  withCutout(ctx, () => {
    // Tall central nave lancet window
    ctx.beginPath();
    ctx.moveTo(-18, -32);
    ctx.lineTo(-18, -98);
    ctx.quadraticCurveTo(0, -138, 18, -98);
    ctx.lineTo(18, -32);
    ctx.closePath();
    ctx.fill();

    // Flanking nave lancet bays
    for (const wx of [-92, 92]) {
      ctx.beginPath();
      ctx.moveTo(wx - 13, -42);
      ctx.lineTo(wx - 13, -96);
      ctx.quadraticCurveTo(wx, -124, wx + 13, -96);
      ctx.lineTo(wx + 13, -42);
      ctx.closePath();
      ctx.fill();
    }

    // Open upper belfry arch showing sky behind fog-bell
    ctx.beginPath();
    ctx.moveTo(-24, -158);
    ctx.lineTo(-24, -206);
    ctx.quadraticCurveTo(0, -234, 24, -206);
    ctx.lineTo(24, -158);
    ctx.closePath();
    ctx.fill();
  });

  // Suspended heavy iron fog-bell silhouette hanging cleanly inside open belfry arch
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-2, -220, 4, 24);
  ctx.beginPath();
  ctx.moveTo(-11, -172);
  ctx.quadraticCurveTo(-8, -198, 0, -200);
  ctx.quadraticCurveTo(8, -198, 11, -172);
  ctx.closePath();
  ctx.fill();

  // Subtle sunlit spire edge
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-46, -242);
  ctx.lineTo(0, -354);
  ctx.stroke();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 38. VOLCANIC CALDERA — Obsidian Forge-Citadel & Titan Anvil Spire
// ---------------------------------------------------------------------------
function drawVolcanoMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Massive brutalist stepped obsidian foundry bastion (zero natural volcano cone)
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-228, baseY);
  ctx.lineTo(-212, -112);
  ctx.lineTo(212, -112);
  ctx.lineTo(228, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(46, -112);
  ctx.lineTo(212, -112);
  ctx.lineTo(228, baseY);
  ctx.lineTo(54, baseY);
  ctx.closePath();
  ctx.fill();

  // Twin towering angular iron smelter furnace stacks flanking the crucible hall
  for (const sign of [-1, 1] as const) {
    const sx = sign * 136;
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(sx - 44, -108);
    ctx.lineTo(sx - 28, -304);
    ctx.lineTo(sx + 28, -304);
    ctx.lineTo(sx + 44, -108);
    ctx.closePath();
    ctx.fill();

    // Heavy iron collar rings bracing each colossal stack
    ctx.fillStyle = p.shadeFill;
    for (const ry of [-152, -214, -274]) {
      ctx.fillRect(sx - 38, ry, 76, 12);
    }

    // Sloped steel chimney crown vent
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(sx - 34, -314, 68, 12);
    ctx.fillStyle = p.rimFill;
    ctx.fillRect(sx - 34, -314, 68, 3.5);
  }

  // Heavy elevated iron truss bridge gantry linking both smelter stacks
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-108, -218, 216, 22);
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-108, -218, 216, 3.5);

  // Monumental forged mythic Titan Anvil spire crowning the center foundry
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-48, -108);
  ctx.lineTo(-32, -178);
  ctx.lineTo(32, -178);
  ctx.lineTo(48, -108);
  ctx.closePath();
  ctx.fill();
  // Broad iconic horned anvil top
  ctx.beginPath();
  ctx.moveTo(-92, -188);
  ctx.lineTo(-56, -212);
  ctx.lineTo(74, -212);
  ctx.lineTo(74, -178);
  ctx.lineTo(-54, -178);
  ctx.closePath();
  ctx.fill();

  // Tall forged blade/hammer obelisk rising behind the anvil heart
  ctx.beginPath();
  ctx.moveTo(-14, -212);
  ctx.lineTo(-10, -284);
  ctx.lineTo(0, -338);
  ctx.lineTo(10, -284);
  ctx.lineTo(14, -212);
  ctx.closePath();
  ctx.fill();

  // Open towering central crucible furnace bay punched straight through to sky glow
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-46, baseY);
    ctx.lineTo(-46, -42);
    ctx.quadraticCurveTo(0, -108, 46, -42);
    ctx.lineTo(46, baseY);
    ctx.closePath();
    ctx.fill();

    // Flanking forge vent embrasures
    for (const vx of [-144, 144]) {
      ctx.fillRect(vx - 16, -64, 32, 34);
    }
  });

  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-212, -114, 424, 3.5);
}

// ---------------------------------------------------------------------------
// 39. FLOODED MARSH — Sculpted Lantern-Lotus Pagoda & Arched Stilt Causeway
// ---------------------------------------------------------------------------
function drawFloodedMarshMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Elevated arched stone-and-timber stilt causeway spanning the horizon
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-226, -62, 452, 62 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(58, -62, 168, 62 + baseY);

  // Rhythmic arched water-causeway bridge bays cut cleanly open to real sky mist
  withCutout(ctx, () => {
    for (let ax = -182; ax <= 182; ax += 52) {
      ctx.beginPath();
      ctx.moveTo(ax - 17, baseY);
      ctx.lineTo(ax - 17, -18);
      ctx.quadraticCurveTo(ax, -52, ax + 17, -18);
      ctx.lineTo(ax + 17, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-226, -64, 452, 3.5);

  // Clearly crafted sculpted ceramic lotus-eave lantern pagoda (zero organic flower/reeds)
  const tiers = [
    { y: -62, hw: 118, h: 48 },
    { y: -124, hw: 88, h: 42 },
    { y: -182, hw: 58, h: 38 },
  ];
  for (const t of tiers) {
    // Structural timber drum core
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(-t.hw * 0.56, t.y - t.h, t.hw * 1.12, t.h + 6);
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(t.hw * 0.16, t.y - t.h, t.hw * 0.4, t.h + 6);

    // Sculpted upturned ceramic lotus-petal roof eaves
    const ey = t.y - t.h;
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(-t.hw, ey - 22);
    ctx.quadraticCurveTo(-t.hw * 0.64, ey + 6, -t.hw * 0.28, ey - 26);
    ctx.lineTo(t.hw * 0.28, ey - 26);
    ctx.quadraticCurveTo(t.hw * 0.64, ey + 6, t.hw, ey - 22);
    ctx.quadraticCurveTo(t.hw * 0.62, ey + 14, 0, ey + 8);
    ctx.quadraticCurveTo(-t.hw * 0.62, ey + 14, -t.hw, ey - 22);
    ctx.closePath();
    ctx.fill();

    // Open sanctuary lantern doorway arch
    withCutout(ctx, () => {
      ctx.fillRect(-12, t.y - t.h + 10, 24, t.h - 14);
    });

    // Hanging carved paper lanterns dangling beneath each upturned roof corner
    for (const sign of [-1, 1] as const) {
      ctx.fillStyle = p.rimFill;
      ctx.fillRect(sign * (t.hw - 8) - 1, ey - 10, 2, 16);
      ctx.beginPath();
      ctx.ellipse(sign * (t.hw - 8), ey + 12, 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Towering gilded finial spire crowning the crafted pagoda
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-22, -242);
  ctx.quadraticCurveTo(0, -296, 22, -242);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-2.5, -334, 5, 52);
  ctx.fillStyle = p.rimFill;
  ctx.beginPath();
  ctx.arc(0, -336, 6, 0, Math.PI * 2);
  ctx.fill();

  // Flanking tall wooden mooring lantern posts at causeway edges
  for (const sign of [-1, 1] as const) {
    const px = sign * 186;
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(px - 4, -148, 8, 88);
    ctx.fillRect(px - 14, -152, 28, 6);
    ctx.fillStyle = p.rimFill;
    ctx.beginPath();
    ctx.ellipse(px, -134, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// 40. AUTUMN VALLEY — Grand Crimson Castle Keep & Wind-Bell Tower
// ---------------------------------------------------------------------------
function drawAutumnValleyMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Curved Japanese stone glacis (ishigaki) castle foundation
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-228, baseY);
  ctx.quadraticCurveTo(-194, -18, -172, -52);
  ctx.lineTo(188, -52);
  ctx.quadraticCurveTo(208, -16, 238, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(48, -52);
  ctx.lineTo(188, -52);
  ctx.quadraticCurveTo(208, -16, 238, baseY);
  ctx.lineTo(48, baseY);
  ctx.closePath();
  ctx.fill();

  // Outer left wing wall & curved tile parapet
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-194, -104, 72, 56);
  ctx.beginPath();
  ctx.moveTo(-210, -100);
  ctx.quadraticCurveTo(-158, -108, -110, -100);
  ctx.lineTo(-114, -112);
  ctx.lineTo(-204, -112);
  ctx.closePath();
  ctx.fill();

  // Arched castle courtyard gate cutout
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-174, -52);
    ctx.lineTo(-174, -80);
    ctx.quadraticCurveTo(-158, -96, -142, -80);
    ctx.lineTo(-142, -52);
    ctx.closePath();
    ctx.fill();
  });

  // Covered elevated gallery corridor connecting Keep to Wind-Bell Tower
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(28, -118, 94, 30);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(72, -118, 50, 30);
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(22, -116);
  ctx.quadraticCurveTo(75, -130, 128, -116);
  ctx.lineTo(122, -126);
  ctx.lineTo(28, -126);
  ctx.closePath();
  ctx.fill();
  withCutout(ctx, () => {
    for (const bx of [48, 72, 96]) {
      ctx.fillRect(bx - 6, -110, 12, 16);
    }
    ctx.beginPath();
    ctx.moveTo(46, -52);
    ctx.lineTo(46, -74);
    ctx.quadraticCurveTo(75, -92, 104, -74);
    ctx.lineTo(104, -52);
    ctx.closePath();
    ctx.fill();
  });

  // Tiered 4-story curved-eave Castle Keep (Tenshu) centered slightly left
  const kx = -44;
  const tiers = [
    { y: -52, h: 52, w: 150, ew: 196, rh: 18 },
    { y: -116, h: 48, w: 122, ew: 164, rh: 16 },
    { y: -176, h: 42, w: 94, ew: 132, rh: 16 },
    { y: -228, h: 38, w: 66, ew: 102, rh: 24 },
  ];
  for (const t of tiers) {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(kx - t.w / 2, t.y - t.h, t.w, t.h + 4);
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(kx + t.w * 0.08, t.y - t.h, t.w * 0.42, t.h + 4);

    // Sweeping upturned curved eave roof
    const ry = t.y - t.h;
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(kx - t.ew / 2, ry - 4);
    ctx.quadraticCurveTo(kx - t.w * 0.46, ry + 6, kx - t.w * 0.36, ry - t.rh);
    ctx.lineTo(kx + t.w * 0.36, ry - t.rh);
    ctx.quadraticCurveTo(kx + t.w * 0.46, ry + 6, kx + t.ew / 2, ry - 4);
    ctx.quadraticCurveTo(kx, ry + 10, kx - t.ew / 2, ry - 4);
    ctx.closePath();
    ctx.fill();

    // Shaded eastern roof slope
    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(kx + t.w * 0.06, ry - t.rh);
    ctx.lineTo(kx + t.w * 0.36, ry - t.rh);
    ctx.quadraticCurveTo(kx + t.w * 0.46, ry + 6, kx + t.ew / 2, ry - 4);
    ctx.lineTo(kx + t.w * 0.06, ry + 4);
    ctx.closePath();
    ctx.fill();

    // Sunlit ridge & left eave highlight
    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(kx - t.ew / 2 + 2, ry - 4);
    ctx.quadraticCurveTo(kx - t.w * 0.44, ry + 4, kx - t.w * 0.36, ry - t.rh);
    ctx.lineTo(kx + t.w * 0.16, ry - t.rh);
    ctx.stroke();
  }

  // Twin curved roof crest finials (shachihoko silhouette)
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(kx - 22, -290);
  ctx.quadraticCurveTo(kx - 30, -310, kx - 18, -320);
  ctx.lineTo(kx - 14, -290);
  ctx.moveTo(kx + 22, -290);
  ctx.quadraticCurveTo(kx + 30, -310, kx + 18, -320);
  ctx.lineTo(kx + 14, -290);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(kx - 3, -326, 6, 38);

  // Carved keep clerestory window cutouts
  withCutout(ctx, () => {
    for (const wx of [kx - 42, kx - 14, kx + 14, kx + 42]) {
      ctx.fillRect(wx - 5, -84, 10, 14);
    }
    for (const wx of [kx - 26, kx, kx + 26]) {
      ctx.fillRect(wx - 5, -148, 10, 14);
    }
    ctx.fillRect(kx - 10, -252, 20, 12);
  });

  // Slender Wind-Bell Tower rising gracefully on the right
  const bx = 148;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(bx - 30, -184, 60, 134);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(bx + 4, -184, 26, 134);

  // Lower & belfry collar eaves
  for (const [ey, ew, rh] of [
    [-124, 96, 14],
    [-184, 90, 14],
    [-256, 104, 26],
  ]) {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(bx - ew / 2, ey);
    ctx.quadraticCurveTo(bx - ew * 0.24, ey + 6, bx - ew * 0.22, ey - rh);
    ctx.lineTo(bx + ew * 0.22, ey - rh);
    ctx.quadraticCurveTo(bx + ew * 0.24, ey + 6, bx + ew / 2, ey);
    ctx.quadraticCurveTo(bx, ey + 8, bx - ew / 2, ey);
    ctx.closePath();
    ctx.fill();
  }

  // Open belfry pillars framing a suspended bronze wind-bell
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(bx - 28, -256, 56, 72);
  withCutout(ctx, () => {
    ctx.fillRect(bx - 19, -248, 38, 56);
  });
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(bx - 2, -252, 4, 22);
  ctx.beginPath();
  ctx.moveTo(bx - 11, -206);
  ctx.quadraticCurveTo(bx - 10, -234, bx, -234);
  ctx.quadraticCurveTo(bx + 10, -234, bx + 11, -206);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(bx - 2, -314, 4, 34);

  // Sunlit stone glacis & tower rim
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-224, baseY);
  ctx.quadraticCurveTo(-194, -18, -172, -52);
  ctx.moveTo(bx - 52, -256);
  ctx.quadraticCurveTo(bx - 25, -252, bx - 22, -282);
  ctx.lineTo(bx + 14, -282);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 41. ISLAND ARCHIPELAGO — Twin Harbor Colossus Gate & Island Beacon Fortress
// ---------------------------------------------------------------------------
function drawArchipelagoMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Massive stepped masonry sea-gate piers anchored into the horizon
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-224, baseY);
  ctx.lineTo(-206, -152);
  ctx.lineTo(-108, -152);
  ctx.lineTo(-92, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(86, baseY);
  ctx.lineTo(102, -168);
  ctx.lineTo(204, -168);
  ctx.lineTo(222, baseY);
  ctx.closePath();
  ctx.fill();

  // Vaulted harbor sea-arch bridge connecting the twin colossus piers
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-132, -186, 260, 108);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(24, -186, 104, 108);
  ctx.fillRect(-132, -186, 40, baseY + 186);
  ctx.fillRect(156, -168, 66, baseY + 168);

  // Clean wide harbor arch sky-cutout under the bridge deck
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-88, baseY);
    ctx.lineTo(-88, -74);
    ctx.quadraticCurveTo(-2, -182, 84, -74);
    ctx.lineTo(84, baseY);
    ctx.closePath();
    ctx.fill();
  });

  // Carved stone sea-gate harbor pier bollards flanking the central arch
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-102, -38, 16, baseY + 38);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(80, -38, 16, baseY + 38);

  // Crenellated bridge gallery cornice & merlons
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-214, -196, 424, 14);
  for (let mx = -198; mx <= 186; mx += 28) {
    ctx.fillRect(mx, -210, 14, 16);
  }

  // Left Island Beacon Lighthouse Spire with brass collar bands & open lantern room
  const lx = -148;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(lx - 38, -186);
  ctx.lineTo(lx - 22, -264);
  ctx.lineTo(lx + 22, -264);
  ctx.lineTo(lx + 38, -186);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(lx + 4, -264);
  ctx.lineTo(lx + 22, -264);
  ctx.lineTo(lx + 38, -186);
  ctx.lineTo(lx + 6, -186);
  ctx.closePath();
  ctx.fill();

  // Lantern deck, hollow gallery, and dome cupola
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(lx - 28, -270, 56, 8);
  ctx.fillRect(lx - 18, -296, 36, 26);
  withCutout(ctx, () => {
    ctx.fillRect(lx - 11, -290, 22, 16);
  });
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.arc(lx, -296, 22, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(lx - 2.5, -330, 5, 22);

  // Brass tension rings along the lighthouse shaft
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  for (const [ry, hw] of [
    [-216, 31],
    [-242, 26],
    [-270, 28],
  ]) {
    ctx.beginPath();
    ctx.moveTo(lx - hw, ry);
    ctx.lineTo(lx + hw, ry);
    ctx.stroke();
  }

  // Right Bastion Watchtower Turret & arched parapet windows
  const rx = 148;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(rx - 38, -268, 76, 82);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(rx + 6, -268, 32, 82);
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(rx - 44, -278, 88, 12);
  for (let mx = rx - 40; mx <= rx + 30; mx += 20) {
    ctx.fillRect(mx, -292, 11, 14);
  }
  ctx.beginPath();
  ctx.moveTo(rx - 22, -278);
  ctx.lineTo(rx, -314);
  ctx.lineTo(rx + 22, -278);
  ctx.closePath();
  ctx.fill();

  // Arched sea-bastion & bridge arcade cutouts
  withCutout(ctx, () => {
    for (const bx of [-166, -130, 130, 166]) {
      ctx.beginPath();
      ctx.moveTo(bx - 8, -110);
      ctx.lineTo(bx - 8, -138);
      ctx.arc(bx, -138, 8, Math.PI, Math.PI * 2);
      ctx.lineTo(bx + 8, -110);
      ctx.closePath();
      ctx.fill();
    }
    for (const wx of [rx - 18, rx + 18]) {
      ctx.fillRect(wx - 5, -248, 10, 24);
    }
    for (const ax of [-44, 0, 44]) {
      ctx.beginPath();
      ctx.moveTo(ax - 9, -150);
      ctx.lineTo(ax - 9, -172);
      ctx.arc(ax, -172, 9, Math.PI, Math.PI * 2);
      ctx.lineTo(ax + 9, -150);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Sunlit western rim highlight
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-222, baseY);
  ctx.lineTo(-206, -152);
  ctx.moveTo(lx - 38, -186);
  ctx.lineTo(lx - 22, -264);
  ctx.moveTo(-214, -196);
  ctx.lineTo(80, -196);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 42. CACTUS DESERT — Adobe Watch-Fort & Brass Solar Wind-Tower
// ---------------------------------------------------------------------------
function drawCactusDesertMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Stepped terraced Adobe Watch-Fort on the left horizon
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-226, baseY);
  ctx.lineTo(-212, -138);
  ctx.lineTo(-68, -138);
  ctx.lineTo(-56, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-194, -138);
  ctx.lineTo(-184, -220);
  ctx.lineTo(-104, -220);
  ctx.lineTo(-94, -138);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(-132, -220);
  ctx.lineTo(-104, -220);
  ctx.lineTo(-94, -138);
  ctx.lineTo(-128, -138);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-108, -138, 42, baseY + 138);

  // Adobe parapet notches & recessed timber beam ends
  ctx.fillStyle = p.mainFill;
  for (let mx = -212; mx <= -80; mx += 26) {
    ctx.fillRect(mx, -150, 14, 14);
  }
  for (let mx = -184; mx <= -114; mx += 24) {
    ctx.fillRect(mx, -234, 12, 16);
  }
  ctx.fillStyle = p.rimFill;
  for (let tx = -196; tx <= -82; tx += 22) {
    ctx.fillRect(tx, -124, 5, 5);
  }
  for (let tx = -172; tx <= -116; tx += 18) {
    ctx.fillRect(tx, -206, 4, 4);
  }

  // Elevated masonry aqueduct wall linking fort to solar wind-tower
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-74, -102, 232, baseY + 102);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(102, -102, 56, baseY + 102);
  withCutout(ctx, () => {
    for (const ax of [-22, 26, 74]) {
      ctx.beginPath();
      ctx.moveTo(ax - 15, baseY);
      ctx.lineTo(ax - 15, -42);
      ctx.arc(ax, -42, 15, Math.PI, Math.PI * 2);
      ctx.lineTo(ax + 15, baseY);
      ctx.closePath();
      ctx.fill();
    }
    for (const wx of [-160, -128]) {
      ctx.beginPath();
      ctx.moveTo(wx - 8, -162);
      ctx.lineTo(wx - 8, -186);
      ctx.arc(wx, -186, 8, Math.PI, Math.PI * 2);
      ctx.lineTo(wx + 8, -162);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-162, -62);
    ctx.lineTo(-162, -98);
    ctx.arc(-144, -98, 18, Math.PI, Math.PI * 2);
    ctx.lineTo(-126, -62);
    ctx.closePath();
    ctx.fill();
  });

  // Towering Brass Solar Wind-Tower & Sun-Clock Monolith on the right
  const wx = 128;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(wx - 48, baseY);
  ctx.lineTo(wx - 28, -110);
  ctx.lineTo(wx - 16, -242);
  ctx.lineTo(wx + 16, -242);
  ctx.lineTo(wx + 28, -110);
  ctx.lineTo(wx + 48, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(wx + 2, -242);
  ctx.lineTo(wx + 16, -242);
  ctx.lineTo(wx + 28, -110);
  ctx.lineTo(wx + 48, baseY);
  ctx.lineTo(wx + 6, baseY);
  ctx.closePath();
  ctx.fill();

  // Open geometric truss cutouts inside the tapered tower
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(wx - 12, -124);
    ctx.lineTo(wx, -158);
    ctx.lineTo(wx + 12, -124);
    ctx.closePath();
    ctx.moveTo(wx - 9, -172);
    ctx.lineTo(wx, -204);
    ctx.lineTo(wx + 9, -172);
    ctx.closePath();
    ctx.fill();
  });

  // Vertical brass gnomon needle & wind-rotor hub
  const hubY = -242;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(wx - 3, -326, 6, 84);
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(wx, hubY, 20, 0, Math.PI * 2);
  ctx.stroke();

  // Articulated 6-blade geometric wind-turbine rotor wheel
  ctx.fillStyle = p.mainFill;
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3 + 0.22;
    ctx.save();
    ctx.translate(wx, hubY);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.lineTo(-9, -76);
    ctx.lineTo(7, -82);
    ctx.lineTo(5, -18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.arc(wx, hubY, 14, 0, Math.PI * 2);
  ctx.fill();

  // Outer brass tension rim ring connecting rotor blades
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(wx, hubY, 54, 0, Math.PI * 2);
  ctx.stroke();

  // Sunlit western architectural ridges
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-224, baseY);
  ctx.lineTo(-212, -138);
  ctx.moveTo(-194, -138);
  ctx.lineTo(-184, -220);
  ctx.lineTo(-132, -220);
  ctx.moveTo(wx - 46, baseY);
  ctx.lineTo(wx - 16, -242);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 43. MIRROR SALT FLATS — Celestial Armillary Sphere & Mirror Portal Arch
// ---------------------------------------------------------------------------
function drawSaltFlatsMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Vast stepped horizontal stone terrace anchoring the mirror sanctuary
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-236, -6, 472, baseY + 6);
  ctx.fillRect(-194, -32, 388, 28);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(0, -6, 236, baseY + 6);
  ctx.fillRect(0, -32, 194, 28);

  // Twin slender flanking horizon calibration obelisks
  for (const ox of [-182, 182]) {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(ox - 18, -32);
    ctx.lineTo(ox - 11, -172);
    ctx.lineTo(ox, -206);
    ctx.lineTo(ox + 11, -172);
    ctx.lineTo(ox + 18, -32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(ox, -206);
    ctx.lineTo(ox + 11, -172);
    ctx.lineTo(ox + 18, -32);
    ctx.lineTo(ox + 2, -32);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox - 11, -172);
    ctx.lineTo(ox, -206);
    ctx.stroke();
  }

  // Towering monumental Mirror Portal Arch piers & lintel beam
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-114, -276, 228, 246);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(10, -276, 104, 246);

  // Stepped classical cornice crown
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-126, -288, 252, 14);
  ctx.fillRect(-98, -300, 196, 12);

  // Crisp hollow vaulted mirror portal carved straight to the sky
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-76, -32);
    ctx.lineTo(-76, -152);
    ctx.arc(0, -152, 76, Math.PI, Math.PI * 2);
    ctx.lineTo(76, -32);
    ctx.closePath();
    ctx.fill();
  });

  // Carved celestial brass armillary sphere framed inside & above the portal
  const cy = -152;
  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, cy, 108, Math.PI * 1.02, Math.PI * 1.98);
  ctx.stroke();

  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, cy, 56, 20, -0.32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, cy, 24, 62, 0.34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, cy, 56, 0, Math.PI * 2);
  ctx.stroke();

  // Vertical plumb-line axis & crowning cardinal spire needle
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-3, -328, 6, 296);
  ctx.beginPath();
  ctx.arc(0, cy, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -334);
  ctx.lineTo(-9, -304);
  ctx.lineTo(9, -304);
  ctx.closePath();
  ctx.fill();

  // Sunlit western portal rim highlight
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-114, -32);
  ctx.lineTo(-114, -276);
  ctx.lineTo(-126, -276);
  ctx.moveTo(-126, -288);
  ctx.lineTo(20, -288);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 44. GIANT REDWOOD FOREST — Sky-High Timber Watchtower Spires & Suspension Bridges
// ---------------------------------------------------------------------------
function drawRedwoodForestMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  const drawTower = (cx: number, topY: number, baseHW: number, topHW: number, spireH: number) => {
    // Tapered heavy timber trestle silhouette
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(cx - baseHW, baseY);
    ctx.lineTo(cx - topHW, topY);
    ctx.lineTo(cx + topHW, topY);
    ctx.lineTo(cx + baseHW, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(cx + 4, topY);
    ctx.lineTo(cx + topHW, topY);
    ctx.lineTo(cx + baseHW, baseY);
    ctx.lineTo(cx + 6, baseY);
    ctx.closePath();
    ctx.fill();

    // Open geometric timber truss cutouts inside the shaft
    const levels = 3;
    withCutout(ctx, () => {
      for (let i = 0; i < levels; i++) {
        const y0 = topY + 26 + i * 54;
        const y1 = y0 + 40;
        if (y1 > baseY - 12) continue;
        const frac = (y0 - topY) / (baseY - topY);
        const hw = Math.max(8, topHW + (baseHW - topHW) * frac - 12);
        ctx.beginPath();
        ctx.moveTo(cx - hw, y1);
        ctx.lineTo(cx, y0);
        ctx.lineTo(cx + hw, y1);
        ctx.closePath();
        ctx.fill();
      }
    });

    // Horizontal watch-deck platform & gabled timber lantern roof
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(cx - topHW - 12, topY - 10, (topHW + 12) * 2, 12);
    ctx.fillRect(cx - topHW - 4, topY - 40, (topHW + 4) * 2, 30);
    withCutout(ctx, () => {
      ctx.fillRect(cx - topHW * 0.56, topY - 34, topHW * 1.12, 18);
    });

    // Steep pitched lookout roof & carved totem finial
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(cx - topHW - 18, topY - 38);
    ctx.lineTo(cx, topY - 38 - spireH);
    ctx.lineTo(cx + topHW + 18, topY - 38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(cx, topY - 38 - spireH);
    ctx.lineTo(cx + topHW + 18, topY - 38);
    ctx.lineTo(cx + 2, topY - 38);
    ctx.closePath();
    ctx.fill();

    // Vertical finial cross-bar totem crest
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(cx - 2.5, topY - 62 - spireH, 5, 28);
    ctx.fillRect(cx - 10, topY - 52 - spireH, 20, 4);

    // Sunlit left structural edge
    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(cx - baseHW + 1, baseY);
    ctx.lineTo(cx - topHW, topY);
    ctx.moveTo(cx - topHW - 18, topY - 38);
    ctx.lineTo(cx, topY - 38 - spireH);
    ctx.stroke();
  };

  // Three soaring asymmetric timber watchtower citadels
  drawTower(-148, -206, 48, 28, 50);
  drawTower(-6, -238, 56, 32, 62);
  drawTower(144, -196, 46, 26, 48);

  // Solid vaulted stone ravine viaduct spans connecting the three watchtowers
  const drawViaductSpan = (x0: number, x1: number, topY: number) => {
    const midX = (x0 + x1) / 2;
    const hw = (x1 - x0) / 2;
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(x0, topY, x1 - x0, baseY - topY);
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(midX, topY, hw, baseY - topY);
    // Crisp parapet rim & merlons along viaduct deck
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(x0, topY - 10, x1 - x0, 12);
    for (let mx = x0 + 6; mx <= x1 - 16; mx += 22) {
      ctx.fillRect(mx, topY - 20, 10, 12);
    }
    ctx.fillStyle = p.rimFill;
    ctx.fillRect(x0, topY, x1 - x0, 2.5);
    // Clean vaulted stone ravine archway carved through to the sky
    withCutout(ctx, () => {
      const rw = Math.max(16, hw - 16);
      ctx.beginPath();
      ctx.moveTo(midX - rw, baseY);
      ctx.lineTo(midX - rw, topY + 36 + rw);
      ctx.arc(midX, topY + 36 + rw, rw, Math.PI, Math.PI * 2);
      ctx.lineTo(midX + rw, baseY);
      ctx.closePath();
      ctx.fill();
    });
  };
  drawViaductSpan(-122, -36, -164);
  drawViaductSpan(24, 118, -158);
}

// ---------------------------------------------------------------------------
// 45. BASALT SEA STACKS — Gothic Pipe-Organ Sea Cathedral & Bastion Seawall
// ---------------------------------------------------------------------------
function drawBasaltStacksMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Heavy stepped masonry bastion seawall anchored into the sea floor
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-224, -68, 448, baseY + 68);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(62, -68, 162, baseY + 68);

  // Flanking seawall buttress turrets
  for (const tx of [-204, 204]) {
    ctx.fillStyle = tx > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(tx - 24, -138, 48, 74);
    ctx.beginPath();
    ctx.moveTo(tx - 28, -138);
    ctx.lineTo(tx, -176);
    ctx.lineTo(tx + 28, -138);
    ctx.closePath();
    ctx.fill();
  }

  // Arched sea-gate openings carved cleanly through the seawall
  withCutout(ctx, () => {
    for (const ax of [-136, 0, 136]) {
      const rw = ax === 0 ? 22 : 16;
      const top = ax === 0 ? -24 : -30;
      ctx.beginPath();
      ctx.moveTo(ax - rw, baseY);
      ctx.lineTo(ax - rw, top);
      ctx.arc(ax, top, rw, Math.PI, Math.PI * 2);
      ctx.lineTo(ax + rw, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Main Gothic cathedral nave & stepped buttress shoulders
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-138, -198, 276, 132);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(14, -198, 124, 132);

  // Clustered soaring pipe-organ cathedral spire towers
  const spires = [
    { x: -116, w: 30, top: -252 },
    { x: -78, w: 32, top: -294 },
    { x: -34, w: 34, top: -244 },
    { x: 16, w: 36, top: -272 },
    { x: 64, w: 34, top: -328 }, // Tallest iron-crowned beacon spire
    { x: 108, w: 30, top: -258 },
  ];
  for (const s of spires) {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(s.x - s.w / 2, s.top + 38, s.w + 1, -68 - (s.top + 38));
    ctx.beginPath();
    ctx.moveTo(s.x - s.w * 0.56, s.top + 40);
    ctx.lineTo(s.x, s.top);
    ctx.lineTo(s.x + s.w * 0.56, s.top + 40);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(s.x + s.w * 0.1, s.top + 38, s.w * 0.4 + 1, -68 - (s.top + 38));
    ctx.beginPath();
    ctx.moveTo(s.x, s.top);
    ctx.lineTo(s.x + s.w * 0.56, s.top + 40);
    ctx.lineTo(s.x + 2, s.top + 40);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(s.x - s.w * 0.54, s.top + 40);
    ctx.lineTo(s.x, s.top);
    ctx.stroke();
  }

  // Hollow flying buttresses flanking the central nave
  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-182, -138);
  ctx.quadraticCurveTo(-158, -196, -132, -206);
  ctx.moveTo(182, -138);
  ctx.quadraticCurveTo(158, -196, 132, -206);
  ctx.stroke();

  // Iconic hollow Gothic rose-window & tall lancet sky cutouts
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.arc(-8, -138, 28, 0, Math.PI * 2);
    ctx.fill();
    for (const lx of [-86, 64]) {
      ctx.beginPath();
      ctx.moveTo(lx - 6, -98);
      ctx.lineTo(lx - 6, -162);
      ctx.lineTo(lx, -176);
      ctx.lineTo(lx + 6, -162);
      ctx.lineTo(lx + 6, -98);
      ctx.closePath();
      ctx.fill();
    }
  });
  // Delicate rose-window masonry spokes inside the circular cutout
  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(-8 + Math.cos(a) * 28, -138 + Math.sin(a) * 28);
    ctx.lineTo(-8 - Math.cos(a) * 28, -138 - Math.sin(a) * 28);
    ctx.stroke();
  }
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.arc(-8, -138, 6, 0, Math.PI * 2);
  ctx.fill();

  // Tall beacon finial above the dominant spire
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(62, -342, 4, 20);
}

// ---------------------------------------------------------------------------
// 46. NORTHERN TAIGA — Nordic Stave Stone-and-Timber Citadel & Runestone Arch
// ---------------------------------------------------------------------------
function drawNorthernTaigaMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Grounded stepped carved-stone plinth across the horizon ridge
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-194, -10, 388, baseY + 10);
  ctx.fillRect(-144, -34, 288, 26);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(12, -10, 182, baseY + 10);
  ctx.fillRect(12, -34, 132, 26);

  // Flanking angular carved runestone pylons with brass tension collars
  for (const px of [-174, 174]) {
    const isRight = px > 0;
    ctx.fillStyle = isRight ? p.shadeFill : p.mainFill;
    ctx.beginPath();
    ctx.moveTo(px - 26, -10);
    ctx.lineTo(px - 18, -172);
    ctx.lineTo(px, -214);
    ctx.lineTo(px + 18, -172);
    ctx.lineTo(px + 26, -10);
    ctx.closePath();
    ctx.fill();

    // Vertical slit runic cutout inside each stone pylon
    withCutout(ctx, () => {
      ctx.fillRect(px - 3.5, -148, 7, 84);
    });

    // Riveted brass collar bands across the stone monolith
    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 2.6;
    for (const [by, hw] of [
      [-64, 23],
      [-126, 20],
      [-172, 18],
    ]) {
      ctx.beginPath();
      ctx.moveTo(px - hw, by);
      ctx.lineTo(px + hw, by);
      ctx.stroke();
    }
  }

  // Carved stone runestone sanctuary arch framing the central stave keep
  const kx = 10;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.arc(kx, -162, 134, Math.PI, 0);
  ctx.lineTo(144, -34);
  ctx.lineTo(116, -34);
  ctx.lineTo(116, -162);
  ctx.arc(kx, -162, 106, 0, Math.PI, true);
  ctx.lineTo(-96, -34);
  ctx.lineTo(-124, -34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.arc(kx, -162, 134, -Math.PI * 0.45, 0);
  ctx.lineTo(144, -34);
  ctx.lineTo(116, -34);
  ctx.lineTo(116, -162);
  ctx.arc(kx, -162, 106, 0, -Math.PI * 0.45, true);
  ctx.closePath();
  ctx.fill();

  // Monumental Stepped Nordic Stave Stone Keep centered beneath the great arch
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(kx - 78, -118, 156, 86);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(kx + 8, -118, 70, 86);

  // Tiered steep-pitched Nordic stone-trimmed stave gable roofs
  const gables = [
    { hw: 92, base: -118, peak: -176 },
    { hw: 66, base: -168, peak: -226 },
    { hw: 42, base: -214, peak: -272 },
  ];
  for (const g of gables) {
    ctx.fillStyle = p.mainFill;
    ctx.fillRect(kx - g.hw * 0.68, g.base, g.hw * 1.36, 18);
    ctx.beginPath();
    ctx.moveTo(kx - g.hw, g.base);
    ctx.lineTo(kx, g.peak);
    ctx.lineTo(kx + g.hw, g.base);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(kx, g.peak);
    ctx.lineTo(kx + g.hw, g.base);
    ctx.lineTo(kx + 2, g.base);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(kx - g.hw, g.base);
    ctx.lineTo(kx, g.peak);
    ctx.stroke();
  }

  // Towering central stave spire finial rising cleanly through the arch keystone
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(kx - 14, -314, 28, 46);
  ctx.beginPath();
  ctx.moveTo(kx - 16, -314);
  ctx.lineTo(kx, -346);
  ctx.lineTo(kx + 16, -314);
  ctx.closePath();
  ctx.fill();

  // High vaulted runestone hall portal & lancet gallery cutouts
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(kx - 18, -34);
    ctx.lineTo(kx - 18, -82);
    ctx.arc(kx, -82, 18, Math.PI, Math.PI * 2);
    ctx.lineTo(kx + 18, -34);
    ctx.closePath();
    ctx.fill();

    for (const wx of [kx - 48, kx + 48]) {
      ctx.fillRect(wx - 6, -98, 12, 34);
    }
  });

  // Sunlit pedestal cornice line
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-144, -34);
  ctx.lineTo(20, -34);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 47. BIOLUMINESCENT BAY — Sculpted Stone & Brass Astrolabe-Dome Lighthouse
// ---------------------------------------------------------------------------
function drawBioluminescentBayMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Broad heavy stone breakwater pier anchored into the horizon bay
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-228, baseY);
  ctx.lineTo(-206, -54);
  ctx.lineTo(206, -54);
  ctx.lineTo(228, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(28, -54);
  ctx.lineTo(206, -54);
  ctx.lineTo(228, baseY);
  ctx.lineTo(28, baseY);
  ctx.closePath();
  ctx.fill();

  // Three vaulted harbor tide-arches carved cleanly through the masonry pier
  withCutout(ctx, () => {
    for (const ax of [-124, 0, 124]) {
      const rw = ax === 0 ? 32 : 24;
      const top = ax === 0 ? -4 : -8;
      ctx.beginPath();
      ctx.moveTo(ax - rw, baseY);
      ctx.lineTo(ax - rw, top);
      ctx.arc(ax, top, rw, Math.PI, Math.PI * 2);
      ctx.lineTo(ax + rw, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Flanking masonry mooring bollards along the breakwater deck
  for (const bx of [-168, 168]) {
    ctx.fillStyle = bx > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(bx - 16, -92, 32, 38);
    ctx.fillRect(bx - 20, -98, 40, 8);
  }

  // Tapered carved-stone Lighthouse tower rising from the pier
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-64, -54);
  ctx.lineTo(-42, -196);
  ctx.lineTo(42, -196);
  ctx.lineTo(64, -54);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(8, -196);
  ctx.lineTo(42, -196);
  ctx.lineTo(64, -54);
  ctx.lineTo(12, -54);
  ctx.closePath();
  ctx.fill();

  // Concentric riveted brass tension rings encircling the stone shaft
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.8;
  for (const [ry, hw] of [
    [-92, 58],
    [-132, 52],
    [-170, 46],
    [-196, 56],
  ]) {
    ctx.beginPath();
    ctx.moveTo(-hw, ry);
    ctx.lineTo(hw, ry);
    ctx.stroke();
  }

  // Sweeping concentric forged brass astrolabe meridian rings behind the dome
  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, -218, 108, Math.PI * 0.96, Math.PI * 2.04);
  ctx.stroke();
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, -218, 118, 30, -0.18, 0, Math.PI * 2);
  ctx.stroke();

  // Ribbed brass gallery collar & broad lantern dome
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-58, -204, 116, 12);
  ctx.fillRect(-46, -242, 92, 38);
  withCutout(ctx, () => {
    for (const wx of [-26, 0, 26]) {
      ctx.beginPath();
      ctx.moveTo(wx - 7, -206);
      ctx.lineTo(wx - 7, -230);
      ctx.arc(wx, -230, 7, Math.PI, Math.PI * 2);
      ctx.lineTo(wx + 7, -206);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Broad scalloped riveted brass dome cupola
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-54, -242);
  ctx.bezierCurveTo(-56, -296, 56, -296, 54, -242);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(6, -282);
  ctx.bezierCurveTo(38, -280, 55, -264, 54, -242);
  ctx.lineTo(6, -242);
  ctx.closePath();
  ctx.fill();

  // Tall sculpted compass-needle finial peaking smoothly in upper sky
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-3.5, -334, 7, 56);
  ctx.beginPath();
  ctx.moveTo(0, -324);
  ctx.lineTo(-10, -304);
  ctx.lineTo(10, -304);
  ctx.closePath();
  ctx.fill();

  // Sunlit western lighthouse & dome rib rims
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-226, baseY);
  ctx.lineTo(-206, -54);
  ctx.moveTo(-64, -54);
  ctx.lineTo(-42, -196);
  ctx.moveTo(-50, -242);
  ctx.bezierCurveTo(-50, -290, 12, -292, 16, -286);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 48. CRYSTAL TUNDRA — Sculpted Stone & Brass Prism Citadel & Meridian Ring
// ---------------------------------------------------------------------------
function drawCrystalTundraMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Sweeping riveted brass meridian calibration ring rising behind the citadel
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -176, 146, Math.PI * 0.94, Math.PI * 2.06);
  ctx.stroke();
  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 2.5;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI + (Math.PI * i) / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 138, -176 + Math.sin(a) * 138);
    ctx.lineTo(Math.cos(a) * 156, -176 + Math.sin(a) * 156);
    ctx.stroke();
  }

  // Stepped chamfered masonry bastion fortress plinth
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-214, baseY);
  ctx.lineTo(-194, -46);
  ctx.lineTo(194, -46);
  ctx.lineTo(214, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(20, -46);
  ctx.lineTo(194, -46);
  ctx.lineTo(214, baseY);
  ctx.lineTo(20, baseY);
  ctx.closePath();
  ctx.fill();

  // Carved stone prism tower helper (architectural spires with brass bands & lancets)
  const drawPrismTower = (
    cx: number,
    hw: number,
    wallTop: number,
    tipY: number,
    hasLancet: boolean
  ) => {
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(cx - hw, -46);
    ctx.lineTo(cx - hw * 0.86, wallTop);
    ctx.lineTo(cx, tipY);
    ctx.lineTo(cx + hw * 0.86, wallTop);
    ctx.lineTo(cx + hw, -46);
    ctx.closePath();
    ctx.fill();

    // Right chamfered shadow masonry facet
    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(cx, tipY);
    ctx.lineTo(cx + hw * 0.86, wallTop);
    ctx.lineTo(cx + hw, -46);
    ctx.lineTo(cx + 2, -46);
    ctx.closePath();
    ctx.fill();

    // Recessed horizontal brass tension collar bands
    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.9, wallTop);
    ctx.lineTo(cx + hw * 0.9, wallTop);
    const midY = (-46 + wallTop) * 0.5;
    ctx.moveTo(cx - hw * 0.94, midY);
    ctx.lineTo(cx + hw * 0.94, midY);
    ctx.stroke();

    // Sunlit left bevel edge
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - hw, -46);
    ctx.lineTo(cx - hw * 0.86, wallTop);
    ctx.lineTo(cx, tipY);
    ctx.stroke();

    if (hasLancet) {
      withCutout(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(cx - hw * 0.24, midY + 24);
        ctx.lineTo(cx - hw * 0.24, wallTop + 28);
        ctx.lineTo(cx, wallTop + 14);
        ctx.lineTo(cx + hw * 0.24, wallTop + 28);
        ctx.lineTo(cx + hw * 0.24, midY + 24);
        ctx.closePath();
        ctx.fill();
      });
    }
  };

  // Balanced architectural cluster of cut-stone & brass prism towers
  drawPrismTower(-154, 28, -138, -186, false);
  drawPrismTower(154, 28, -138, -186, false);
  drawPrismTower(-92, 34, -186, -248, true);
  drawPrismTower(92, 34, -186, -248, true);
  // Central sovereign prism observatory tower
  drawPrismTower(0, 48, -242, -326, true);

  // Brass observatory finial needle crowning the central tower
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-2.5, -340, 5, 20);
  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -326, 7, 0, Math.PI * 2);
  ctx.stroke();

  // Arched fortress gateway cutout centered in the bastion plinth
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-26, baseY);
    ctx.lineTo(-26, -8);
    ctx.arc(0, -8, 26, Math.PI, Math.PI * 2);
    ctx.lineTo(26, baseY);
    ctx.closePath();
    ctx.fill();
    for (const gx of [-114, 114]) {
      ctx.fillRect(gx - 8, -22, 16, 26);
    }
  });
}

// ---------------------------------------------------------------------------
// BONUS 1. GOTHIC LANTERN ABBEY — Pierced Stone Belfry, Flying Buttresses & Pinnacles
// ---------------------------------------------------------------------------
function drawAngelStatueMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Heavy stepped limestone abbey plinth & cloister arcade wings
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-196, -12, 392, baseY + 12);
  ctx.fillRect(-176, -118, 352, 108);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(14, -12, 182, baseY + 12);
  ctx.fillRect(14, -118, 162, 108);

  // Outer pinnacle buttress piers with steep stone spirelets
  for (const sign of [-1, 1] as const) {
    const bx = sign * 168;
    ctx.fillStyle = sign > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(bx - 18, -172, 36, 160);
    ctx.beginPath();
    ctx.moveTo(bx - 21, -172);
    ctx.lineTo(bx, -238);
    ctx.lineTo(bx + 21, -172);
    ctx.closePath();
    ctx.fill();

    // Solid carved flying buttress stone flyers linking outer piers to central lantern tower
    ctx.beginPath();
    ctx.moveTo(sign * 150, -148);
    ctx.lineTo(sign * 74, -196);
    ctx.lineTo(sign * 74, -176);
    ctx.lineTo(sign * 150, -126);
    ctx.closePath();
    ctx.fill();
  }

  // Towering central octagonal Gothic lantern tower & belfry stages
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-76, -216, 152, 206);
  ctx.fillRect(-52, -268, 104, 56);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(12, -216, 64, 206);
  ctx.fillRect(10, -268, 42, 56);

  // Flanking corner turret pinnacles around belfry stage
  for (const tx of [-68, 68]) {
    ctx.fillStyle = tx > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(tx - 9, -252, 18, 38);
    ctx.beginPath();
    ctx.moveTo(tx - 12, -252);
    ctx.lineTo(tx, -292);
    ctx.lineTo(tx + 12, -252);
    ctx.closePath();
    ctx.fill();
  }

  // Soaring faceted stone Gothic spire peaking at -344
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-48, -268);
  ctx.lineTo(0, -344);
  ctx.lineTo(48, -268);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(0, -344);
  ctx.lineTo(48, -268);
  ctx.lineTo(6, -268);
  ctx.closePath();
  ctx.fill();

  // Pierced pointed Gothic lancets & cloister arcade sky cutouts
  withCutout(ctx, () => {
    for (const ax of [-124, -84, 0, 84, 124]) {
      const hw = ax === 0 ? 22 : 13;
      const top = ax === 0 ? -74 : -56;
      ctx.beginPath();
      ctx.moveTo(ax - hw, baseY);
      ctx.lineTo(ax - hw, top);
      ctx.quadraticCurveTo(ax, top - 28, ax + hw, top);
      ctx.lineTo(ax + hw, baseY);
      ctx.closePath();
      ctx.fill();
    }
    for (const lx of [-26, 0, 26]) {
      ctx.beginPath();
      ctx.moveTo(lx - 8, -142);
      ctx.lineTo(lx - 8, -192);
      ctx.quadraticCurveTo(lx, -208, lx + 8, -192);
      ctx.lineTo(lx + 8, -142);
      ctx.closePath();
      ctx.fill();
    }
    for (const lx of [-18, 18]) {
      ctx.beginPath();
      ctx.moveTo(lx - 7, -224);
      ctx.lineTo(lx - 7, -250);
      ctx.quadraticCurveTo(lx, -262, lx + 7, -250);
      ctx.lineTo(lx + 7, -224);
      ctx.closePath();
      ctx.fill();
    }
  });

  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-48, -268);
  ctx.lineTo(0, -344);
  ctx.moveTo(-76, -216);
  ctx.lineTo(14, -216);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// BONUS 2. TRIUMPHAL ARCH & VICTORY COLUMN — Triple-Bay Marble Gate & Column
// ---------------------------------------------------------------------------
function drawEmperorStatueMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Monumental stepped marble esplanade plinth
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-206, -12, 412, baseY + 12);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(16, -12, 190, baseY + 12);

  // Grand Triple-Bay Roman Marble Triumphal Arch anchored left-center
  const ax = -42;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(ax - 142, -198, 284, 188);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(ax + 12, -198, 130, 188);

  // Stepped attic entablature & projecting cornice ledges
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(ax - 152, -212, 304, 16);
  ctx.fillRect(ax - 134, -254, 268, 42);
  ctx.fillRect(ax - 144, -266, 288, 14);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(ax + 12, -254, 122, 56);

  // Four engaged Corinthian pilasters rising along the arch piers
  for (const px of [ax - 128, ax - 54, ax + 54, ax + 128]) {
    ctx.fillStyle = px > ax + 10 ? p.shadeFill : p.mainFill;
    ctx.fillRect(px - 8, -198, 16, 188);
    ctx.fillRect(px - 11, -204, 22, 8);
  }

  // Carved marble reliefs & central coffered portal arches cut cleanly to the sky
  withCutout(ctx, () => {
    // Grand central vault
    ctx.beginPath();
    ctx.moveTo(ax - 36, baseY);
    ctx.lineTo(ax - 36, -118);
    ctx.arc(ax, -118, 36, Math.PI, Math.PI * 2);
    ctx.lineTo(ax + 36, baseY);
    ctx.closePath();
    ctx.fill();

    // Flanking side triumphal arches
    for (const sx of [ax - 92, ax + 92]) {
      ctx.beginPath();
      ctx.moveTo(sx - 20, baseY);
      ctx.lineTo(sx - 20, -78);
      ctx.arc(sx, -78, 20, Math.PI, Math.PI * 2);
      ctx.lineTo(sx + 20, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Soaring Fluted Trajan Victory Column flanking on the right
  const cx = 148;
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(cx - 28, -56, 56, 46);
  ctx.fillRect(cx - 18, -284, 36, 228);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(cx + 2, -284, 16, 274);
  // Doric abacus capital & stepped stone finial pedestal
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(cx - 26, -298, 52, 16);
  ctx.fillRect(cx - 16, -320, 32, 22);
  ctx.beginPath();
  ctx.moveTo(cx - 18, -320);
  ctx.lineTo(cx, -346);
  ctx.lineTo(cx + 18, -320);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = p.rimFill;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(ax - 152, -212);
  ctx.lineTo(ax + 40, -212);
  ctx.moveTo(ax - 144, -266);
  ctx.lineTo(ax + 40, -266);
  ctx.moveTo(cx - 18, -284);
  ctx.lineTo(cx - 18, -56);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// BONUS 3. ISHTAR CITADEL GATE — Battered Stone Fortress Gate & Twin Towers
// ---------------------------------------------------------------------------
function drawLionStatueMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Flanking lower terraced citadel curtain walls with stepped battlements
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-218, -124, 436, 124 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(36, -124, 182, 124 + baseY);
  for (let mx = -210; mx <= 210; mx += 22) {
    if (Math.abs(mx) < 130) continue;
    ctx.fillStyle = mx > 36 ? p.shadeFill : p.mainFill;
    ctx.fillRect(mx - 6, -140, 12, 18);
  }

  // Twin massive battered Assyrian gatehouse pylons framing the central portal
  for (const sign of [-1, 1] as const) {
    const tx = sign * 96;
    ctx.fillStyle = sign > 0 ? p.shadeFill : p.mainFill;
    ctx.beginPath();
    ctx.moveTo(tx - 52, baseY);
    ctx.lineTo(tx - 42, -266);
    ctx.lineTo(tx + 42, -266);
    ctx.lineTo(tx + 52, baseY);
    ctx.closePath();
    ctx.fill();

    // Recessed right shadow facet on left tower too
    if (sign < 0) {
      ctx.fillStyle = p.shadeFill;
      ctx.beginPath();
      ctx.moveTo(tx + 10, -266);
      ctx.lineTo(tx + 42, -266);
      ctx.lineTo(tx + 52, baseY);
      ctx.lineTo(tx + 12, baseY);
      ctx.closePath();
      ctx.fill();
    }

    // Stepped Assyrian crow-stepped merlon battlements crowning each tower
    ctx.fillStyle = sign > 0 ? p.shadeFill : p.mainFill;
    for (const mx of [-32, -10, 12, 34]) {
      ctx.fillRect(tx + mx - 7, -280, 14, 16);
      ctx.fillRect(tx + mx - 4, -290, 8, 10);
    }

    // High slit embrasures cut cleanly through
    withCutout(ctx, () => {
      for (const wy of [-224, -172]) {
        ctx.fillRect(tx - 5, wy, 10, 26);
      }
    });

    ctx.fillStyle = p.rimFill;
    ctx.fillRect(tx - 44, -266, 88, 3.5);
  }

  // Central vaulted Ishtar archway block & stepped upper gate parapet
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-58, -234, 116, 234 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(10, -234, 48, 234 + baseY);
  for (let mx = -44; mx <= 44; mx += 22) {
    ctx.fillStyle = mx > 10 ? p.shadeFill : p.mainFill;
    ctx.fillRect(mx - 6, -248, 12, 16);
  }

  // Deep monumental semicircular citadel archway cut cleanly to the sky
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-36, baseY);
    ctx.lineTo(-36, -128);
    ctx.arc(0, -128, 36, Math.PI, Math.PI * 2);
    ctx.lineTo(36, baseY);
    ctx.closePath();
    ctx.fill();
  });

  // Flanking outer fortified bastion watch-turrets
  for (const bx of [-186, 186]) {
    ctx.fillStyle = bx > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(bx - 22, -196, 44, 74);
    for (const mx of [-14, 0, 14]) {
      ctx.fillRect(bx + mx - 5, -210, 10, 16);
    }
  }
}

// ---------------------------------------------------------------------------
// BONUS 4. STONE DRUM PAGODA — Octagonal Carved Stone Pagoda & Twin Gatehouses
// ---------------------------------------------------------------------------
function drawDragonStatueMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Monumental stepped octagonal masonry terrace dais
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-204, -14, 408, baseY + 14);
  ctx.fillRect(-156, -44, 312, 32);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(14, -14, 190, baseY + 14);
  ctx.fillRect(14, -44, 142, 32);

  // Flanking carved stone temple gatehouse pavilions
  for (const gx of [-152, 152]) {
    ctx.fillStyle = gx > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(gx - 30, -132, 60, 90);
    ctx.beginPath();
    ctx.moveTo(gx - 42, -132);
    ctx.quadraticCurveTo(gx - 18, -142, gx, -166);
    ctx.quadraticCurveTo(gx + 18, -142, gx + 42, -132);
    ctx.closePath();
    ctx.fill();
    withCutout(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(gx - 12, -44);
      ctx.lineTo(gx - 12, -92);
      ctx.arc(gx, -92, 12, Math.PI, Math.PI * 2);
      ctx.lineTo(gx + 12, -44);
      ctx.closePath();
      ctx.fill();
    });
  }

  // Nine-tiered soaring octagonal carved-stone Drum Pagoda
  let curY = -44;
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const bodyHW = 68 - t * 34;
    const tierH = 31 - t * 7;
    const eaveHW = bodyHW + 18 - t * 6;

    ctx.fillStyle = p.mainFill;
    ctx.fillRect(-bodyHW, curY - tierH, bodyHW * 2, tierH + 2);
    ctx.fillStyle = p.shadeFill;
    ctx.fillRect(bodyHW * 0.24, curY - tierH, bodyHW * 0.76, tierH + 2);

    // Sculpted upturned stone cornice eaves on each tier
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(-eaveHW, curY - tierH - 4);
    ctx.lineTo(-bodyHW - 2, curY - tierH - 11);
    ctx.lineTo(bodyHW + 2, curY - tierH - 11);
    ctx.lineTo(eaveHW, curY - tierH - 4);
    ctx.lineTo(bodyHW, curY - tierH + 2);
    ctx.lineTo(-bodyHW, curY - tierH + 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.rimFill;
    ctx.fillRect(-bodyHW, curY - tierH - 11, bodyHW * 1.4, 2.5);

    if (i < 4) {
      withCutout(ctx, () => {
        ctx.fillRect(-7, curY - tierH * 0.72, 14, tierH * 0.56);
      });
    }
    curY -= tierH + 6;
  }

  // Soaring carved stone pagoda spire finial
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-14, curY);
  ctx.lineTo(0, -346);
  ctx.lineTo(14, curY);
  ctx.closePath();
  ctx.fill();

  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-24, baseY);
    ctx.lineTo(-24, -4);
    ctx.arc(0, -4, 24, Math.PI, Math.PI * 2);
    ctx.lineTo(24, baseY);
    ctx.closePath();
    ctx.fill();
  });
}

// ---------------------------------------------------------------------------
// BONUS 5. IMPERIAL VIADUCT KEEP — Grand Masonry Viaduct & Clocktower Keep
// ---------------------------------------------------------------------------
function drawSteampunkMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Monumental two-tier Roman/Victorian stone viaduct sweeping behind the keep
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-224, -124, 448, 124 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(46, -124, 178, 124 + baseY);

  // Crenellated viaduct parapet deck
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-228, -134, 456, 12);
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-228, -134, 456, 3.5);

  // Vaulted stone viaduct arches cut cleanly to the sky
  withCutout(ctx, () => {
    for (const ax of [-182, -122, -62, 62, 122, 182]) {
      ctx.beginPath();
      ctx.moveTo(ax - 20, baseY);
      ctx.lineTo(ax - 20, -68);
      ctx.arc(ax, -68, 20, Math.PI, Math.PI * 2);
      ctx.lineTo(ax + 20, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Flanking corner turret bartizans anchoring the viaduct span
  for (const bx of [-204, 204]) {
    ctx.fillStyle = bx > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(bx - 22, -198, 44, 68);
    ctx.beginPath();
    ctx.moveTo(bx - 26, -198);
    ctx.lineTo(bx, -238);
    ctx.lineTo(bx + 26, -198);
    ctx.closePath();
    ctx.fill();
  }

  // Towering central Imperial Stone Clocktower Keep rising to -342
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-48, -242, 96, 242 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(10, -242, 38, 242 + baseY);

  // Corner spirelets & grand steep-pitched stone pyramidal spire
  for (const px of [-44, 44]) {
    ctx.fillStyle = px > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(px - 8, -264, 16, 24);
    ctx.beginPath();
    ctx.moveTo(px - 10, -264);
    ctx.lineTo(px, -294);
    ctx.lineTo(px + 10, -264);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-52, -250, 104, 12);
  ctx.beginPath();
  ctx.moveTo(-42, -250);
  ctx.lineTo(0, -342);
  ctx.lineTo(42, -250);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(0, -342);
  ctx.lineTo(42, -250);
  ctx.lineTo(4, -250);
  ctx.closePath();
  ctx.fill();

  // Open circular clock-dial cutout & keep gateway arch
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.arc(0, -196, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-22, baseY);
    ctx.lineTo(-22, -48);
    ctx.arc(0, -48, 22, Math.PI, Math.PI * 2);
    ctx.lineTo(22, baseY);
    ctx.closePath();
    ctx.fill();
  });
  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, -196);
  ctx.lineTo(0, -214);
  ctx.moveTo(0, -196);
  ctx.lineTo(14, -192);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// BONUS 6. KARNAK PYLON SUN TEMPLE — Monumental Battered Pylons & Obelisks
// ---------------------------------------------------------------------------
function drawPhoenixStatueMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Broad stepped sandstone hypostyle terrace plinth
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-208, -14, 416, baseY + 14);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(18, -14, 190, baseY + 14);

  // Twin colossal battered sandstone temple pylons flanking a central sun-portal
  for (const sign of [-1, 1] as const) {
    const px = sign * 96;
    ctx.fillStyle = sign > 0 ? p.shadeFill : p.mainFill;
    ctx.beginPath();
    ctx.moveTo(px - 68, baseY);
    ctx.lineTo(px - 52, -206);
    ctx.lineTo(px + 52, -206);
    ctx.lineTo(px + 68, baseY);
    ctx.closePath();
    ctx.fill();

    // Projecting cavetto cornice crown
    ctx.fillRect(px - 58, -218, 116, 14);
    ctx.fillStyle = p.rimFill;
    ctx.fillRect(px - 58, -218, 116, 3.5);

    // Tall vertical pylon relief slits
    withCutout(ctx, () => {
      for (const sx of [-20, 20]) {
        ctx.fillRect(px + sx - 4, -172, 8, 92);
      }
    });
  }

  // Towering twin granite obelisks rising majestically behind the temple pylons
  for (const sign of [-1, 1] as const) {
    const ox = sign * 158;
    ctx.fillStyle = p.mainFill;
    ctx.beginPath();
    ctx.moveTo(ox - 20, -14);
    ctx.lineTo(ox - 12, -296);
    ctx.lineTo(ox, -338);
    ctx.lineTo(ox + 12, -296);
    ctx.lineTo(ox + 20, -14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.shadeFill;
    ctx.beginPath();
    ctx.moveTo(ox, -338);
    ctx.lineTo(ox + 12, -296);
    ctx.lineTo(ox + 20, -14);
    ctx.lineTo(ox + 2, -14);
    ctx.closePath();
    ctx.fill();
  }

  // Central sun-lintel portal & open colonnaded court between the twin pylons
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-46, -162, 92, 24);
  ctx.fillRect(-38, -228, 76, 68);
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-26, baseY);
    ctx.lineTo(-26, -138);
    ctx.lineTo(26, -138);
    ctx.lineTo(26, baseY);
    ctx.closePath();
    ctx.fill();
    // Carved solar disk oculus above the central sun-gate
    ctx.beginPath();
    ctx.arc(0, -194, 18, 0, Math.PI * 2);
    ctx.fill();
  });
}

// ---------------------------------------------------------------------------
// BONUS 7. MARBLE THOLOS & PROPYLAEA — Circular Doric Sanctuary & Colonnade
// ---------------------------------------------------------------------------
function drawGreekGoddessMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Monumental three-stepped marble Acropolis stylobate podium
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-212, -12, 424, baseY + 12);
  ctx.fillRect(-194, -30, 388, 20);
  ctx.fillRect(-176, -48, 352, 20);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(16, -12, 196, baseY + 12);
  ctx.fillRect(16, -30, 178, 20);
  ctx.fillRect(16, -48, 160, 20);

  // Flanking Doric temple propylaea portico wings left & right
  for (const sign of [-1, 1] as const) {
    const wx = sign * 138;
    ctx.fillStyle = sign > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(wx - 42, -162, 84, 16); // entablature
    ctx.beginPath();
    ctx.moveTo(wx - 48, -162);
    ctx.lineTo(wx, -196);
    ctx.lineTo(wx + 48, -162);
    ctx.closePath();
    ctx.fill();

    // Three fluted Doric columns per portico wing (clean open sky between columns!)
    for (const cx of [-28, 0, 28]) {
      ctx.beginPath();
      ctx.moveTo(wx + cx - 7.5, -48);
      ctx.lineTo(wx + cx - 6, -146);
      ctx.lineTo(wx + cx + 6, -146);
      ctx.lineTo(wx + cx + 7.5, -48);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(wx + cx - 9, -152, 18, 6);
    }
  }

  // Grand central circular Marble Tholos Sanctuary rising high above the wings
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(-62, -214, 124, 168); // recessed circular cella drum

  // Six tall fluted Corinthian/Doric marble columns encircling the Tholos
  for (const cx of [-74, -46, -16, 16, 46, 74]) {
    ctx.fillStyle = cx > 10 ? p.shadeFill : p.mainFill;
    ctx.beginPath();
    ctx.moveTo(cx - 8.5, -48);
    ctx.lineTo(cx - 7, -214);
    ctx.lineTo(cx + 7, -214);
    ctx.lineTo(cx + 8.5, -48);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 10, -220, 20, 7);
  }

  // Monumental entablature drum, stepped marble dome cupola & crowning acroterion finial
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-88, -242, 176, 24);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(10, -242, 78, 24);

  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-82, -242);
  ctx.bezierCurveTo(-80, -304, -36, -322, 0, -324);
  ctx.bezierCurveTo(36, -322, 80, -304, 82, -242);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(4, -324);
  ctx.bezierCurveTo(38, -322, 80, -304, 82, -242);
  ctx.lineTo(4, -242);
  ctx.closePath();
  ctx.fill();

  // Carved marble tripod/torch finial (zero glow) peaking cleanly at -346
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-8, -334, 16, 12);
  ctx.beginPath();
  ctx.moveTo(-5, -334);
  ctx.lineTo(0, -348);
  ctx.lineTo(5, -334);
  ctx.closePath();
  ctx.fill();

  // Crisp sunlit marble cornice ledges
  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-88, -242, 104, 3.5);
  ctx.fillRect(-176, -48, 196, 3);
}

// ---------------------------------------------------------------------------
// BONUS 8. GRAND CATHEDRAL — Twin-Tower Gothic Facade, Rose Window & Buttresses
// ---------------------------------------------------------------------------
function drawCathedralMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Outer flying buttress piers supporting the cathedral nave
  for (const sign of [-1, 1] as const) {
    ctx.fillStyle = sign > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(sign * 194 - 14, -142, 28, baseY + 142);
    // Pinnacle cap on outer buttress pier
    ctx.beginPath();
    ctx.moveTo(sign * 194 - 16, -142);
    ctx.lineTo(sign * 194, -196);
    ctx.lineTo(sign * 194 + 16, -142);
    ctx.closePath();
    ctx.fill();

    // Twin sweeping flying buttress arch ribs spanning to the bell towers
    ctx.strokeStyle = sign > 0 ? p.shadeFill : p.mainFill;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(sign * 194, -124);
    ctx.quadraticCurveTo(sign * 174, -158, sign * 150, -168);
    ctx.moveTo(sign * 194, -68);
    ctx.quadraticCurveTo(sign * 172, -102, sign * 150, -112);
    ctx.stroke();
  }

  // Broad lower Gothic facade body spanning between the twin bell towers
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-156, -154, 312, baseY + 154);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(14, -154, 142, baseY + 154);

  // Central pointed nave gable & soaring open crossing flèche spire
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-64, -154);
  ctx.lineTo(0, -222);
  ctx.lineTo(64, -154);
  ctx.closePath();
  ctx.fill();

  // Tall needle crossing spire rising cleanly to -352
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(-16, -198);
  ctx.lineTo(-4, -342);
  ctx.lineTo(0, -354);
  ctx.lineTo(4, -342);
  ctx.lineTo(16, -198);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-11, -322, 22, 3.5);
  ctx.fillRect(-2, -356, 4, 22);

  // Twin soaring Gothic west bell towers with stepped gables & slender spires
  for (const sign of [-1, 1] as const) {
    const tx = sign * 108;
    ctx.fillStyle = sign > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(tx - 48, -264, 96, 114);
    // Stepped corner pinnacles
    for (const px of [tx - 42, tx + 42]) {
      ctx.beginPath();
      ctx.moveTo(px - 8, -264);
      ctx.lineTo(px, -310);
      ctx.lineTo(px + 8, -264);
      ctx.closePath();
      ctx.fill();
    }
    // Central tower spire
    ctx.beginPath();
    ctx.moveTo(tx - 32, -264);
    ctx.lineTo(tx, -326);
    ctx.lineTo(tx + 32, -264);
    ctx.closePath();
    ctx.fill();

    // Crisp vertical buttress ribs & cornice band
    ctx.strokeStyle = p.rimFill;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx - 48, -154);
    ctx.lineTo(tx + 48, -154);
    ctx.moveTo(tx - 48, -206);
    ctx.lineTo(tx + 48, -206);
    ctx.stroke();
  }

  // True transparent sky cutouts: Rose Window, triple Gothic portals & tall lancets
  withCutout(ctx, () => {
    // Iconic central rose window
    ctx.beginPath();
    ctx.arc(0, -108, 34, 0, Math.PI * 2);
    ctx.fill();

    // Triple pointed cathedral portal arches
    for (const [px, pw, ph] of [
      [-64, 20, 56],
      [0, 30, 82],
      [64, 20, 56],
    ]) {
      ctx.beginPath();
      ctx.moveTo(px - pw, baseY);
      ctx.lineTo(px - pw, baseY - ph + 24);
      ctx.quadraticCurveTo(px - pw * 0.5, baseY - ph - 6, px, baseY - ph - 14);
      ctx.quadraticCurveTo(px + pw * 0.5, baseY - ph - 6, px + pw, baseY - ph + 24);
      ctx.lineTo(px + pw, baseY);
      ctx.closePath();
      ctx.fill();
    }

    // Tall paired lancet bell-tower sky openings
    for (const sign of [-1, 1] as const) {
      const tx = sign * 108;
      for (const lx of [tx - 17, tx + 17]) {
        ctx.beginPath();
        ctx.moveTo(lx - 9, -172);
        ctx.lineTo(lx - 9, -238);
        ctx.quadraticCurveTo(lx, -258, lx + 9, -238);
        ctx.lineTo(lx + 9, -172);
        ctx.closePath();
        ctx.fill();
      }
      // Mid-tier tower lancets
      ctx.beginPath();
      ctx.moveTo(tx - 13, -64);
      ctx.lineTo(tx - 13, -132);
      ctx.quadraticCurveTo(tx, -150, tx + 13, -132);
      ctx.lineTo(tx + 13, -64);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Delicate wheel-tracery spokes sculpted inside the hollow rose window
  ctx.strokeStyle = p.mainFill;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -108, 12, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 12, -108 + Math.sin(a) * 12);
    ctx.lineTo(Math.cos(a) * 34, -108 + Math.sin(a) * 34);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// BONUS 9. SUNKEN GOTHIC VIADUCT KEEP — Vaulted Stone Abbey & Triple Spires
// ---------------------------------------------------------------------------
function drawGiantSkeletonMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Heavy terraced stone viaduct arcade anchoring the abbey across the horizon
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-220, -96, 440, 96 + baseY);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(34, -96, 186, 96 + baseY);

  withCutout(ctx, () => {
    for (const ax of [-164, -98, 0, 98, 164]) {
      const rw = ax === 0 ? 28 : 19;
      ctx.beginPath();
      ctx.moveTo(ax - rw, baseY);
      ctx.lineTo(ax - rw, -42);
      ctx.quadraticCurveTo(ax, -74, ax + rw, -42);
      ctx.lineTo(ax + rw, baseY);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Flanking Gothic abbey belfry towers
  for (const sign of [-1, 1] as const) {
    const tx = sign * 124;
    ctx.fillStyle = sign > 0 ? p.shadeFill : p.mainFill;
    ctx.fillRect(tx - 38, -228, 76, 134);
    ctx.fillRect(tx - 44, -236, 88, 10);
    ctx.beginPath();
    ctx.moveTo(tx - 34, -236);
    ctx.lineTo(tx, -304);
    ctx.lineTo(tx + 34, -236);
    ctx.closePath();
    ctx.fill();
    withCutout(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(tx - 11, -138);
      ctx.lineTo(tx - 11, -206);
      ctx.quadraticCurveTo(tx, -222, tx + 11, -206);
      ctx.lineTo(tx + 11, -138);
      ctx.closePath();
      ctx.fill();
    });
  }

  // Dominant central Gothic sanctuary tower & pointed needle spire
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-62, -252, 124, 158);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(8, -252, 54, 158);
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-68, -262, 136, 12);
  ctx.beginPath();
  ctx.moveTo(-48, -262);
  ctx.lineTo(0, -346);
  ctx.lineTo(48, -262);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(0, -346);
  ctx.lineTo(48, -262);
  ctx.lineTo(4, -262);
  ctx.closePath();
  ctx.fill();

  withCutout(ctx, () => {
    for (const lx of [-24, 0, 24]) {
      ctx.beginPath();
      ctx.moveTo(lx - 8, -142);
      ctx.lineTo(lx - 8, -222);
      ctx.quadraticCurveTo(lx, -240, lx + 8, -222);
      ctx.lineTo(lx + 8, -142);
      ctx.closePath();
      ctx.fill();
    }
  });
}

// ---------------------------------------------------------------------------
// BONUS 10. CYCLOPEAN MEGALITH GATE — Battered Monolith Piers & Stepped Ruins
// ---------------------------------------------------------------------------
function drawGiantHandMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Monumental tiered cyclopean stone ruin terrace
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-218, -18, 436, baseY + 18);
  ctx.fillRect(-186, -54, 372, 38);
  ctx.fillRect(-152, -88, 304, 36);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(14, -18, 204, baseY + 18);
  ctx.fillRect(14, -54, 172, 38);
  ctx.fillRect(14, -88, 138, 36);

  // Twin colossal battered monolithic stone gate piers framing a towering sky portal
  for (const sign of [-1, 1] as const) {
    const px = sign * 86;
    ctx.fillStyle = sign > 0 ? p.shadeFill : p.mainFill;
    ctx.beginPath();
    ctx.moveTo(px - 44, -88);
    ctx.lineTo(px - 32, -284);
    ctx.lineTo(px + 32, -284);
    ctx.lineTo(px + 44, -88);
    ctx.closePath();
    ctx.fill();
    if (sign < 0) {
      ctx.fillStyle = p.shadeFill;
      ctx.beginPath();
      ctx.moveTo(px + 8, -284);
      ctx.lineTo(px + 32, -284);
      ctx.lineTo(px + 44, -88);
      ctx.lineTo(px + 10, -88);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Colossal carved megalithic stone lintel & stepped capstone crest bridging the piers
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-132, -314, 264, 32);
  ctx.fillRect(-98, -334, 196, 22);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(12, -314, 120, 32);
  ctx.fillRect(12, -334, 86, 22);

  // Flanking outer ancient megalith pillars
  for (const mx of [-174, 174]) {
    ctx.fillStyle = mx > 0 ? p.shadeFill : p.mainFill;
    ctx.beginPath();
    ctx.moveTo(mx - 20, -54);
    ctx.lineTo(mx - 15, -206);
    ctx.lineTo(mx, -224);
    ctx.lineTo(mx + 15, -206);
    ctx.lineTo(mx + 20, -54);
    ctx.closePath();
    ctx.fill();
  }

  // True monumental stepped portal cutout beneath the lintel
  withCutout(ctx, () => {
    ctx.fillRect(-38, -284, 76, 284 + baseY);
  });

  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-132, -314, 156, 3.5);
  ctx.fillRect(-98, -334, 114, 3);
}

// ---------------------------------------------------------------------------
// BONUS 11. PANTHEON SUNDIAL ROTUNDA — Coffered Masonry Dome & Gnomon Obelisk
// ---------------------------------------------------------------------------
function drawAtlasSphereMonument(ctx: CanvasRenderingContext2D, p: MonumentPalette): void {
  const baseY = 40;

  // Broad stepped marble rotunda podium & classical colonnaded portico
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-208, -14, 416, baseY + 14);
  ctx.fillRect(-172, -46, 344, 34);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(16, -14, 192, baseY + 14);
  ctx.fillRect(16, -46, 156, 34);

  // Grand cylindrical Pantheon rotunda drum
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-142, -168, 284, 124);
  ctx.fillStyle = p.shadeFill;
  ctx.fillRect(24, -168, 118, 124);

  // Three stepped exterior compression rings & soaring coffered Pantheon hemisphere dome
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-148, -178, 296, 12);
  ctx.fillRect(-136, -194, 272, 18);
  ctx.beginPath();
  ctx.moveTo(-124, -194);
  ctx.bezierCurveTo(-118, -278, -56, -304, 0, -306);
  ctx.bezierCurveTo(56, -304, 118, -278, 124, -194);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(10, -306);
  ctx.bezierCurveTo(60, -302, 118, -278, 124, -194);
  ctx.lineTo(10, -194);
  ctx.closePath();
  ctx.fill();

  // Towering carved stone Sundial Gnomon Obelisk rising right-front of the rotunda
  const ox = 158;
  ctx.fillStyle = p.mainFill;
  ctx.beginPath();
  ctx.moveTo(ox - 24, -46);
  ctx.lineTo(ox - 13, -304);
  ctx.lineTo(ox, -342);
  ctx.lineTo(ox + 13, -304);
  ctx.lineTo(ox + 24, -46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.shadeFill;
  ctx.beginPath();
  ctx.moveTo(ox, -342);
  ctx.lineTo(ox + 13, -304);
  ctx.lineTo(ox + 24, -46);
  ctx.lineTo(ox + 2, -46);
  ctx.closePath();
  ctx.fill();

  // Classical triangular Pantheon portico facade & 6 fluted marble columns
  ctx.fillStyle = p.mainFill;
  ctx.fillRect(-86, -158, 172, 18);
  ctx.beginPath();
  ctx.moveTo(-94, -158);
  ctx.lineTo(0, -206);
  ctx.lineTo(94, -158);
  ctx.closePath();
  ctx.fill();

  for (const cx of [-68, -42, -16, 16, 42, 68]) {
    ctx.fillStyle = cx > 12 ? p.shadeFill : p.mainFill;
    ctx.fillRect(cx - 6.5, -140, 13, 96);
    ctx.fillRect(cx - 8.5, -145, 17, 5);
  }

  // Arched rotunda gallery niches & central temple portal cutout
  withCutout(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-14, -46);
    ctx.lineTo(-14, -108);
    ctx.arc(0, -108, 14, Math.PI, Math.PI * 2);
    ctx.lineTo(14, -46);
    ctx.closePath();
    ctx.fill();
    for (const nx of [-114, 114]) {
      ctx.beginPath();
      ctx.moveTo(nx - 10, -76);
      ctx.lineTo(nx - 10, -124);
      ctx.arc(nx, -124, 10, Math.PI, Math.PI * 2);
      ctx.lineTo(nx + 10, -76);
      ctx.closePath();
      ctx.fill();
    }
  });

  ctx.fillStyle = p.rimFill;
  ctx.fillRect(-148, -178, 176, 3);
}

export interface MonumentCelestialLight {
  sunX: number;
  sunY: number;
  sunAlpha: number;
  moonX: number;
  moonY: number;
  moonAlpha: number;
}

export const MONUMENT_STAGE_DURATION_TICKS = 45 * 60; // 2,700 ticks = 45 seconds at 60 FPS
export const MONUMENT_FADE_TICKS = 300; // 5s physical horizon emergence & 5s departure

export function computeLandmarkPresence(
  tick: number,
  worldWidth: number,
  isTitle = false
): {
  centerX: number;
  fade: number;
  opacity: number;
  sinkOffset: number;
  perspectiveScale: number;
  approachHaze: number;
} {
  if (isTitle) {
    return {
      centerX: worldWidth * 0.54 + Math.sin(tick * 0.0016) * 14,
      fade: 1,
      opacity: 1,
      sinkOffset: 0,
      perspectiveScale: 1.02,
      approachHaze: 0.06,
    };
  }
  const phaseTicks =
    ((tick % MONUMENT_STAGE_DURATION_TICKS) + MONUMENT_STAGE_DURATION_TICKS) %
    MONUMENT_STAGE_DURATION_TICKS;
  const u = phaseTicks / MONUMENT_STAGE_DURATION_TICKS;

  // Sub-mountain horizon parallax travel from right horizon to left horizon over 45 seconds
  // Strictly slower than FAR_SCROLL_SPEED (0.28 px/tick): max 720px / 2700 = 0.267 px/tick
  const travelSpan = Math.min(720, Math.max(worldWidth + 330, 560));
  const startX = worldWidth * 0.5 + travelSpan * 0.5;
  const endX = worldWidth * 0.5 - travelSpan * 0.5;
  const centerX = startX + (endX - startX) * u;

  // Physical 3D horizon emergence & recession (NO alpha fading so Sun never bleeds through)
  const transitionSpan = MONUMENT_FADE_TICKS / MONUMENT_STAGE_DURATION_TICKS; // 5s rise, 35s full crest, 5s descent
  const riseIn = smootherstep(u / transitionSpan);
  const riseOut = smootherstep((1 - u) / transitionSpan);
  const elevation = Math.min(riseIn, riseOut);

  const perspectiveScale = 0.64 + 0.4 * elevation;
  const sinkOffset = (1 - elevation) * 290;
  const approachHaze = (1 - elevation) * 0.72;

  return {
    centerX,
    fade: elevation,
    opacity: 1,
    sinkOffset,
    perspectiveScale,
    approachHaze,
  };
}

export function drawColossalLandmark(
  ctx: CanvasRenderingContext2D,
  worldWidth: number,
  tick: number,
  biome: ActiveBiome,
  isTitle = false,
  seed = 0,
  runScore = 0,
  celestial?: MonumentCelestialLight
): void {
  const arch = biome.architecture;
  if (!SUPPORTED_REALMS.has(arch)) return;

  const stage = Math.floor(Math.max(0, tick) / MONUMENT_STAGE_DURATION_TICKS);
  const landmarkId: ColossalLandmarkId = isTitle
    ? arch
    : resolveColossalLandmarkId(stage, seed, arch, runScore);

  const baseY = 555;
  const approxHeight = 356;
  const topY = baseY - approxHeight;

  const { centerX, fade, opacity, sinkOffset, perspectiveScale, approachHaze } =
    computeLandmarkPresence(tick, worldWidth, isTitle);

  if (fade <= 0.002) return;

  const effectiveBaseY = baseY + sinkOffset;

  // Keep height half-sky on every viewport while preserving 3D perspective approach scale
  const scaleX = Math.max(0.84, Math.min(1.12, worldWidth / 390)) * perspectiveScale;
  const scaleY = 1.06 * perspectiveScale;

  // Determine live solar/lunar directional lighting relative to monument position
  let lightDir = -1;
  if (celestial) {
    if (celestial.sunAlpha > 0.12) {
      const dx = celestial.sunX - centerX;
      lightDir = Math.abs(dx) < 38 ? 0 : dx > 0 ? 1 : -1;
    } else if (celestial.moonAlpha > 0.12) {
      const dx = celestial.moonX - centerX;
      lightDir = Math.abs(dx) < 38 ? 0 : dx > 0 ? 1 : -1;
    }
  }
  const lightVecX = lightDir === 0 ? -0.38 : lightDir;
  const hazeBucket = Math.round(approachHaze * 10);
  const dayBucket = Math.round(clamp01(biome.palette.daylight) * 12);

  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const buffer = getOffscreenBuffer(dpr);
  const drawTarget = buffer ? buffer.ctx : ctx;
  const clampedDpr = buffer ? cachedOffDpr : 1;

  if (buffer) {
    const monumentKey = `${landmarkId}|${clampedDpr}|${lightDir}|${hazeBucket}|${dayBucket}|${quantizeRgbKey(biome.palette.top)}|${quantizeRgbKey(biome.palette.mid)}|${quantizeRgbKey(biome.palette.low)}|${quantizeRgbKey(biome.palette.landFar)}|${quantizeRgbKey(biome.palette.landNear)}`;
    if (cachedMonumentKey === monumentKey) {
      // Cache hit: stamp 100% opaque 3D monument in one drawImage call
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(centerX, effectiveBaseY);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(buffer.canvas, -BUFFER_ORIGIN_X, -BUFFER_ORIGIN_Y, BUFFER_W, BUFFER_H);
      ctx.restore();
      return;
    }
    cachedMonumentKey = monumentKey;
    drawTarget.save();
    drawTarget.setTransform(1, 0, 0, 1, 0, 0);
    drawTarget.clearRect(0, 0, buffer.canvas.width, buffer.canvas.height);
    drawTarget.setTransform(clampedDpr, 0, 0, clampedDpr, 0, 0);
    drawTarget.globalCompositeOperation = 'source-over';
    drawTarget.globalAlpha = 1;
    drawTarget.lineCap = 'butt';
    drawTarget.lineJoin = 'miter';
    drawTarget.translate(BUFFER_ORIGIN_X, BUFFER_ORIGIN_Y);
  } else {
    drawTarget.save();
    drawTarget.globalAlpha = opacity;
    drawTarget.translate(centerX, effectiveBaseY);
    drawTarget.scale(scaleX, scaleY);
  }

  const palette = buildOpaquePalette(drawTarget, biome, topY - baseY, 44);

  switch (landmarkId) {
    // Group 1 (1–10)
    case 'pagoda':
      drawChinaPagoda(drawTarget, palette);
      break;
    case 'egypt_pyramids':
      drawEgyptMonument(drawTarget, palette);
      break;
    case 'mayan_aztec':
      drawMayanMonument(drawTarget, palette);
      break;
    case 'greek_temples':
      drawGreekMonument(drawTarget, palette);
      break;
    case 'angkor_jungle':
      drawAngkorMonument(drawTarget, palette);
      break;
    case 'nordic_fjords':
      drawNordicMonument(drawTarget, palette);
      break;
    case 'inca_andes':
      drawIncaMonument(drawTarget, palette);
      break;
    case 'petra_canyons':
      drawPetraMonument(drawTarget, palette);
      break;
    case 'indian_palaces':
      drawIndiaMonument(drawTarget, palette);
      break;
    case 'babylon_gardens':
      drawBabylonMonument(drawTarget, palette);
      break;
    // Group 2 (11–20)
    case 'roman_aqueduct':
      drawRomanMonument(drawTarget, palette);
      break;
    case 'bamboo':
      drawBambooMonument(drawTarget, palette);
      break;
    case 'shrine':
      drawKyotoToriiMonument(drawTarget, palette);
      break;
    case 'lantern_village':
      drawLanternTowerMonument(drawTarget, palette);
      break;
    case 'battleground':
      drawBattlegroundMonument(drawTarget, palette);
      break;
    case 'windmill_meadows':
      drawWindmillMonument(drawTarget, palette);
      break;
    case 'easter_moai':
      drawMoaiMonument(drawTarget, palette);
      break;
    case 'medieval_castle':
      drawCastleMonument(drawTarget, palette);
      break;
    case 'persian_oasis':
      drawPersianMonument(drawTarget, palette);
      break;
    case 'great_wall':
      drawGreatWallMonument(drawTarget, palette);
      break;
    // Group 3 (21–30)
    case 'ocean_ships':
      drawOceanShipsMonument(drawTarget, palette);
      break;
    case 'farmland_crops':
      drawFarmlandMonument(drawTarget, palette);
      break;
    case 'himalayan_monasteries':
      drawHimalayanMonument(drawTarget, palette);
      break;
    case 'bosphorus_domes':
      drawBosphorusMonument(drawTarget, palette);
      break;
    case 'venetian_lagoon':
      drawVenetianMonument(drawTarget, palette);
      break;
    case 'moroccan_kasbah':
      drawMoroccanMonument(drawTarget, palette);
      break;
    case 'polynesian_atoll':
      drawPolynesianMonument(drawTarget, palette);
      break;
    case 'mekong_village':
      drawMekongMonument(drawTarget, palette);
      break;
    case 'swiss_alps':
      drawSwissAlpsMonument(drawTarget, palette);
      break;
    case 'sahara_caravan':
      drawSaharaCaravanMonument(drawTarget, palette);
      break;
    // Group 4 (31–40)
    case 'scottish_highlands':
      drawScottishHighlandsMonument(drawTarget, palette);
      break;
    case 'ocean_dolphins':
      drawOceanWhaleMonument(drawTarget, palette);
      break;
    case 'blank_desert':
      drawGoldenDesertMonument(drawTarget, palette);
      break;
    case 'african_savanna':
      drawSavannaMonument(drawTarget, palette);
      break;
    case 'arctic_glaciers':
      drawArcticIcebergMonument(drawTarget, palette);
      break;
    case 'red_canyon':
      drawRedMesaMonument(drawTarget, palette);
      break;
    case 'misty_swamp':
      drawMistySwampMonument(drawTarget, palette);
      break;
    case 'volcanic_caldera':
      drawVolcanoMonument(drawTarget, palette);
      break;
    case 'bamboo_marsh':
      drawFloodedMarshMonument(drawTarget, palette);
      break;
    case 'autumn_valley':
      drawAutumnValleyMonument(drawTarget, palette);
      break;
    // Group 5 (41–48)
    case 'archipelago':
      drawArchipelagoMonument(drawTarget, palette);
      break;
    case 'cactus_desert':
      drawCactusDesertMonument(drawTarget, palette);
      break;
    case 'salt_flats':
      drawSaltFlatsMonument(drawTarget, palette);
      break;
    case 'redwood_forest':
      drawRedwoodForestMonument(drawTarget, palette);
      break;
    case 'basalt_stacks':
      drawBasaltStacksMonument(drawTarget, palette);
      break;
    case 'northern_taiga':
      drawNorthernTaigaMonument(drawTarget, palette);
      break;
    case 'bioluminescent_bay':
      drawBioluminescentBayMonument(drawTarget, palette);
      break;
    case 'crystal_tundra':
      drawCrystalTundraMonument(drawTarget, palette);
      break;
    // Mixed bonus colossal statues & steampunk citadel
    case 'statue_angel':
      drawAngelStatueMonument(drawTarget, palette);
      break;
    case 'statue_emperor':
      drawEmperorStatueMonument(drawTarget, palette);
      break;
    case 'statue_lion':
      drawLionStatueMonument(drawTarget, palette);
      break;
    case 'statue_dragon':
      drawDragonStatueMonument(drawTarget, palette);
      break;
    case 'statue_steampunk':
      drawSteampunkMonument(drawTarget, palette);
      break;
    case 'statue_phoenix':
      drawPhoenixStatueMonument(drawTarget, palette);
      break;
    case 'statue_greek_goddess':
      drawGreekGoddessMonument(drawTarget, palette);
      break;
    case 'monument_cathedral':
      drawCathedralMonument(drawTarget, palette);
      break;
    case 'monument_giant_skeleton':
      drawGiantSkeletonMonument(drawTarget, palette);
      break;
    case 'statue_giant_hand':
      drawGiantHandMonument(drawTarget, palette);
      break;
    case 'statue_atlas_sphere':
      drawAtlasSphereMonument(drawTarget, palette);
      break;
  }

  drawTarget.restore();

  if (buffer) {
    const targetW = buffer.canvas.width;
    const targetH = buffer.canvas.height;
    const skyTop = parseRgb(biome.palette.top);
    const skyMid = parseRgb(biome.palette.mid);
    const skyLow = parseRgb(biome.palette.low);
    const landFar = parseRgb(biome.palette.landFar);
    const landNear = parseRgb(biome.palette.landNear);
    const celestialCol = parseRgb(biome.celestialTint);
    const daylight = clamp01(biome.palette.daylight);

    const litCol = mixRgb(skyLow, celestialCol, 0.34 + daylight * 0.28);
    const shadowCol = mixRgb(landNear, skyTop, 0.48);
    const bevelHighlightCol = mixRgb(mixRgb(skyLow, celestialCol, 0.5), [255, 250, 240], 0.12 + daylight * 0.16);
    const valleyMistCol = mixRgb(skyLow, landFar, 0.48);
    const farHorizonCol = mixRgb(skyMid, skyLow, 0.52);

    // 1. Pixel-accurate 3D chiseled bevel highlight & shadow depth via scratch offscreen canvas
    if (buffer.bevelCanvas && buffer.bevelCtx) {
      const bCtx = buffer.bevelCtx;
      bCtx.save();
      bCtx.setTransform(1, 0, 0, 1, 0, 0);

      // Sunward top/side chiseled rim catchlight
      bCtx.globalCompositeOperation = 'source-over';
      bCtx.clearRect(0, 0, targetW, targetH);
      bCtx.drawImage(buffer.canvas, 0, 0);
      bCtx.globalCompositeOperation = 'source-out';
      bCtx.drawImage(buffer.canvas, -lightVecX * 2.2 * clampedDpr, 2.0 * clampedDpr);
      bCtx.globalCompositeOperation = 'source-in';
      bCtx.fillStyle = rgbStr(bevelHighlightCol);
      bCtx.fillRect(0, 0, targetW, targetH);

      drawTarget.save();
      drawTarget.setTransform(1, 0, 0, 1, 0, 0);
      drawTarget.globalCompositeOperation = 'source-atop';
      drawTarget.globalAlpha = 0.52 + daylight * 0.14;
      drawTarget.drawImage(buffer.bevelCanvas, 0, 0);

      // Opposite undercut 3D shadow thickness rim
      bCtx.globalCompositeOperation = 'source-over';
      bCtx.clearRect(0, 0, targetW, targetH);
      bCtx.drawImage(buffer.canvas, 0, 0);
      bCtx.globalCompositeOperation = 'source-out';
      bCtx.drawImage(buffer.canvas, lightVecX * 1.9 * clampedDpr, -1.6 * clampedDpr);
      bCtx.globalCompositeOperation = 'source-in';
      bCtx.fillStyle = rgbStr(shadowCol);
      bCtx.fillRect(0, 0, targetW, targetH);

      drawTarget.globalAlpha = 0.42;
      drawTarget.drawImage(buffer.bevelCanvas, 0, 0);
      drawTarget.restore();
      bCtx.restore();
    }

    // 2. Subtle dressed-stone ashlar masonry course lines + 3D directional lighting wrap (alpha stays strictly 1.0!)
    drawTarget.save();
    drawTarget.setTransform(1, 0, 0, 1, 0, 0);
    drawTarget.globalCompositeOperation = 'source-atop';

    const courseStep = Math.max(10, Math.round(15 * clampedDpr));
    drawTarget.fillStyle = `rgba(${shadowCol[0]}, ${shadowCol[1]}, ${shadowCol[2]}, 0.08)`;
    for (let cyLine = courseStep; cyLine < targetH; cyLine += courseStep) {
      drawTarget.fillRect(0, cyLine, targetW, Math.max(1, Math.round(clampedDpr)));
    }
    drawTarget.fillStyle = `rgba(${litCol[0]}, ${litCol[1]}, ${litCol[2]}, 0.05)`;
    for (let cyLine = courseStep; cyLine < targetH; cyLine += courseStep) {
      drawTarget.fillRect(0, cyLine + Math.max(1, Math.round(clampedDpr)), targetW, Math.max(1, Math.round(clampedDpr)));
    }

    const litX = lightVecX < 0 ? targetW * 0.12 : targetW * 0.88;
    const darkX = lightVecX < 0 ? targetW * 0.88 : targetW * 0.12;
    const volGrad = drawTarget.createLinearGradient(litX, targetH * 0.15, darkX, targetH * 0.85);
    volGrad.addColorStop(0, `rgba(${litCol[0]}, ${litCol[1]}, ${litCol[2]}, ${0.22 + daylight * 0.08})`);
    volGrad.addColorStop(0.48, 'rgba(0, 0, 0, 0)');
    volGrad.addColorStop(1, `rgba(${shadowCol[0]}, ${shadowCol[1]}, ${shadowCol[2]}, 0.32)`);
    drawTarget.globalAlpha = 1;
    drawTarget.fillStyle = volGrad;
    drawTarget.fillRect(0, 0, targetW, targetH);

    // Subtle valley base aerial depth tint (100% opaque — Sun never bleeds through)
    const valleyGrad = drawTarget.createLinearGradient(0, targetH * 0.56, 0, targetH * 0.94);
    valleyGrad.addColorStop(0, `rgba(${valleyMistCol[0]}, ${valleyMistCol[1]}, ${valleyMistCol[2]}, 0)`);
    valleyGrad.addColorStop(1, `rgba(${valleyMistCol[0]}, ${valleyMistCol[1]}, ${valleyMistCol[2]}, 0.28)`);
    drawTarget.fillStyle = valleyGrad;
    drawTarget.fillRect(0, 0, targetW, targetH);

    // Smooth atmospheric perspective shift when rising/receding at far horizon distance
    const distBlend = (hazeBucket / 10) * 0.42;
    if (distBlend > 0.01) {
      drawTarget.fillStyle = `rgba(${farHorizonCol[0]}, ${farHorizonCol[1]}, ${farHorizonCol[2]}, ${distBlend})`;
      drawTarget.fillRect(0, 0, targetW, targetH);
    }
    drawTarget.restore();

    // Stamp the 100% solid 3D monument in ONE pass behind the opaque far mountains
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(centerX, effectiveBaseY);
    ctx.scale(scaleX, scaleY);
    ctx.drawImage(buffer.canvas, -BUFFER_ORIGIN_X, -BUFFER_ORIGIN_Y, BUFFER_W, BUFFER_H);
    ctx.restore();
  }
}
