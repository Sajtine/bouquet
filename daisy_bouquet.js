(function bouquet() {
  "use strict";

  // This same file also runs inside background workers, which render frames in parallel.
  const IN_WORKER = typeof document === "undefined";
  const makeCanvas = () => IN_WORKER ? new OffscreenCanvas(1, 1) : document.createElement("canvas");

  // --- Configuration (18 red tulips + 5 stargazer lilies + layered florist wrapper) ---
  const WIDTH = 1080, HEIGHT = 1920;
  const FPS = 30;
  const INTRO_SECONDS = 4.0;
  const LOOP_SECONDS = 11.0;
  const SEED = 7;
  const VIEW_WIDTH = 1.0;

  const RISE_STAGGER = 0.55, RISE_SECONDS = 1.75;
  const BLOOM_TIMES = [1.35, 2.35], BLOOM_SECONDS = 1.35;
  const WRAP_TIMES = [1.45, 2.55];
  const KNOT_TIMES = [3.0, 3.25], LOOP_TIMES = [3.05, 3.7], TAIL_TIMES = [3.2, 3.95];
  const LEAF_TIMES = [0.9, 2.2];
  const SPARKLE_TIMES = [2.5, 3.8];
  const SEED_LIGHT = 2.6;
  const FLIGHT_STAGGER = 0.55, FLIGHT_SECONDS = 1.05;
  const FLIGHT_REACH = [70.0, 230.0], FLIGHT_RISE = [60.0, 250.0], FLIGHT_SPIN = 2.6;
  const LANDING_LIGHT = 0.9;

  const DUSK_TIMES = [0.30, 0.46], DAWN_TIMES = [0.58, 0.76];
  const DUSK_STAGGER = 0.07;
  const DUSK_CLOSE = 0.60;
  const LILY_DUSK_CLOSE = 0.28;
  const DUSK_LIGHT = 0.62;
  const DUSK_GLOW = 1.25;
  const LANTERN_LIGHT = 0.72;
  const BLOOM_STEPS = 60;

  const FRAME_WIDTH = 600.0;
  const CAMERA_CENTER = [374.0, 838.0];
  const DENSITY = 1.35;

  const CHAR_SIZE = 6.75;
  const LINE_HEIGHT = 0.90;
  const BOLD = true;
  const CELL_SAMPLES = [3, 5];
  const CELL_FILL = 0.62;
  const BRIGHTNESS = 1.30;
  const VIVID = 1.22;
  const SHARPNESS = 0.80;
  const GLOW_TINT = 0.25;
  const EDGE_CONTRAST = 0.07, EDGE_SHARE = 0.26;
  const EDGE_FILL = 0.35;
  const EDGE_LIGHT = 1.12;
  const DARKEST_LETTER = 0.030;
  const FONT_STACK = 'Consolas, "JetBrains Mono", "Courier New", "DejaVu Sans Mono", Menlo, monospace';
  const HUD_SIZE = 26, HUD_MARGIN = 56;
  const HUD_DIM = "rgb(136, 122, 100)";

  const KNOT = [363.0, 968.0, 14.0];
  // 18 tulips arranged in 3 layered depths (back crown, mid body, front hero cluster)
  const FLOWERS = [
    // Back halo
    [[360, 445, -42], [0.02, -0.82, 0.57], 92, 0.68],
    [[260, 495, -36], [-0.28, -0.80, 0.53], 88, 0.72],
    [[468, 498, -34], [0.28, -0.80, 0.53], 90, 0.72],
    [[190, 595, -22], [-0.56, -0.70, 0.44], 88, 0.78],
    [[552, 602, -20], [0.54, -0.72, 0.43], 90, 0.78],
    [[355, 565, -28], [0.06, -0.78, 0.62], 92, 0.75],
    [[175, 725, -8], [-0.66, -0.58, 0.48], 84, 0.82],
    [[568, 722, -6], [0.66, -0.60, 0.45], 86, 0.82],
    // Middle lush layer
    [[318, 468, 10], [-0.14, -0.82, 0.55], 104, 0.90],
    [[432, 465, 12], [0.18, -0.80, 0.57], 104, 0.90],
    [[238, 575, 18], [-0.40, -0.74, 0.54], 98, 0.88],
    [[506, 580, 20], [0.42, -0.74, 0.52], 100, 0.90],
    [[382, 548, 28], [0.05, -0.78, 0.62], 106, 0.94],
    [[212, 790, 28], [-0.58, -0.54, 0.61], 88, 0.92],
    [[530, 775, 30], [0.58, -0.56, 0.59], 90, 0.92],
    // Front hero tulips
    [[294, 640, 50], [-0.16, -0.76, 0.63], 106, 0.98],
    [[456, 646, 54], [0.20, -0.76, 0.62], 106, 0.98],
    [[376, 708, 86], [0.02, -0.74, 0.67], 116, 1.00],
  ];
  const FEET = [
    368, 344, 408, 326, 434, 378, 312, 448,
    352, 396, 336, 422, 386, 440, 320,
    414, 360, 402,
  ];

  // 5 stargazer lilies set in front of the tulips
  const LILIES = [
    [[374, 570, 112], [0.00, -0.42, 0.91], 74, 0.98],
    [[226, 694, 100], [-0.36, -0.30, 0.88], 72, 0.95],
    [[522, 694, 102], [0.36, -0.30, 0.88], 72, 0.95],
    [[306, 812, 116], [-0.18, -0.12, 0.97], 76, 1.00],
    [[450, 808, 118], [0.20, -0.14, 0.97], 74, 1.00],
  ];
  const LILY_FEET = [358, 342, 412, 376, 424];

  const FOOT_HEIGHT = [1250, 1288];
  const STEM_RADIUS = 4.2;
  const EXTRA_STEMS = [
    [[316, 850, 0], 330],
    [[452, 856, -6], 310],
    [[372, 846, 34], 378],
    [[440, 862, 16], 420],
    [[278, 845, -8], 318],
    [[486, 852, -10], 438],
  ];

  // Tulip goblet: 3 outer + 3 inner broad tepals with softly pointed tips
  const PETAL_ROWS = [
    [3, 1.00, 0.0, 0.0],   // outer three
    [3, 0.97, 0.0, 6.0],   // inner three
  ];
  const PETAL_ROW_OFFSETS = [0, Math.PI / 3];
  const PETAL_WIDTH = 0.47;
  const PETAL_CURL = 46.0;
  const PETAL_CUP = 0.56, PETAL_GROOVE = 0.025;
  const CLOSED_RISE = 56.0, CLOSED_CURL = 46.0, CLOSED_LENGTH = 0.9;
  const DISC_SHARE = 0.14;
  const DISC_DOME = 0.05;
  const FLORETS = 36;
  const GRID = [17, 15];

  const LEAVES = [
    [[334, 905, 6], [268, 818, -6], 15, 16],
    [[340, 890, 2], [298, 790, -10], 14, -10],
    [[396, 900, 4], [470, 826, -8], 16, -14],
    [[386, 905, 10], [424, 872, 14], 9, 8],
    [[350, 915, 16], [322, 850, 14], 10, -8],
    [[404, 915, 0], [498, 868, -14], 13, 12],
    [[352, 1172, 12], [320, 1166, 16], 8, 6],
    [[394, 1186, 12], [424, 1216, 18], 9, -6],
    [[330, 900, -14], [195, 740, -24], 22, 24],
    [[402, 900, -14], [550, 748, -22], 22, -24],
    [[322, 910, 4], [218, 845, 2], 18, 16],
    [[410, 912, 4], [528, 855, 0], 18, -16],
    [[346, 895, -20], [250, 680, -30], 19, 18],
    [[390, 895, -20], [502, 686, -28], 19, -18],
  ];
  const BLOSSOMS = [[[372, 838, 34], 25, 60], [[440, 850, 18], 16, 30]];

  // Satin ribbon (lifted slightly in depth so it drapes cleanly in front of the wrapper waist)
  const LEFT_LOOP = [
    [[357, 956], [351, 966], [354, 976]],
    [[353, 905], [318, 932], [312, 976]],
    [[326, 872], [280, 914], [280, 975]],
    [[280, 884], [252, 928], [258, 965]],
  ];
  const RIGHT_LOOP = [
    [[369, 958], [375, 967], [372, 976]],
    [[402, 928], [418, 952], [412, 976]],
    [[454, 897], [474, 932], [456, 984]],
    [[508, 887], [526, 926], [506, 974]],
  ];
  const LEFT_TAIL = [
    [[350, 974], [356, 980], [361, 982]],
    [[296, 1026], [324, 1040], [350, 1050]],
    [[260, 1096], [292, 1112], [326, 1112]],
    [[229, 1165], [270, 1160], [291, 1246]],
  ];
  const RIGHT_TAIL = [
    [[364, 980], [374, 980], [384, 976]],
    [[361, 1036], [394, 1042], [424, 1026]],
    [[390, 1098], [426, 1104], [456, 1076]],
    [[424, 1148], [456, 1174], [476, 1212]],
  ];
  const BACK_TAIL = [
    [[352, 990], [358, 992], [364, 990]],
    [[336, 1050], [346, 1056], [358, 1050]],
    [[312, 1100], [324, 1108], [340, 1098]],
    [[290, 1150], [296, 1176], [312, 1160]],
  ];
  const SATIN = [
    [LEFT_LOOP, 54, 17, 3.4],
    [RIGHT_LOOP, 54, 17, 3.4],
    [BACK_TAIL, 36, 4, 2.0],
    [RIGHT_TAIL, 46, 9, 2.6],
    [LEFT_TAIL, 50, 10, 2.8],
  ];
  const KNOT_SIZE = [16.5, 15.0, 15.5];
  const KNOT_DEPTH = 56.0;

  // 6-panel pleated florist paper wrapper (3 back fan wings, 2 diagonal front cuffs, 1 gathered skirt)
  const WRAP_BACK_CENTER = [
    [[334, 980], [364, 984], [396, 980]],
    [[242, 770], [368, 766], [496, 770]],
    [[168, 558], [368, 526], [568, 558]],
    [[148, 412], [368, 344], [588, 412]],
  ];
  const WRAP_BACK_LEFT = [
    [[330, 980], [350, 982], [372, 978]],
    [[208, 818], [282, 796], [356, 780]],
    [[118, 636], [218, 594], [322, 566]],
    [[96, 488], [186, 414], [316, 434]],
  ];
  const WRAP_BACK_RIGHT = [
    [[356, 978], [378, 982], [398, 980]],
    [[378, 780], [456, 796], [534, 818]],
    [[416, 566], [520, 594], [622, 636]],
    [[422, 434], [552, 414], [646, 488]],
  ];
  const WRAP_FRONT_LEFT = [
    [[338, 974], [356, 978], [376, 974]],
    [[242, 912], [306, 922], [378, 932]],
    [[164, 826], [244, 860], [366, 902]],
    [[122, 738], [210, 792], [344, 886]],
  ];
  const WRAP_FRONT_RIGHT = [
    [[352, 974], [372, 978], [392, 974]],
    [[356, 932], [430, 922], [496, 912]],
    [[368, 902], [492, 860], [578, 826]],
    [[388, 886], [526, 792], [620, 738]],
  ];
  const WRAP_SKIRT_BACK = [
    [[334, 972], [364, 976], [394, 972]],
    [[310, 1054], [366, 1062], [422, 1054]],
    [[278, 1144], [368, 1156], [456, 1144]],
    [[246, 1228], [368, 1244], [488, 1228]],
  ];
  const WRAP_SKIRT_FRONT = [
    [[342, 972], [365, 976], [388, 972]],
    [[320, 1050], [366, 1058], [412, 1050]],
    [[292, 1132], [368, 1144], [442, 1132]],
    [[266, 1206], [368, 1222], [470, 1206]],
  ];

  const LIGHT_START = [-0.74, -0.46, 0.50], LIGHT_END = [0.62, -0.58, 0.54];
  const KEY_LIGHT = 1.34, DIFFUSE_WRAP = 0.12;
  const KEY_COLOR = tone([255, 242, 220]), DUSK_COLOR = tone([255, 186, 104]);
  const FILL_DIRECTION = unit3([0.75, 0.15, 0.62]), FILL_LIGHT = 0.20, FILL_COLOR = tone([168, 184, 226]);
  const AMBIENT = 0.11, AMBIENT_COLOR = tone([255, 222, 186]);
  const THIN_LIGHT = 0.30;
  const SHADOW_STEPS = [3, 6, 10, 15, 21, 28, 37, 48, 62, 78];
  const SHADOW_BIAS = 1.2, SHADOW_SOFT = 5.0, SHADOW_THICK = 70.0;
  const SHADOW_LIGHT = 0.20;
  const NOOK_RADIUS = 7.0, NOOK_DEPTH = 34.0, NOOK_DARK = 0.72;
  const POOL_REACH = [340.0, 460.0], POOL_SWING = 70.0;

  // Red tulip palette (burgundy base -> crimson belly -> bright red rim)
  const TULIP_FLASH = tone([255, 176, 60]);
  const TULIP_SHADES = [ // belly, upper petal, rim
    [tone([190, 14, 32]), tone([234, 32, 44]), tone([255, 122, 104])],
    [tone([150, 6, 40]), tone([204, 16, 62]), tone([246, 92, 126])],
    [tone([206, 34, 24]), tone([246, 60, 36]), tone([255, 148, 92])],
  ];
  const PETAL_BASE = tone([92, 10, 22]), PETAL_MID = tone([198, 22, 34]), PETAL_COLOR = tone([238, 42, 48]);
  // Stargazer lily palette (white rim -> rose pink heart -> lime throat, crimson freckles)
  const LILY_WHITE = tone([255, 240, 244]), LILY_PINK = tone([232, 74, 142]), LILY_THROAT = tone([196, 214, 96]);
  const LILY_FRECKLE = tone([128, 8, 62]), ANTHER = tone([200, 84, 22]), FILAMENT = tone([214, 232, 160]);
  const LILY_GLOW = tone([255, 176, 206]);
  // Florist wrapper palette (warm cream parchment outer, blush-ivory lining, champagne-gold border trim)
  const WRAP_INNER = tone([246, 214, 212]), WRAP_OUTER = tone([214, 146, 156]), WRAP_TRIM = tone([255, 204, 112]);
  const WRAP_TISSUE = tone([255, 244, 238]);

  const DISC_HEART = tone([28, 8, 14]), DISC_MIDDLE = tone([64, 18, 16]), DISC_RIM = tone([218, 164, 42]);
  const DISC_DARK = tone([34, 8, 16]);
  const STEM_COLOR = tone([100, 142, 48]), LEAF_COLOR = tone([68, 126, 46]), CUT_COLOR = tone([236, 170, 62]);
  const BLOSSOM_COLOR = tone([226, 170, 138]);
  const SATIN_COLOR = tone([160, 14, 46]), SATIN_SHINE = tone([255, 186, 196]);
  const SATIN_LIGHT = 0.72, SATIN_SHEEN = 0.18;
  const GLOW_COLOR = tone([255, 86, 56]);

  const SWAY = 4.6, TAIL_SWAY = 9.0, SWAY_REACH = 78.0;
  const MOTES = 135;
  const MOTE_LIGHT = 1.25, MOTE_SIZE = [0.9, 1.9], MOTE_RISE = [60.0, 190.0];
  const MOTE_COLOR = tone([255, 196, 96]);
  const DRIFTERS = 26, DRIFT_FRONT = 0.36;
  const DRIFT_LENGTH = [34.0, 50.0], DRIFT_WIDTH = 0.20;
  const DRIFT_SWING = [24.0, 62.0], DRIFT_LIGHT = 1.10;
  const DRIFT_START = 0.9;
  const SWEEP_TIMES = [[0.03, 0.085], [0.80, 0.855]];
  const SWEEP_WIDTH = 20.0, SWEEP_SLANT = 0.55;
  const SWEEP_LIGHT = 0.60, SWEEP_GAIN = 0.90, SWEEP_GLINT = 1.2;
  const SWEEP_COLOR = tone([255, 236, 200]);
  const SPARKLES = 76;
  const SPARKLE_REACH = [12.0, 32.0], SPARKLE_WIDTH = 1.0;
  const SPARKLE_RATE = [3, 7], SPARKLE_LIGHT = 3.0, SPARKLE_SHARPNESS = 7.0;
  const SPARKLE_COLOR = tone([255, 240, 212]);

  const BLOOM_SCALE = 4;
  const BLOOM_RADII = [2, 6, 18];
  const BLOOM_GAINS = [0.20, 0.16, 0.12];
  const BLOOM_THRESHOLD = 0.40;
  const BLOOM_CEILING = 1.0;
  const BLOOM_TINT = [1.0, 0.76, 0.68];

  // Ordered by ASCII cell priority (wrapper lowest so flowers, ribbon & sparkles win shared cell edges)
  const NONE_M = 0, WRAP_M = 1, STEM_M = 2, LEAF_M = 3, PETAL_M = 4, POLLEN_M = 5, LILY_M = 6, SATIN_M = 7, MOTE_M = 8, SPARK_M = 9;
  const WORDS = {
    [WRAP_M]: "floristpaper",
    [STEM_M]: "stem",
    [LEAF_M]: "leaf",
    [PETAL_M]: "redtulipbloom",
    [POLLEN_M]: "stamen",
    [LILY_M]: "stargazerlily",
    [SATIN_M]: "satinribbon",
    [MOTE_M]: "\u00b7*",
    [SPARK_M]: "*+\u00b7",
  };
  const EDGE_CHARS = "/\\|_-=()[]<>^v~'`\",.:;+*LJTYV7rjilcoxzbdpq";
  const LUMA = [0.30, 0.59, 0.11];
  const GLOSS = 6, GLOW = 7, DEPTH = 8, NOOK = 9, THIN = 10;
  const CHANNELS = 11;
  const FAR = -120.0;
  const TAU = 2 * Math.PI;
  const DEG2RAD = Math.PI / 180;

  // --- Deterministic Seeded PRNG ---
  class RNG {
    constructor(seed, salt = 0) {
      let s = (Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul((salt | 0) + 1, 0x85ebca6b)) >>> 0;
      this.s = s || 1;
      this._spare = null;
    }
    random() {
      let t = (this.s += 0x6d2b79f5) | 0;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    uniform(a, b) { return a + (b - a) * this.random(); }
    integers(low, high) { return low + Math.floor(this.random() * (high - low)); }
    choice(arr) { return arr[Math.floor(this.random() * arr.length)]; }
    normal(mean = 0, std = 1) {
      if (this._spare !== null) {
        const v = this._spare;
        this._spare = null;
        return mean + std * v;
      }
      let u = 0, v = 0;
      while (u === 0) u = this.random();
      v = this.random();
      const mag = Math.sqrt(-2.0 * Math.log(u));
      this._spare = mag * Math.sin(TAU * v);
      return mean + std * mag * Math.cos(TAU * v);
    }
    permutation(n) {
      const a = new Int32Array(n);
      for (let i = 0; i < n; i++) a[i] = i;
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
      }
      return a;
    }
  }

  // --- Math Helpers ---
  function tone(c) { return [c[0] / 255, c[1] / 255, c[2] / 255]; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function smoothstep(lo, hi, v) {
    const t = clamp((v - lo) / (hi - lo), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function mix3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function progress(times, s) { return clamp((s - times[0]) / (times[1] - times[0]), 0, 1); }
  function spring(v) { return 1 - Math.pow(1 - v, 3) * Math.cos(1.5 * Math.PI * v); }
  function unit3(v) {
    const n = Math.max(Math.hypot(v[0], v[1], v[2]), 1e-6);
    return [v[0] / n, v[1] / n, v[2] / n];
  }
  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  function splinePoint(points, t) {
    const n = points.length;
    const dim = points[0].length;
    const place = clamp(t, 0, 1) * (n - 1);
    const idx = Math.min(Math.floor(place), n - 2);
    const f = place - idx;
    const f2 = f * f, f3 = f2 * f;
    const out = new Array(dim);
    for (let d = 0; d < dim; d++) {
      const b = points[idx][d];
      const c = points[idx + 1][d];
      const a = idx > 0 ? points[idx - 1][d] : 2 * points[0][d] - points[1][d];
      const e = idx + 2 < n ? points[idx + 2][d] : 2 * points[n - 1][d] - points[n - 2][d];
      out[d] = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - e) * f2 + (3 * b - a - 3 * c + e) * f3);
    }
    return out;
  }

  function splineSample(points, count, maxT = 1.0) {
    const res = new Array(count);
    const denom = Math.max(1, count - 1);
    for (let i = 0; i < count; i++) res[i] = splinePoint(points, (i / denom) * maxT);
    return res;
  }

  function patchPoint(rows, u, v) {
    const tv = 0.5 + 0.5 * v;
    const col = rows.map(row => splinePoint(row, tv));
    return splinePoint(col, u);
  }

  function turningMatrix(ax, ay, az) {
    const cx = Math.cos(ax), sx = Math.sin(ax);
    const cy = Math.cos(ay), sy = Math.sin(ay);
    const cz = Math.cos(az), sz = Math.sin(az);
    return [
      cy * cz, -cy * sz, sy,
      cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy,
      sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy,
    ];
  }

  function stretchTable(count, fine) {
    const low = new Int32Array(fine);
    const frac = new Float32Array(fine);
    const denom = Math.max(1, fine - 1);
    for (let i = 0; i < fine; i++) {
      const p = (i * (count - 1)) / denom;
      const l = Math.min(Math.floor(p), count - 2);
      low[i] = l;
      frac[i] = p - l;
    }
    return { low, frac };
  }

  function surfaceNormalsGrid(pos, rows, cols, out) {
    for (let r = 0; r < rows; r++) {
      const r0 = r > 0 ? r - 1 : 0;
      const r1 = r < rows - 1 ? r + 1 : rows - 1;
      const dr = r > 0 && r < rows - 1 ? 0.5 : 1.0;
      for (let c = 0; c < cols; c++) {
        const c0 = c > 0 ? c - 1 : 0;
        const c1 = c < cols - 1 ? c + 1 : cols - 1;
        const dc = c > 0 && c < cols - 1 ? 0.5 : 1.0;
        const iR0 = (r0 * cols + c) * 3, iR1 = (r1 * cols + c) * 3;
        const iC0 = (r * cols + c0) * 3, iC1 = (r * cols + c1) * 3;
        const dx = (pos[iR1] - pos[iR0]) * dr;
        const dy = (pos[iR1 + 1] - pos[iR0 + 1]) * dr;
        const dz = (pos[iR1 + 2] - pos[iR0 + 2]) * dr;
        const ax = (pos[iC1] - pos[iC0]) * dc;
        const ay = (pos[iC1 + 1] - pos[iC0 + 1]) * dc;
        const az = (pos[iC1 + 2] - pos[iC0 + 2]) * dc;
        let nx = dy * az - dz * ay;
        let ny = dz * ax - dx * az;
        let nz = dx * ay - dy * ax;
        const len = Math.max(Math.hypot(nx, ny, nz), 1e-6);
        const sign = nz < 0 ? -1 : 1;
        const idx = (r * cols + c) * 3;
        out[idx] = (nx / len) * sign;
        out[idx + 1] = (ny / len) * sign;
        out[idx + 2] = (nz / len) * sign;
      }
    }
    if (rows >= 2) {
      const src = (rows - 2) * cols * 3;
      const dst = (rows - 1) * cols * 3;
      for (let i = 0; i < cols * 3; i++) out[dst + i] = out[src + i];
    }
  }

  function boxBlur1(src, w, h, radius, horizontal, dst) {
    const inv = 1 / (2 * radius + 1);
    if (horizontal) {
      for (let y = 0; y < h; y++) {
        const row = y * w;
        let sum = 0;
        for (let x = 0; x <= radius && x < w; x++) sum += src[row + x];
        for (let x = 0; x < w; x++) {
          dst[row + x] = sum * inv;
          const add = x + radius + 1;
          const rem = x - radius;
          if (add < w) sum += src[row + add];
          if (rem >= 0) sum -= src[row + rem];
        }
      }
    } else {
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let y = 0; y <= radius && y < h; y++) sum += src[y * w + x];
        for (let y = 0; y < h; y++) {
          dst[y * w + x] = sum * inv;
          const add = y + radius + 1;
          const rem = y - radius;
          if (add < h) sum += src[add * w + x];
          if (rem >= 0) sum -= src[rem * w + x];
        }
      }
    }
  }

  function softBlur1(src, w, h, radius) {
    let a = new Float32Array(src);
    let b = new Float32Array(w * h);
    for (let p = 0; p < 3; p++) {
      boxBlur1(a, w, h, radius, false, b);
      boxBlur1(b, w, h, radius, true, a);
    }
    return a;
  }

  function boxBlur3(src, w, h, radius, horizontal, dst) {
    const inv = 1 / (2 * radius + 1);
    if (horizontal) {
      for (let y = 0; y < h; y++) {
        const row = y * w;
        let s0 = 0, s1 = 0, s2 = 0;
        for (let x = 0; x <= radius && x < w; x++) {
          const idx = (row + x) * 3;
          s0 += src[idx]; s1 += src[idx + 1]; s2 += src[idx + 2];
        }
        for (let x = 0; x < w; x++) {
          const out = (row + x) * 3;
          dst[out] = s0 * inv; dst[out + 1] = s1 * inv; dst[out + 2] = s2 * inv;
          const add = x + radius + 1, rem = x - radius;
          if (add < w) {
            const idx = (row + add) * 3;
            s0 += src[idx]; s1 += src[idx + 1]; s2 += src[idx + 2];
          }
          if (rem >= 0) {
            const idx = (row + rem) * 3;
            s0 -= src[idx]; s1 -= src[idx + 1]; s2 -= src[idx + 2];
          }
        }
      }
    } else {
      for (let x = 0; x < w; x++) {
        let s0 = 0, s1 = 0, s2 = 0;
        for (let y = 0; y <= radius && y < h; y++) {
          const idx = (y * w + x) * 3;
          s0 += src[idx]; s1 += src[idx + 1]; s2 += src[idx + 2];
        }
        for (let y = 0; y < h; y++) {
          const out = (y * w + x) * 3;
          dst[out] = s0 * inv; dst[out + 1] = s1 * inv; dst[out + 2] = s2 * inv;
          const add = y + radius + 1, rem = y - radius;
          if (add < h) {
            const idx = (add * w + x) * 3;
            s0 += src[idx]; s1 += src[idx + 1]; s2 += src[idx + 2];
          }
          if (rem >= 0) {
            const idx = (rem * w + x) * 3;
            s0 -= src[idx]; s1 -= src[idx + 1]; s2 -= src[idx + 2];
          }
        }
      }
    }
  }

  function softBlur3(src, w, h, radius) {
    let a = new Float32Array(src);
    let b = new Float32Array(w * h * 3);
    for (let p = 0; p < 3; p++) {
      boxBlur3(a, w, h, radius, false, b);
      boxBlur3(b, w, h, radius, true, a);
    }
    return a;
  }

  // --- Cloud: Direct Z-Buffered Point Cloud Rasterizer ---
  class Cloud {
    constructor(scene) {
      this.scene = scene;
      this.count = 0;
    }

    addPoint(x, y, z, nx, ny, nz, r, g, b, kind, gloss = 0, glow = 0, nook = 1, thin = 0) {
      const s = this.scene;
      const px = Math.floor(x * s.k + s.shiftX);
      const py = Math.floor(y * s.k + s.shiftY);
      if (px < 0 || px >= s.width || py < 0 || py >= s.height) return;
      const pix = py * s.width + px;
      const slot = s.scratchSlot[pix];
      if (slot === -1) {
        const idx = this.count++;
        if (idx >= s.scratchCap) s.growScratch();
        s.scratchSlot[pix] = idx;
        s.scratchTouched[idx] = pix;
        s.scratchDepth[idx] = z;
        s.scratchKinds[idx] = kind;
        const o = idx * CHANNELS;
        const t = s.scratchTraits;
        t[o] = nx; t[o + 1] = ny; t[o + 2] = nz;
        t[o + 3] = r; t[o + 4] = g; t[o + 5] = b;
        t[o + GLOSS] = gloss; t[o + GLOW] = glow;
        t[o + DEPTH] = z; t[o + NOOK] = nook; t[o + THIN] = thin;
      } else if (z >= s.scratchDepth[slot]) {
        s.scratchDepth[slot] = z;
        s.scratchKinds[slot] = kind;
        const o = slot * CHANNELS;
        const t = s.scratchTraits;
        t[o] = nx; t[o + 1] = ny; t[o + 2] = nz;
        t[o + 3] = r; t[o + 4] = g; t[o + 5] = b;
        t[o + GLOSS] = gloss; t[o + GLOW] = glow;
        t[o + DEPTH] = z; t[o + NOOK] = nook; t[o + THIN] = thin;
      }
    }

    flatten() {
      const s = this.scene;
      const n = this.count;
      const pixels = new Int32Array(n);
      const traits = new Float32Array(n * CHANNELS);
      const kinds = new Uint8Array(n);
      pixels.set(s.scratchTouched.subarray(0, n));
      traits.set(s.scratchTraits.subarray(0, n * CHANNELS));
      kinds.set(s.scratchKinds.subarray(0, n));
      for (let i = 0; i < n; i++) s.scratchSlot[pixels[i]] = -1;
      this.count = 0;
      return { pixels, traits, kinds };
    }
  }

  // --- Daisy (configured as a Full Red Tulip) ---
  class Daisy {
    constructor(size, light, rng, density) {
      this.size = size;
      this.light = light;
      const petals = [];
      const baseAngle = rng.uniform(0, TAU);
      for (let rowIdx = 0; rowIdx < PETAL_ROWS.length; rowIdx++) {
        const [count, length, rise, lift] = PETAL_ROWS[rowIdx];
        const rowOffset = PETAL_ROW_OFFSETS[rowIdx] ?? rowIdx * (Math.PI / count);
        for (let i = 0; i < count; i++) {
          const turn = ((i + rng.uniform(-0.04, 0.04)) / count) * TAU + baseAngle + rowOffset;
          petals.push([
            turn,
            length * rng.uniform(0.95, 1.04),
            rise + rng.normal(0, 2.5),
            lift,
            rng.uniform(0.95, 1.06),
            PETAL_CURL + rng.normal(0, 5),
            rng.uniform(-0.04, 0.04),
            rng.uniform(0, TAU),
          ]);
        }
      }
      this.petals = petals;
      this.mouth = rng.uniform(0.5, 0.82);
      const longest = size * 1.45;
      const widest = size * 1.15;
      this.fineH = Math.ceil(longest * density * 1.25) + 4;
      this.fineW = Math.ceil(widest * density * 1.15) + 4;
      this.down = stretchTable(GRID[0], this.fineH);
      this.across = stretchTable(GRID[1], this.fineW);

      const n = petals.length;
      this.flightPath = new Array(n);
      this.flightSpin = new Array(n);
      this.flightStart = new Float32Array(n);
      this.flies = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const side = (rng.random() < 0.5 ? -1 : 1) * rng.uniform(FLIGHT_REACH[0], FLIGHT_REACH[1]);
        this.flightPath[i] = [side, -rng.uniform(FLIGHT_RISE[0], FLIGHT_RISE[1]), rng.uniform(10, 60)];
        this.flightSpin[i] = [
          rng.uniform(-FLIGHT_SPIN, FLIGHT_SPIN),
          rng.uniform(-FLIGHT_SPIN, FLIGHT_SPIN),
          rng.uniform(-FLIGHT_SPIN, FLIGHT_SPIN),
        ];
        this.flightStart[i] = FLIGHT_STAGGER * rng.random();
        this.flies[i] = petals[i][3] === 0 ? 1 : 0;
      }

      this._paint(rng);
      this._seedDisc(rng, density);

      this._coarsePos = new Float32Array(GRID[0] * GRID[1] * 3);
      this._coarseNorm = new Float32Array(GRID[0] * GRID[1] * 3);
      this._uGrid = new Float32Array(GRID[0]);
      this._stepGrid = new Float32Array(GRID[0]);
      for (let i = 0; i < GRID[0]; i++) {
        const s = i / (GRID[0] - 1);
        this._uGrid[i] = 1 - Math.pow(1 - s, 1.7);
        this._stepGrid[i] = i === 0 ? this._uGrid[0] : this._uGrid[i] - this._uGrid[i - 1];
      }
      this._vGrid = new Float32Array(GRID[1]);
      for (let j = 0; j < GRID[1]; j++) this._vGrid[j] = -1 + (2 * j) / (GRID[1] - 1);
    }

    _paint(rng) {
      const n = this.petals.length;
      const fh = this.fineH, fw = this.fineW;
      const veinStretch = stretchTable(12, fw);
      this.petalColor = new Float32Array(n * fh * fw * 3);
      this.petalNook = new Float32Array(fh);
      this.petalGlow = new Float32Array(n * fh * fw);

      for (let i = 0; i < fh; i++) {
        const u = i / (fh - 1);
        this.petalNook[i] = 0.42 + 0.58 * smoothstep(0.0, 0.42, u);
      }

      const shadeKind = TULIP_SHADES[rng.integers(0, TULIP_SHADES.length)];
      const k0 = new Float32Array(12), k1 = new Float32Array(12);
      const v0 = new Float32Array(fw), v1 = new Float32Array(fw);
      for (let p = 0; p < n; p++) {
        for (let k = 0; k < 12; k++) { k0[k] = rng.uniform(-1, 1); k1[k] = rng.uniform(-1, 1); }
        for (let j = 0; j < fw; j++) {
          const l = veinStretch.low[j], f = veinStretch.frac[j];
          v0[j] = k0[l] * (1 - f) + k0[l + 1] * f;
          v1[j] = k1[l] * (1 - f) + k1[l + 1] * f;
        }
        const toneMul = rng.uniform(0.90, 1.04);
        for (let i = 0; i < fh; i++) {
          const u = i / (fh - 1);
          const blendMid = smoothstep(0.04, 0.32, u);
          const blendTip = smoothstep(0.45, 0.92, u);
          const body = mix3(mix3(PETAL_BASE, shadeKind[0], blendMid), shadeKind[1], blendTip);
          const glowBase = LANTERN_LIGHT * Math.pow(1 - u, 1.8);
          for (let j = 0; j < fw; j++) {
            const grain = v0[j] * (1 - u) + v1[j] * u;
            const v = -1 + (2 * j) / (fw - 1);
            const rim = smoothstep(0.66, 0.99, Math.abs(v)) * smoothstep(0.2, 0.7, u);
            const flash = (1 - smoothstep(0.04, 0.24, u)) * (1 - smoothstep(0.2, 0.8, Math.abs(v)));
            let c = mix3(body, shadeKind[2], Math.max(rim * 0.85, smoothstep(0.86, 1, u) * 0.5));
            c = mix3(c, TULIP_FLASH, flash * 0.7);
            const midrib = 1 - 0.3 * Math.exp(-Math.pow(v / 0.09, 2)) * (1 - 0.5 * u);
            const veins = 1 + 0.07 * Math.sin(23 * v + grain * 2) * u;
            const shade = (1 + 0.1 * grain) * toneMul * midrib * veins;
            const idx = (p * fh + i) * fw + j;
            this.petalColor[idx * 3] = c[0] * shade * this.light;
            this.petalColor[idx * 3 + 1] = c[1] * shade * this.light;
            this.petalColor[idx * 3 + 2] = c[2] * shade * this.light;
            this.petalGlow[idx] = glowBase * shade;
          }
        }
      }
    }

    _seedDisc(rng, density) {
      const disc = DISC_SHARE * this.size;
      const offset = rng.uniform(0, TAU);
      this.floret = new Float32Array(FLORETS * 2);
      this.floretRise = new Float32Array(FLORETS);
      this.floretColor = new Float32Array(FLORETS * 3);
      this.floretShare = new Float32Array(FLORETS);

      for (let i = 0; i < FLORETS; i++) {
        const share = Math.sqrt((i + 0.5) / FLORETS);
        const turn = i * 2.39996 + offset;
        this.floretShare[i] = share;
        this.floret[i * 2] = share * Math.cos(turn) * disc;
        this.floret[i * 2 + 1] = share * Math.sin(turn) * disc;
        this.floretRise[i] = DISC_DOME * this.size * (1 - share * share) - 0.10 * disc * Math.exp(-Math.pow(share / 0.24, 2));
        const ring = mix3(DISC_HEART, DISC_MIDDLE, smoothstep(0.12, 0.48, share));
        const col = mix3(ring, DISC_RIM, smoothstep(0.50, 0.95, share));
        const mul = rng.uniform(0.62, 1.15) * this.light;
        this.floretColor[i * 3] = col[0] * mul;
        this.floretColor[i * 3 + 1] = col[1] * mul;
        this.floretColor[i * 3 + 2] = col[2] * mul;
      }

      const radius = (1.12 * disc) / Math.sqrt(FLORETS);
      const bSteps = Math.ceil(2 * radius * density) + 2;
      const beads = [];
      for (let iy = 0; iy < bSteps; iy++) {
        const y = -1 + (2 * iy) / (bSteps - 1);
        for (let ix = 0; ix < bSteps; ix++) {
          const x = -1 + (2 * ix) / (bSteps - 1);
          const r2 = x * x + y * y;
          if (r2 <= 1) beads.push(x, y, Math.sqrt(Math.max(0, 1 - r2)));
        }
      }
      this.bead = new Float32Array(beads);
      this.beadCount = beads.length / 3;
      this.beadRadius = radius;

      const rSteps = Math.ceil(disc * density) + 2;
      const aSteps = Math.ceil(TAU * disc * density) + 4;
      this.dome = new Float32Array(rSteps * aSteps * 3);
      this.domeCount = rSteps * aSteps;
      let k = 0;
      for (let ir = 0; ir < rSteps; ir++) {
        const reach = ir / (rSteps - 1);
        const rise = DISC_DOME * this.size * (1 - reach * reach);
        for (let ia = 0; ia < aSteps; ia++) {
          const ang = (ia / (aSteps - 1)) * TAU;
          this.dome[k++] = reach * Math.cos(ang) * disc;
          this.dome[k++] = reach * Math.sin(ang) * disc;
          this.dome[k++] = rise;
        }
      }
    }

    build(scene, place, axisIn, scale, bloom, since = Infinity) {
      // stand a little more upright, so the goblet shape shows
      const axis = unit3([axisIn[0] * 0.7, axisIn[1] * 1.35, axisIn[2] * 0.24]);
      const side = unit3(cross3([0.0, 1.0, 0.02], axis));
      const up = cross3(axis, side);
      const basis = [
        side[0] * scale, side[1] * scale, side[2] * scale,
        up[0] * scale, up[1] * scale, up[2] * scale,
        axis[0] * scale, axis[1] * scale, axis[2] * scale,
      ];
      const cloud = new Cloud(scene);
      this._addPetals(cloud, basis, place, bloom, since);
      return cloud;
    }

    _addPetals(cloud, basis, place, bloom, since) {
      const [gH, gW] = GRID;
      const fh = this.fineH, fw = this.fineW;
      const cPos = this._coarsePos, cNorm = this._coarseNorm;
      const flying = since < FLIGHT_STAGGER + FLIGHT_SECONDS;
      const [b00, b01, b02, b10, b11, b12, b20, b21, b22] = basis;
      const [px0, py0, pz0] = place;

      for (let p = 0; p < this.petals.length; p++) {
        let flown = 1.0;
        if (flying && this.flies[p]) {
          flown = clamp((since - this.flightStart[p]) / FLIGHT_SECONDS, 0, 1);
          if (flown <= 0) continue;
        }
        const [turn, length, , lift, wide, , skew, phase] = this.petals[p];
        const inner = lift > 0;
        const opened = clamp(bloom, 0, 1);
        // an egg-shaped cup seen from the side, never a flat rosette
        const height = this.size * (inner ? 1.18 : 1.12) * length;
        const belly = this.size * (inner ? 0.40 : 0.45);
        const mouth = 0.1 + (this.mouth - 0.1) * opened;
        const spread = (inner ? 1.04 : 1.14) * wide;

        for (let iu = 0; iu < gH; iu++) {
          const u = iu / (gH - 1);
          const profile = u < 0.42
            ? 0.2 + 0.8 * Math.pow(Math.sin((u / 0.42) * Math.PI / 2), 0.85)
            : 1 - (1 - mouth) * Math.pow((u - 0.42) / 0.58, 1.9);
          // broad to two thirds up, then narrowing to a distinct point
          const narrow = u < 0.56 ? 1 : Math.pow(Math.max(0, 1 - Math.pow((u - 0.56) / 0.44, 1.7)), 0.95);
          const tipFlare = 0.09 * this.size * opened * Math.pow(clamp((u - 0.82) / 0.18, 0, 1), 2);
          for (let iv = 0; iv < gW; iv++) {
            const v = this._vGrid[iv];
            const angle = turn + v * spread * (0.04 + 0.96 * narrow) + skew * u;
            const ridge = 1 + 0.07 * (1 - v * v) - 0.035 * Math.exp(-v * v / 0.02) + 0.012 * Math.sin(5 * u + phase) * v;
            const radial = belly * profile * ridge + tipFlare;
            const lx = radial * Math.cos(angle);
            const ly = radial * Math.sin(angle);
            const lz = height * (u - 0.46) - 3 * v * v * u;
            const idx = (iu * gW + iv) * 3;
            cPos[idx] = lx * b00 + ly * b10 + lz * b20 + px0;
            cPos[idx + 1] = lx * b01 + ly * b11 + lz * b21 + py0;
            cPos[idx + 2] = lx * b02 + ly * b12 + lz * b22 + pz0;
          }
        }

        if (flying && flown < 1.0) {
          const left = Math.pow(1 - flown, 1.9);
          const sz = smoothstep(0.0, 0.22, flown);
          let cx = 0, cy = 0, cz = 0;
          const totalV = gH * gW;
          for (let k = 0; k < totalV * 3; k += 3) { cx += cPos[k]; cy += cPos[k + 1]; cz += cPos[k + 2]; }
          cx /= totalV; cy /= totalV; cz /= totalV;
          const sp = this.flightSpin[p];
          const m = turningMatrix(sp[0] * left, sp[1] * left, sp[2] * left);
          const path = this.flightPath[p];
          const dx = path[0] * left + 26 * Math.sin(5.5 * left) * Math.sign(path[0]) * left;
          const dy = path[1] * left;
          const dz = path[2] * left;
          for (let k = 0; k < totalV * 3; k += 3) {
            const vx = (cPos[k] - cx) * sz;
            const vy = (cPos[k + 1] - cy) * sz;
            const vz = (cPos[k + 2] - cz) * sz;
            cPos[k] = vx * m[0] + vy * m[3] + vz * m[6] + cx + dx;
            cPos[k + 1] = vx * m[1] + vy * m[4] + vz * m[7] + cy + dy;
            cPos[k + 2] = vx * m[2] + vy * m[5] + vz * m[8] + cz + dz;
          }
        }

        surfaceNormalsGrid(cPos, gH, gW, cNorm);

        const dLow = this.down.low, dFrac = this.down.frac;
        const aLow = this.across.low, aFrac = this.across.frac;
        const pCol = this.petalColor, pGlow = this.petalGlow, pNook = this.petalNook;

        for (let i = 0; i < fh; i++) {
          const r0 = dLow[i], r1 = r0 + 1, fr = dFrac[i], ir = 1 - fr;
          const nook = pNook[i];
          const rowBase = (p * fh + i) * fw;
          for (let j = 0; j < fw; j++) {
            const c0 = aLow[j], c1 = c0 + 1, fc = aFrac[j], ic = 1 - fc;
            const w00 = ir * ic, w01 = ir * fc, w10 = fr * ic, w11 = fr * fc;
            const i00 = (r0 * gW + c0) * 3;
            const i01 = (r0 * gW + c1) * 3;
            const i10 = (r1 * gW + c0) * 3;
            const i11 = (r1 * gW + c1) * 3;
            const x = cPos[i00] * w00 + cPos[i01] * w01 + cPos[i10] * w10 + cPos[i11] * w11;
            const y = cPos[i00 + 1] * w00 + cPos[i01 + 1] * w01 + cPos[i10 + 1] * w10 + cPos[i11 + 1] * w11;
            const z = cPos[i00 + 2] * w00 + cPos[i01 + 2] * w01 + cPos[i10 + 2] * w10 + cPos[i11 + 2] * w11;
            const nx = cNorm[i00] * w00 + cNorm[i01] * w01 + cNorm[i10] * w10 + cNorm[i11] * w11;
            const ny = cNorm[i00 + 1] * w00 + cNorm[i01 + 1] * w01 + cNorm[i10 + 1] * w10 + cNorm[i11 + 1] * w11;
            const nz = cNorm[i00 + 2] * w00 + cNorm[i01 + 2] * w01 + cNorm[i10 + 2] * w10 + cNorm[i11 + 2] * w11;
            const idx = rowBase + j;
            cloud.addPoint(
              x, y, z, nx, ny, nz,
              pCol[idx * 3], pCol[idx * 3 + 1], pCol[idx * 3 + 2],
              PETAL_M, 0.42, pGlow[idx] * 0.7, nook, 1.0
            );
          }
        }
      }
    }

    _addDisc(cloud, basis, place) {
      const [b00, b01, b02, b10, b11, b12, b20, b21, b22] = basis;
      const [px0, py0, pz0] = place;
      const tilt = (2 * DISC_DOME) / (DISC_SHARE * DISC_SHARE) / this.size;
      const dr = DISC_DARK[0] * this.light, dg = DISC_DARK[1] * this.light, db = DISC_DARK[2] * this.light;

      for (let i = 0; i < this.domeCount * 3; i += 3) {
        const dx = this.dome[i], dy = this.dome[i + 1], dz = this.dome[i + 2];
        const wx = dx * b00 + dy * b10 + dz * b20 + px0;
        const wy = dx * b01 + dy * b11 + dz * b21 + py0;
        const wz = dx * b02 + dy * b12 + dz * b22 + pz0;
        const lnx = dx * tilt, lny = dy * tilt, lnz = 1.0;
        const n = unit3([
          lnx * b00 + lny * b10 + lnz * b20,
          lnx * b01 + lny * b11 + lnz * b21,
          lnx * b02 + lny * b12 + lnz * b22,
        ]);
        cloud.addPoint(wx, wy, wz, n[0], n[1], n[2], dr, dg, db, POLLEN_M, 0, 0.20, 1, 0);
      }

      const br = this.beadRadius;
      for (let f = 0; f < FLORETS; f++) {
        const fx = this.floret[f * 2], fy = this.floret[f * 2 + 1], fz = this.floretRise[f];
        const leanX = 0.8 * fx * tilt, leanY = 0.8 * fy * tilt;
        const cr = this.floretColor[f * 3], cg = this.floretColor[f * 3 + 1], cb = this.floretColor[f * 3 + 2];
        const sparkBase = 0.35 + 0.65 * this.floretShare[f];
        for (let b = 0; b < this.beadCount * 3; b += 3) {
          const bx = this.bead[b], by = this.bead[b + 1], bz = this.bead[b + 2];
          const lx = fx + bx * br, ly = fy + by * br, lz = fz + bz * br;
          const wx = lx * b00 + ly * b10 + lz * b20 + px0;
          const wy = lx * b01 + ly * b11 + lz * b21 + py0;
          const wz = lx * b02 + ly * b12 + lz * b22 + pz0;
          const lnx = bx + leanX, lny = by + leanY, lnz = bz;
          const n = unit3([
            lnx * b00 + lny * b10 + lnz * b20,
            lnx * b01 + lny * b11 + lnz * b21,
            lnx * b02 + lny * b12 + lnz * b22,
          ]);
          const shade = 0.35 + 0.65 * bz;
          cloud.addPoint(wx, wy, wz, n[0], n[1], n[2], cr * shade, cg * shade, cb * shade, POLLEN_M, 0.10, sparkBase * bz * bz, 1, 0);
        }
      }
    }

    _addCup(cloud, basis, place) {
      const [b00, b01, b02, b10, b11, b12, b20, b21, b22] = basis;
      const [px0, py0, pz0] = place;
      const disc = DISC_SHARE * this.size;
      const cr = LEAF_COLOR[0] * this.light, cg = LEAF_COLOR[1] * this.light, cb = LEAF_COLOR[2] * this.light;
      for (let i = 0; i < this.domeCount * 3; i += 3) {
        const fx = this.dome[i] * 1.02, fy = this.dome[i + 1] * 1.02;
        const share = Math.hypot(fx, fy) / disc;
        const fz = -3 - 0.22 * this.size * Math.sqrt(Math.max(0, 1.05 - share * share));
        const wx = fx * b00 + fy * b10 + fz * b20 + px0;
        const wy = fx * b01 + fy * b11 + fz * b21 + py0;
        const wz = fx * b02 + fy * b12 + fz * b22 + pz0;
        const lnx = (fx / this.size) * 3, lny = (fy / this.size) * 3, lnz = -0.6;
        const n = unit3([
          lnx * b00 + lny * b10 + lnz * b20,
          lnx * b01 + lny * b11 + lnz * b21,
          lnx * b02 + lny * b12 + lnz * b22,
        ]);
        cloud.addPoint(wx, wy, wz, n[0], n[1], n[2], cr, cg, cb, LEAF_M, 0, 0, 1, 0);
      }
    }
  }

  // --- Lily: six recurved tepals, freckled throat, long stamens ---
  class Lily {
    constructor(size, light, rng, density) {
      this.size = size;
      this.light = light;
      this.density = density;
      const base = rng.uniform(0, TAU);
      this.tepals = [];
      // outer three first (narrower), then the inner three (broader)
      for (let i = 0; i < 6; i++) {
        const inner = i >= 3;
        this.tepals.push({
          turn: base + ((i % 3) / 3) * TAU + (inner ? Math.PI / 3 : 0) + rng.uniform(-0.06, 0.06),
          inner,
          length: size * (inner ? 1.42 : 1.5) * rng.uniform(0.95, 1.05),
          half: size * (inner ? 0.44 : 0.33) * rng.uniform(0.95, 1.06),
          recurve: (inner ? 92 : 104) + rng.uniform(-8, 8),
          phase: rng.uniform(0, TAU),
          seed: rng.integers(0, 1 << 20),
        });
      }
      this.stamens = [];
      for (let i = 0; i < 6; i++) {
        this.stamens.push([base + (i / 6) * TAU + 0.5 + rng.uniform(-0.2, 0.2), rng.uniform(0.82, 1.02), rng.uniform(0, TAU)]);
      }
    }

    build(scene, place, axisIn, scale, bloom) {
      const axis = unit3(axisIn);
      const side = unit3(cross3([0.0, 1.0, 0.02], axis));
      const up = cross3(axis, side);
      const toWorld = (x, y, z) => [
        place[0] + (side[0] * x + up[0] * y + axis[0] * z) * scale,
        place[1] + (side[1] * x + up[1] * y + axis[1] * z) * scale,
        place[2] + (side[2] * x + up[2] * y + axis[2] * z) * scale,
      ];
      const cloud = new Cloud(scene);
      for (const tepal of this.tepals) this._tepal(cloud, toWorld, tepal, bloom);
      this._neck(cloud, toWorld);
      const out = smoothstep(0.3, 0.9, bloom);
      if (out > 0) this._stamens(cloud, toWorld, out);
      return cloud;
    }

    _tepal(cloud, toWorld, t, bloom) {
      const open = smoothstep(0, 1, clamp(bloom * (t.inner ? 0.96 : 1.08), 0, 1));
      const closed = 1 - open;
      const size = this.size;
      const uN = Math.ceil(t.length * this.density * 1.25) + 4;
      const vN = Math.ceil(t.half * 2 * this.density * 1.25) + 4;
      const pos = new Float32Array(uN * vN * 3);
      const norm = new Float32Array(uN * vN * 3);
      const cosT = Math.cos(t.turn), sinT = Math.sin(t.turn);
      let radial = size * (0.06 + (t.inner ? 0 : 0.03));
      let height = t.inner ? 3 : 0;
      for (let iu = 0; iu < uN; iu++) {
        const u = iu / (uN - 1);
        // open: a trumpet that curls back at the tips; closed: a long pointed bud
        const deg = (78 - t.recurve * Math.pow(u, 1.8)) * open + (84 + 24 * u * u) * closed;
        const bend = deg * DEG2RAD;
        const cosB = Math.cos(bend), sinB = Math.sin(bend);
        if (iu > 0) {
          const step = (t.length * (0.8 + 0.2 * open)) / (uN - 1);
          radial += cosB * step;
          height += sinB * step;
        }
        const rise = Math.sin((Math.PI / 2) * Math.min(1, u / 0.55));
        const taper = u > 0.5 ? Math.pow(Math.max(0, 1 - Math.pow((u - 0.5) / 0.5, 2)), 0.9) : 1;
        const half = t.half * (0.2 + 0.8 * rise) * taper * (0.62 + 0.38 * open);
        for (let iv = 0; iv < vN; iv++) {
          const v = -1 + (2 * iv) / (vN - 1);
          const ruffle = size * 0.07 * Math.sin(17 * u + t.phase + v) * Math.abs(v * v * v) * u * open;
          const relief = half * (0.42 * v * v - 0.1 * Math.exp(-v * v / 0.02)) + ruffle;
          const r = radial - sinB * relief;
          const h = height + cosB * relief;
          const shift = half * v;
          const p = toWorld(r * cosT - shift * sinT, r * sinT + shift * cosT, h);
          pos.set(p, (iu * vN + iv) * 3);
        }
      }
      surfaceNormalsGrid(pos, uN, vN, norm);

      const noise = new RNG(t.seed);
      const freckles = [];
      for (let i = 0; i < 16; i++) freckles.push([noise.uniform(0.16, 0.62), noise.uniform(-0.62, 0.62)]);
      for (let iu = 0; iu < uN; iu++) {
        const u = iu / (uN - 1);
        const nook = 0.5 + 0.5 * smoothstep(0, 0.45, u);
        for (let iv = 0; iv < vN; iv++) {
          const v = -1 + (2 * iv) / (vN - 1);
          // pink flame down the middle, white margins
          const flame = clamp((1 - smoothstep(0.25, 0.92, Math.abs(v))) * (1 - smoothstep(0.6, 0.98, u)) * 1.25, 0, 1);
          let c = mix3(LILY_WHITE, LILY_PINK, flame);
          c = mix3(c, LILY_THROAT, 1 - smoothstep(0.08, 0.3, u));
          const midrib = Math.exp(-Math.pow(v / 0.07, 2));
          c = mix3(c, u < 0.4 ? LILY_THROAT : LILY_WHITE, midrib * 0.55);
          for (const [fu, fv] of freckles) {
            if (Math.pow((u - fu) / 0.022, 2) + Math.pow((v - fv) / 0.07, 2) < 1) { c = LILY_FRECKLE; break; }
          }
          const vein = 1 + 0.07 * Math.sin(21 * v + t.phase) * u;
          const mul = vein * this.light * (t.inner ? 1 : 0.93);
          const i = (iu * vN + iv) * 3;
          cloud.addPoint(pos[i], pos[i + 1], pos[i + 2], norm[i], norm[i + 1], norm[i + 2],
            c[0] * mul, c[1] * mul, c[2] * mul, LILY_M, 0.3, 0.2 * (1 - u), nook, 0.8);
        }
      }
    }

    // smooth green tube that joins the flower to its stem
    _neck(cloud, toWorld) {
      const length = this.size * 0.62, top = this.size * 0.17;
      const hN = Math.ceil(length * this.density) + 3;
      const aN = Math.ceil(TAU * top * this.density) + 4;
      for (let ih = 0; ih < hN; ih++) {
        const t = ih / (hN - 1);
        const r = top * (1 - 0.6 * t);
        const z = 4 - length * t;
        for (let ia = 0; ia < aN; ia++) {
          const a = (ia / (aN - 1)) * TAU;
          const p = toWorld(r * Math.cos(a), r * Math.sin(a), z);
          const q = toWorld(2 * r * Math.cos(a), 2 * r * Math.sin(a), z);
          const n = unit3([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
          const mul = this.light * (1 + 0.1 * Math.cos(3 * a));
          cloud.addPoint(p[0], p[1], p[2], n[0], n[1], n[2],
            LEAF_COLOR[0] * mul * 1.15, LEAF_COLOR[1] * mul * 1.15, LEAF_COLOR[2] * mul, LEAF_M, 0.2, 0, 1, 0);
        }
      }
    }

    _ball(cloud, centre, radius, color, kind, glow) {
      const n = Math.ceil(radius * 2 * this.density) + 3;
      for (let iy = 0; iy < n; iy++) {
        const y = -1 + (2 * iy) / (n - 1);
        for (let ix = 0; ix < n; ix++) {
          const x = -1 + (2 * ix) / (n - 1);
          if (x * x + y * y > 1) continue;
          const z = Math.sqrt(1 - x * x - y * y);
          cloud.addPoint(centre[0] + x * radius, centre[1] + y * radius, centre[2] + z * radius, x, y, z,
            color[0], color[1], color[2], kind, 0.2, glow, 1, 0);
        }
      }
    }

    _stamens(cloud, toWorld, out) {
      const all = [...this.stamens, [this.stamens[0][0] + 0.5, 1.2, 0]]; // last one is the pistil
      all.forEach(([turn, reach, phase], index) => {
        const pistil = index === all.length - 1;
        const length = this.size * 1.12 * reach * (0.5 + 0.5 * out);
        const steps = Math.ceil(length * this.density * 1.6) + 4;
        let end = null;
        for (let i = 0; i < steps; i++) {
          const t = i / (steps - 1);
          const spread = this.size * (pistil ? 0.16 : 0.46) * Math.pow(t, 1.6) * out;
          end = toWorld(spread * Math.cos(turn), spread * Math.sin(turn) + 7 * Math.sin(3 * t + phase) * t, 6 + length * t);
          this._ball(cloud, end, 1.5, FILAMENT, STEM_M, 0.15);
        }
        if (pistil) this._ball(cloud, end, 4.4, FILAMENT, POLLEN_M, 0.2);
        else for (let j = -2; j <= 2; j++) {
          this._ball(cloud, [end[0] - Math.sin(turn) * j * 2.1, end[1] + Math.cos(turn) * j * 2.1, end[2] + 1], 2.9, ANTHER, POLLEN_M, 0.25);
        }
      });
    }
  }

  function addTube(cloud, line, radii, colors, density, rng) {
    let maxR = 0;
    for (let i = 0; i < radii.length; i++) if (radii[i] > maxR) maxR = radii[i];
    const vCount = Math.ceil(2 * maxR * density) + 2;
    const knots = new Float32Array(7);
    for (let k = 0; k < 7; k++) knots[k] = rng.uniform(-1, 1);
    const grain = new Float32Array(vCount);
    const vVals = new Float32Array(vCount);
    const vSqrt = new Float32Array(vCount);
    for (let j = 0; j < vCount; j++) {
      const v = -1 + (2 * j) / (vCount - 1);
      vVals[j] = v;
      vSqrt[j] = Math.sqrt(Math.max(0, 1 - v * v));
      const pos = ((v + 1) * 0.5) * 6;
      const idx = Math.min(Math.floor(pos), 5);
      const frac = pos - idx;
      grain[j] = 1 + 0.16 * (knots[idx] * (1 - frac) + knots[idx + 1] * frac);
    }

    const n = line.length;
    for (let i = 0; i < n; i++) {
      const p0 = line[i > 0 ? i - 1 : 0];
      const p1 = line[i < n - 1 ? i + 1 : n - 1];
      const along = unit3([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]);
      const side = unit3(cross3(along, [0, 0, 1]));
      let front = cross3(side, along);
      if (front[2] < 0) front = [-front[0], -front[1], -front[2]];
      const pt = line[i];
      const rad = radii[i];
      const col = colors[i];
      for (let j = 0; j < vCount; j++) {
        const v = vVals[j], sv = vSqrt[j], g = grain[j];
        const nx = side[0] * v + front[0] * sv;
        const ny = side[1] * v + front[1] * sv;
        const nz = side[2] * v + front[2] * sv;
        cloud.addPoint(
          pt[0] + nx * rad, pt[1] + ny * rad, pt[2] + nz * rad,
          nx, ny, nz, col[0] * g, col[1] * g, col[2] * g,
          STEM_M, 0.22, 0, 1, 0
        );
      }
    }
  }

  // --- Scene ---
  class Scene {
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.k = width / (FRAME_WIDTH * VIEW_WIDTH);
      this.shiftX = width / 2 - CAMERA_CENTER[0] * this.k;
      this.shiftY = height / 2 - CAMERA_CENTER[1] * this.k;
      this.density = this.k * DENSITY;

      const totalPx = width * height;
      this.scratchSlot = new Int32Array(totalPx).fill(-1);
      this.scratchCap = 65536;
      this.scratchTouched = new Int32Array(this.scratchCap);
      this.scratchDepth = new Float32Array(this.scratchCap);
      this.scratchTraits = new Float32Array(this.scratchCap * CHANNELS);
      this.scratchKinds = new Uint8Array(this.scratchCap);

      this.daisies = FLOWERS.map(([, , size, light], i) => new Daisy(size, light, new RNG(SEED, i), this.density));
      this.lilies = LILIES.map(([, , size, light], i) => new Lily(size, light, new RNG(SEED, 200 + i), this.density));

      const rng = new RNG(SEED, 50);
      const order = FLOWERS.map(([p], i) => [p[0] - 0.35 * p[1], i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      this.turnOrder = new Float32Array(FLOWERS.length);
      for (let i = 0; i < order.length; i++) this.turnOrder[order[i]] = i / (order.length - 1);
      const perm = rng.permutation(FLOWERS.length);
      this.riseStart = new Float32Array(FLOWERS.length);
      for (let i = 0; i < FLOWERS.length; i++) this.riseStart[i] = (RISE_STAGGER * perm[i]) / (FLOWERS.length - 1);

      const cOrder = LILIES.map(([p], i) => [p[0] - 0.35 * p[1], i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      this.lilyTurnOrder = new Float32Array(LILIES.length);
      for (let i = 0; i < cOrder.length; i++) this.lilyTurnOrder[cOrder[i]] = i / Math.max(1, cOrder.length - 1);
      const cPerm = rng.permutation(LILIES.length);
      this.lilyRiseStart = new Float32Array(LILIES.length);
      for (let i = 0; i < LILIES.length; i++) {
        this.lilyRiseStart[i] = 0.12 + (RISE_STAGGER * 0.8 * cPerm[i]) / Math.max(1, LILIES.length - 1);
      }

      this.stems = FLOWERS.map(([place, axis, size], i) => {
        const u = unit3(axis);
        const head = [place[0] - 0.20 * size * u[0], place[1] - 0.20 * size * u[1], place[2] - 0.20 * size * u[2]];
        return this._stem(head, u, FEET[i], rng);
      });
      this.lilyStems = LILIES.map(([place, axis, size], i) => {
        const u = unit3(axis);
        const head = [place[0] - 0.32 * size * u[0], place[1] - 0.32 * size * u[1], place[2] - 0.32 * size * u[2]];
        return this._stem(head, u, LILY_FEET[i], rng);
      });
      this.extras = EXTRA_STEMS.map(([head, foot]) => this._stem(head, [0, -1, 0.1], foot, rng));

      this.cache = new Map();
      this.lilyCache = new Map();
      this.stillCache = null;
      this.sceneCacheKey = null;
      this.sceneCacheVal = null;

      this._buildSway();
      this._buildSpecks(new RNG(SEED, 60));
      this._buildDrifters(new RNG(SEED, 61));
    }

    growScratch() {
      const next = this.scratchCap * 2;
      const grow = (arr, stride = 1) => {
        const out = new arr.constructor(next * stride);
        out.set(arr);
        return out;
      };
      this.scratchTouched = grow(this.scratchTouched);
      this.scratchDepth = grow(this.scratchDepth);
      this.scratchTraits = grow(this.scratchTraits, CHANNELS);
      this.scratchKinds = grow(this.scratchKinds);
      this.scratchCap = next;
    }

    _stem(head, axis, foot, rng) {
      const tie = [
        KNOT[0] + clamp((head[0] - KNOT[0]) * 0.10, -11, 11),
        KNOT[1],
        KNOT[2] + clamp(0.15 * head[2], -9, 9),
      ];
      const base = [foot, rng.uniform(FOOT_HEIGHT[0], FOOT_HEIGHT[1]), rng.uniform(-4, 14)];
      const dist = Math.hypot(head[0] - KNOT[0], head[1] - KNOT[1], head[2] - KNOT[2]);
      const dir = unit3([0.5 * axis[0], 0.5 * axis[1] - 1.0, 0.5 * axis[2]]);
      const neck = [head[0] - 0.30 * dist * dir[0], head[1] - 0.30 * dist * dir[1], head[2] - 0.30 * dist * dir[2]];
      const mid1 = [(base[0] + tie[0]) * 0.5, (base[1] + tie[1]) * 0.5, (base[2] + tie[2]) * 0.5];
      const mid2 = [(tie[0] + neck[0]) * 0.5, (tie[1] + neck[1]) * 0.5, (tie[2] + neck[2]) * 0.5];
      return splineSample([base, mid1, tie, mid2, neck, head], 64);
    }

    _buildSway() {
      const rng = new RNG(SEED, 70);
      const anchors = FLOWERS.map(([p]) => [p[0], p[1], SWAY, 0.0]);
      for (const [p] of LILIES) anchors.push([p[0], p[1], SWAY * 0.85, 0.1]);
      anchors.push(
        [150, 470, 2.2, 0.2], [585, 475, 2.2, 0.5], [368, 370, 2.0, 0.3],
        [KNOT[0], KNOT[1], 0.0, 0.0], [270, 925, 1.6, 0.0], [505, 930, 1.6, 0.0],
        [355, 1090, 1.0, 0.0], [370, 1270, 0.0, 0.0],
        [260, 1190, TAIL_SWAY, 1.0], [462, 1180, TAIL_SWAY, 1.4]
      );
      this.swayCount = anchors.length;
      this.swaySize = new Float32Array(this.swayCount);
      this.swayLate = new Float32Array(this.swayCount);
      for (let i = 0; i < this.swayCount; i++) {
        this.swaySize[i] = anchors[i][2];
        this.swayLate[i] = anchors[i][3] + rng.uniform(-0.6, 0.6);
      }
      this.swayShrink = 8;
      this.swayRows = Math.ceil(this.height / this.swayShrink) + 1;
      this.swayCols = Math.ceil(this.width / this.swayShrink) + 1;
      this.swayWeight = new Float32Array(this.swayRows * this.swayCols * this.swayCount);
      const invR2 = 1 / (SWAY_REACH * SWAY_REACH);
      for (let r = 0; r < this.swayRows; r++) {
        const y = (r * this.swayShrink - this.shiftY) / this.k;
        for (let c = 0; c < this.swayCols; c++) {
          const x = (c * this.swayShrink - this.shiftX) / this.k;
          const base = (r * this.swayCols + c) * this.swayCount;
          let sum = 0.02;
          for (let a = 0; a < this.swayCount; a++) {
            const dx = x - anchors[a][0], dy = y - anchors[a][1];
            const w = Math.exp(-(dx * dx + dy * dy) * invR2);
            this.swayWeight[base + a] = w;
            sum += w;
          }
          const inv = 1 / sum;
          for (let a = 0; a < this.swayCount; a++) this.swayWeight[base + a] *= inv;
        }
      }
      this.bend = new Float32Array(this.swayRows * this.swayCols * 2);
    }

    _buildSpecks(rng) {
      this.moteX = new Float32Array(MOTES);
      this.moteY = new Float32Array(MOTES);
      this.moteRise = new Float32Array(MOTES);
      this.moteDrift = new Float32Array(MOTES);
      this.motePhase = new Float32Array(MOTES);
      this.moteRate = new Int32Array(MOTES);
      this.moteSize = new Float32Array(MOTES);
      for (let i = 0; i < MOTES; i++) {
        const owner = rng.integers(0, FLOWERS.length);
        const c = FLOWERS[owner][0];
        this.moteX[i] = c[0] + rng.normal(0, 1) * 78;
        this.moteY[i] = c[1] + rng.normal(0, 1) * 50;
        this.moteRise[i] = rng.uniform(MOTE_RISE[0], MOTE_RISE[1]);
        this.moteDrift[i] = rng.uniform(-26, 26);
        this.motePhase[i] = rng.random();
        this.moteRate[i] = rng.integers(1, 3);
        this.moteSize[i] = rng.uniform(MOTE_SIZE[0], MOTE_SIZE[1]);
      }

      this.sparkleX = new Float32Array(SPARKLES);
      this.sparkleY = new Float32Array(SPARKLES);
      this.sparklePhase = new Float32Array(SPARKLES);
      this.sparkleRate = new Int32Array(SPARKLES);
      this.sparkleReach = new Float32Array(SPARKLES);
      this.sparkleStart = new Float32Array(SPARKLES);
      for (let i = 0; i < SPARKLES; i++) {
        if (i % 5 === 4) {
          const [place, , size] = LILIES[i % LILIES.length];
          const angle = rng.uniform(0, TAU);
          const dist = size * rng.uniform(0.35, 1.00);
          this.sparkleX[i] = place[0] + dist * Math.cos(angle);
          this.sparkleY[i] = place[1] + dist * Math.sin(angle);
        } else if (i % 4 === 3) {
          const rows = SATIN[rng.choice([0, 1, 3, 4])][0];
          const p = patchPoint(rows, rng.uniform(0.3, 1), rng.uniform(-0.8, 0.8));
          this.sparkleX[i] = p[0];
          this.sparkleY[i] = p[1];
        } else {
          const [place, , size] = FLOWERS[i % FLOWERS.length];
          const angle = rng.uniform(0, TAU);
          const dist = size * rng.uniform(0.80, 1.25);
          this.sparkleX[i] = place[0] + dist * Math.cos(angle);
          this.sparkleY[i] = place[1] + dist * 0.85 * Math.sin(angle);
        }
        this.sparklePhase[i] = rng.random();
        this.sparkleRate[i] = rng.integers(SPARKLE_RATE[0], SPARKLE_RATE[1]);
        this.sparkleReach[i] = SPARKLE_REACH[0] + (SPARKLE_REACH[1] - SPARKLE_REACH[0]) * Math.pow(rng.random(), 1.6);
        this.sparkleStart[i] = rng.uniform(SPARKLE_TIMES[0], SPARKLE_TIMES[1]);
      }
    }

    _buildDrifters(rng) {
      const permX = rng.permutation(DRIFTERS);
      const permFront = rng.permutation(DRIFTERS);
      this.driftX = new Float32Array(DRIFTERS);
      this.driftPhase = new Float32Array(DRIFTERS);
      this.driftRate = new Int32Array(DRIFTERS);
      this.driftSwing = new Float32Array(DRIFTERS);
      this.driftSpin = new Array(DRIFTERS);
      this.driftTurns = new Array(DRIFTERS);
      this.driftFront = new Uint8Array(DRIFTERS);
      this.driftLen = new Float32Array(DRIFTERS);

      for (let i = 0; i < DRIFTERS; i++) {
        this.driftX[i] = CAMERA_CENTER[0] + FRAME_WIDTH * ((permX[i] + rng.random()) / DRIFTERS - 0.5);
        this.driftPhase[i] = (i + rng.uniform(0, 0.6)) / DRIFTERS;
        this.driftRate[i] = rng.choice([1, 2, 2]);
        this.driftSwing[i] = rng.uniform(DRIFT_SWING[0], DRIFT_SWING[1]);
        this.driftSpin[i] = [rng.uniform(0, TAU), rng.uniform(0, TAU), rng.uniform(0, TAU)];
        this.driftTurns[i] = [rng.choice([-2, -1, 1, 2]), rng.choice([-2, -1, 1, 2]), rng.choice([-2, -1, 1, 2])];
        this.driftFront[i] = permFront[i] < DRIFT_FRONT * DRIFTERS ? 1 : 0;
        this.driftLen[i] = rng.uniform(DRIFT_LENGTH[0], DRIFT_LENGTH[1]) * (this.driftFront[i] ? 1.15 : 0.85);
      }

      this.driftU = Math.ceil(1.15 * DRIFT_LENGTH[1] * 1.3 * this.density) + 3;
      this.driftV = Math.ceil(2.6 * DRIFT_LENGTH[1] * DRIFT_WIDTH * 1.3 * this.density) + 4;
      this.driftBaseShape = new Float32Array(this.driftU * this.driftV * 3);
      this.driftColor = new Float32Array(this.driftU * this.driftV * 3);
      for (let iu = 0; iu < this.driftU; iu++) {
        const u = iu / (this.driftU - 1);
        const half = DRIFT_WIDTH * (0.45 + 0.62 * smoothstep(0, 0.62, u)) * Math.pow(clamp(1 - Math.pow(clamp((u - 0.6) / 0.4, 0, 1), 2.6), 0, 1), 0.55);
        const c = mix3(mix3(PETAL_BASE, PETAL_MID, smoothstep(0.04, 0.32, u)), PETAL_COLOR, smoothstep(0.45, 0.92, u));
        for (let iv = 0; iv < this.driftV; iv++) {
          const v = -1 + (2 * iv) / (this.driftV - 1);
          const idx = (iu * this.driftV + iv) * 3;
          this.driftBaseShape[idx] = half * v;
          this.driftBaseShape[idx + 1] = u - 0.5;
          this.driftBaseShape[idx + 2] = 0.55 * (u - 0.5) * (u - 0.5) + 0.5 * half * v * v;
          const rib = 1 - 0.14 * Math.pow(Math.cos(2.0 * Math.PI * v), 2);
          this.driftColor[idx] = c[0] * rib;
          this.driftColor[idx + 1] = c[1] * rib;
          this.driftColor[idx + 2] = c[2] * rib;
        }
      }
      this._driftPos = new Float32Array(this.driftU * this.driftV * 3);
      this._driftNorm = new Float32Array(this.driftU * this.driftV * 3);
    }

    _dusk(turn, order = 0.5) {
      const late = DUSK_STAGGER * (order - 0.5);
      const asleep = smoothstep(DUSK_TIMES[0] + late, DUSK_TIMES[1] + late, turn);
      return asleep * (1 - smoothstep(DAWN_TIMES[0] + late, DAWN_TIMES[1] + late, turn));
    }

    _flower(index, seconds, turn) {
      const [place, axis, size] = FLOWERS[index];
      if (seconds >= INTRO_SECONDS) {
        const level = Math.round((1 - DUSK_CLOSE * this._dusk(turn, this.turnOrder[index])) * BLOOM_STEPS);
        this.blooms.push(level / BLOOM_STEPS);
        const cached = this.cache.get(index);
        if (!cached || cached.level !== level) {
          this.cache.set(index, {
            level,
            part: this.daisies[index].build(this, place, axis, 1.0, level / BLOOM_STEPS).flatten(),
          });
        }
        return this.cache.get(index).part;
      }

      const grown = 1 - Math.pow(1 - progress([this.riseStart[index], this.riseStart[index] + RISE_SECONDS], seconds), 2.2);
      const start = BLOOM_TIMES[0] + (BLOOM_TIMES[1] - BLOOM_TIMES[0]) * this.turnOrder[index];
      const bloom = 1 - Math.pow(1 - smoothstep(start, start + BLOOM_SECONDS, seconds), 1.6);
      this.blooms.push(bloom);
      if (grown <= 0) return null;

      const before = splinePoint(this.stems[index], Math.max(0.0, grown - 0.06));
      const head = splinePoint(this.stems[index], grown);
      const settle = smoothstep(0.55, 1.0, grown);
      const dir = unit3([head[0] - before[0], head[1] - before[1], head[2] - before[2] + 1e-3]);
      const ax = unit3(axis);
      const facing = unit3([
        dir[0] * (1 - settle) + ax[0] * settle,
        dir[1] * (1 - settle) + ax[1] * settle,
        dir[2] * (1 - settle) + ax[2] * settle,
      ]);
      const scale = 0.34 + 0.40 * grown + 0.26 * bloom;
      const center = [
        head[0] + 0.20 * size * scale * facing[0],
        head[1] + 0.20 * size * scale * facing[1],
        head[2] + 0.20 * size * scale * facing[2],
      ];
      const landed = progress([start + BLOOM_SECONDS - 0.1, start + BLOOM_SECONDS + 0.3], seconds);
      this.heads.push([center, Math.max((1 - bloom) * Math.min(1.0, 5 * grown), LANDING_LIGHT * Math.sin(Math.PI * landed))]);
      return this.daisies[index].build(this, center, facing, scale, bloom, seconds - start).flatten();
    }

    _lily(index, seconds, turn) {
      const [place, axis, size] = LILIES[index];
      if (seconds >= INTRO_SECONDS) {
        const level = Math.round((1 - LILY_DUSK_CLOSE * this._dusk(turn, this.lilyTurnOrder[index])) * BLOOM_STEPS);
        this.blooms.push(level / BLOOM_STEPS);
        const cached = this.lilyCache.get(index);
        if (!cached || cached.level !== level) {
          this.lilyCache.set(index, {
            level,
            part: this.lilies[index].build(this, place, axis, 1.0, level / BLOOM_STEPS).flatten(),
          });
        }
        return this.lilyCache.get(index).part;
      }

      const grown = 1 - Math.pow(1 - progress([this.lilyRiseStart[index], this.lilyRiseStart[index] + RISE_SECONDS], seconds), 2.2);
      const start = BLOOM_TIMES[0] + 0.1 + (BLOOM_TIMES[1] - BLOOM_TIMES[0]) * this.lilyTurnOrder[index];
      const bloom = 1 - Math.pow(1 - smoothstep(start, start + BLOOM_SECONDS * 0.9, seconds), 1.6);
      this.blooms.push(bloom);
      if (grown <= 0) return null;

      const before = splinePoint(this.lilyStems[index], Math.max(0.0, grown - 0.06));
      const head = splinePoint(this.lilyStems[index], grown);
      const settle = smoothstep(0.55, 1.0, grown);
      const dir = unit3([head[0] - before[0], head[1] - before[1], head[2] - before[2] + 1e-3]);
      const ax = unit3(axis);
      const facing = unit3([
        dir[0] * (1 - settle) + ax[0] * settle,
        dir[1] * (1 - settle) + ax[1] * settle,
        dir[2] * (1 - settle) + ax[2] * settle,
      ]);
      const scale = 0.34 + 0.40 * grown + 0.26 * bloom;
      const center = [
        head[0] + 0.32 * size * scale * facing[0],
        head[1] + 0.32 * size * scale * facing[1],
        head[2] + 0.32 * size * scale * facing[2],
      ];
      return this.lilies[index].build(this, center, facing, scale, bloom).flatten();
    }

    _wrapper(seconds) {
      const cloud = new Cloud(this);
      const panels = [
        // frilled tissue peeking out behind the paper
        { rows: WRAP_BACK_CENTER, z0: -40, z1: -110, cup: 16, pleats: 11, pleatAmp: 9.0, inner: true, color: WRAP_TISSUE, spread: 1.045, frill: 0.035, lobes: 7, plain: true, shade: 0.86, uScale: 560, vScale: 460 },
        { rows: WRAP_BACK_LEFT, z0: -34, z1: -96, cup: 12, pleats: 9, pleatAmp: 8.0, inner: true, color: WRAP_TISSUE, spread: 1.05, frill: 0.045, lobes: 5, plain: true, shade: 0.82, uScale: 510, vScale: 350 },
        { rows: WRAP_BACK_RIGHT, z0: -32, z1: -92, cup: 12, pleats: 9, pleatAmp: 8.0, inner: true, color: WRAP_TISSUE, spread: 1.05, frill: 0.045, lobes: 5, plain: true, shade: 0.84, uScale: 510, vScale: 350 },
        { rows: WRAP_BACK_CENTER, z0: -26, z1: -88, cup: 18, pleats: 5, pleatAmp: 6.0, inner: true, shade: 0.90, uScale: 520, vScale: 420 },
        { rows: WRAP_BACK_LEFT, z0: -22, z1: -72, cup: 14, pleats: 4, pleatAmp: 5.5, inner: true, shade: 0.94, uScale: 480, vScale: 320 },
        { rows: WRAP_BACK_RIGHT, z0: -20, z1: -68, cup: 14, pleats: 4, pleatAmp: 5.5, inner: true, shade: 0.96, uScale: 480, vScale: 320 },
        { rows: WRAP_SKIRT_BACK, z0: -22, z1: -34, cup: -10, pleats: 6, pleatAmp: 5.0, inner: false, shade: 0.72, uScale: 260, vScale: 240 },
        { rows: WRAP_FRONT_LEFT, z0: 26, z1: 36, cup: -12, pleats: 4, pleatAmp: 4.2, inner: false, shade: 0.98, uScale: 250, vScale: 250 },
        { rows: WRAP_FRONT_RIGHT, z0: 30, z1: 40, cup: -12, pleats: 4, pleatAmp: 4.2, inner: false, shade: 1.00, uScale: 250, vScale: 250 },
        { rows: WRAP_SKIRT_FRONT, z0: 25, z1: 18, cup: -14, pleats: 7, pleatAmp: 5.2, inner: false, shade: 0.94, uScale: 250, vScale: 230 },
      ];
      const moves = [ // start, duration, lean while folded
        [0.45, 1.3, 0], [0.6, 1.3, -0.5], [0.7, 1.3, 0.5],
        [0.8, 1.3, 0], [1.0, 1.3, -0.45], [1.15, 1.3, 0.45],
        [1.6, 1.1, 0], [1.8, 1.2, -0.7], [2.1, 1.2, 0.7],
        [2.3, 1.1, 0],
      ];
      for (let i = 0; i < panels.length; i++) {
        const [start, length, swing] = moves[i];
        const t = clamp((seconds - start) / length, 0, 1);
        if (t <= 0) continue;
        this._paperSheet(cloud, panels[i], t, swing, new RNG(SEED, 300 + i));
      }
      return cloud;
    }

    _paperSheet(cloud, spec, t, swing, rng) {
      const { rows, z0, z1, cup, pleats, pleatAmp, inner, shade, uScale, vScale, color, spread = 1, frill = 0.028, lobes = 4, plain = false } = spec;
      const uN = Math.ceil(uScale * this.density) + 4;
      const vN = Math.ceil(vScale * this.density) + 4;
      const pos = new Float32Array(uN * vN * 3);
      const norm = new Float32Array(uN * vN * 3);
      const p0 = rng.uniform(0, TAU), p1 = rng.uniform(0, TAU);

      const cache = new Map();
      const splineCols = (w) => {
        const key = Math.round((0.5 + 0.5 * w) * 2000);
        let col = cache.get(key);
        if (!col) cache.set(key, (col = rows.map(row => splinePoint(row, key / 2000))));
        return col;
      };

      // each sheet rises out of the tie still folded shut, then fans open
      const rise = 1 - Math.pow(1 - clamp(t / 0.75, 0, 1), 3);
      const k = clamp((t - 0.15) / 0.85, 0, 1) - 1;
      const fan = 1 + 2.2 * k * k * k + 1.2 * k * k; // opens with a soft overshoot
      const shut = Math.max(0, 1 - fan);
      const turn = swing * shut;
      const cosR = Math.cos(turn), sinR = Math.sin(turn);
      const open = 0.12 + 0.88 * fan;
      for (let iu = 0; iu < uN; iu++) {
        const u = iu / (uN - 1);
        for (let iv = 0; iv < vN; iv++) {
          const w = -1 + (2 * iv) / (vN - 1);
          const flat = splinePoint(splineCols(w), u);
          const uCurve = Math.pow(u, 0.95);
          const pleatFade = smoothstep(0.0, 0.28, u);
          const scallop = spread * (1 - frill * smoothstep(0.78, 1, u) * (1 - Math.abs(Math.sin(lobes * 0.5 * Math.PI * (w + 1)))));
          const x = (flat[0] - KNOT[0]) * scallop * open * (0.3 + 0.7 * rise);
          const y = (flat[1] - KNOT[1]) * scallop * rise;
          const baseZ = z0 + (z1 - z0) * uCurve;
          const bowl = cup * (1 - w * w) * (0.25 + 0.75 * u);
          const fold = (0.8 + 1.2 * shut) * pleatAmp * (0.35 + 0.65 * u) * Math.sin(pleats * Math.PI * w + p0 + 0.8 * u) * pleatFade;
          const crinkle = 1.2 * Math.sin(9.0 * w - 3.5 * u + p1) * u;
          const z = baseZ + bowl + fold + crinkle + 34 * shut * u;
          const idx = (iu * vN + iv) * 3;
          pos[idx] = KNOT[0] + x * cosR - y * sinR;
          pos[idx + 1] = KNOT[1] + x * sinR + y * cosR;
          pos[idx + 2] = z;
        }
      }

      surfaceNormalsGrid(pos, uN, vN, norm);
      const baseCol = color || (inner ? WRAP_INNER : WRAP_OUTER);
      const grain = new RNG(SEED, 400);
      for (let iu = 0; iu < uN; iu++) {
        const u = iu / (uN - 1);
        const waistShade = 0.66 + 0.34 * smoothstep(0.0, 0.28, u);
        const topTrim = smoothstep(0.955, 0.985, u);
        for (let iv = 0; iv < vN; iv++) {
          const w = -1 + (2 * iv) / (vN - 1);
          const sideTrim = smoothstep(0.94, 0.98, Math.abs(w));
          const second = Math.max(
            Math.exp(-Math.pow((u - 0.915) / 0.008, 2)),
            Math.exp(-Math.pow((Math.abs(w) - 0.87) / 0.014, 2)) * smoothstep(0.1, 0.3, u));
          const trimAmt = plain ? 0 : Math.max(topTrim, sideTrim, second);
          const crease = (1 + 0.09 * Math.cos(pleats * Math.PI * w + p0 + 0.8 * u) * u) * grain.uniform(0.95, 1.05);
          const c = mix3(baseCol, WRAP_TRIM, trimAmt);
          const mul = shade * waistShade * crease;
          const nook = 0.55 + 0.45 * smoothstep(0.0, 0.30, u);
          const idx = (iu * vN + iv) * 3;
          cloud.addPoint(
            pos[idx], pos[idx + 1], pos[idx + 2],
            norm[idx], norm[idx + 1], norm[idx + 2],
            c[0] * mul, c[1] * mul, c[2] * mul,
            WRAP_M, trimAmt > 0.4 ? 0.35 : 0.05, 0, nook, 0.18
          );
        }
      }
    }

    _greens(seconds) {
      const cloud = new Cloud(this);
      const rng = new RNG(SEED, 80);
      const allStems = [...this.stems, ...this.extras, ...this.lilyStems];
      const starts = [...this.riseStart];
      for (let i = 0; i < this.extras.length; i++) {
        starts.push(0.1 + (0.4 * i) / Math.max(1, this.extras.length - 1));
      }
      for (let i = 0; i < this.lilyRiseStart.length; i++) starts.push(this.lilyRiseStart[i]);
      const lilyStartIdx = this.stems.length + this.extras.length;

      for (let s = 0; s < allStems.length; s++) {
        const grown = 1 - Math.pow(1 - progress([starts[s], starts[s] + RISE_SECONDS], seconds), 2.2);
        const grain = new RNG(rng.integers(0, 1 << 30), 0);
        if (grown <= 0.01) continue;
        const count = Math.max(2, Math.ceil(760 * grown * this.density));
        const pts = splineSample(allStems[s], count, grown);
        const radii = new Float32Array(count);
        const colors = new Array(count);
        const shade = 0.72 + 0.28 * grain.random();
        const radScale = s >= lilyStartIdx ? 0.78 : 1.0;
        for (let i = 0; i < count; i++) {
          const t = (i / (count - 1)) * grown;
          radii[i] = STEM_RADIUS * radScale * (1.08 - 0.22 * t);
          const c = mix3(CUT_COLOR, STEM_COLOR, smoothstep(0.0, 0.05, t));
          colors[i] = [c[0] * shade, c[1] * shade, c[2] * shade];
        }
        addTube(cloud, pts, radii, colors, this.density, grain);
      }

      const grown = smoothstep(LEAF_TIMES[0], LEAF_TIMES[1], seconds);
      if (grown > 0) {
        for (const [base, tip, width, bend] of LEAVES) this._leaf(cloud, base, tip, width, bend, grown);
        for (const [center, radius, count] of BLOSSOMS) this._blossom(cloud, center, radius * grown, count, rng);
      }
      return cloud;
    }

    _leaf(cloud, base, tip, width, bend, grown) {
      const span = [(tip[0] - base[0]) * grown, (tip[1] - base[1]) * grown, (tip[2] - base[2]) * grown];
      const len = Math.hypot(span[0], span[1], span[2]);
      const uN = Math.ceil(1.2 * len * this.density) + 3;
      const vN = Math.ceil(2 * width * this.density) + 4;
      const side = unit3([-span[1], span[0], 0.0]);
      const pos = new Float32Array(uN * vN * 3);
      const norm = new Float32Array(uN * vN * 3);

      for (let iu = 0; iu < uN; iu++) {
        const u = iu / (uN - 1);
        const sinU = Math.sin(Math.PI * u);
        const lx = base[0] + span[0] * u + side[0] * bend * grown * sinU;
        const ly = base[1] + span[1] * u + side[1] * bend * grown * sinU;
        const lz = base[2] + span[2] * u + 6 * sinU;
        const half = width * grown * Math.pow(Math.max(0, Math.sin(3.14 * (0.08 + 0.92 * u))), 0.8);
        for (let iv = 0; iv < vN; iv++) {
          const v = -1 + (2 * iv) / (vN - 1);
          const idx = (iu * vN + iv) * 3;
          pos[idx] = lx + side[0] * half * v;
          pos[idx + 1] = ly + side[1] * half * v;
          pos[idx + 2] = lz + 0.35 * half * Math.abs(v);
        }
      }
      surfaceNormalsGrid(pos, uN, vN, norm);
      for (let iu = 0; iu < uN; iu++) {
        const u = iu / (uN - 1);
        for (let iv = 0; iv < vN; iv++) {
          const v = -1 + (2 * iv) / (vN - 1);
          const vein = 1 + 0.25 * Math.exp(-Math.pow(v / 0.10, 2)) + 0.10 * Math.sin(26 * u - 5 * Math.abs(v));
          const idx = (iu * vN + iv) * 3;
          cloud.addPoint(
            pos[idx], pos[idx + 1], pos[idx + 2],
            norm[idx], norm[idx + 1], norm[idx + 2],
            LEAF_COLOR[0] * vein, LEAF_COLOR[1] * vein, LEAF_COLOR[2] * vein,
            LEAF_M, 0.18, 0, 1, 0.5
          );
        }
      }
    }

    _blossom(cloud, center, radius, count, rng) {
      const size = 0.27 * radius;
      const steps = Math.ceil(2.4 * size * this.density) + 3;
      const pos = new Float32Array(steps * steps * 3);
      const norm = new Float32Array(steps * steps * 3);

      for (let b = 0; b < count; b++) {
        const way = unit3([rng.normal(0, 1), rng.normal(0, 1) - 0.3, rng.normal(0, 1) + 0.8]);
        const p1 = rng.uniform(0, TAU), p2 = rng.uniform(0, TAU);
        const mul = rng.uniform(0.6, 1.1);
        const cx = center[0] + way[0] * (radius - size);
        const cy = center[1] + way[1] * (radius - size) * 0.8;
        const cz = center[2] + way[2] * (radius - size) * 0.7;

        for (let iy = 0; iy < steps; iy++) {
          const y = -1 + (2 * iy) / (steps - 1);
          for (let ix = 0; ix < steps; ix++) {
            const x = -1 + (2 * ix) / (steps - 1);
            const reach = Math.hypot(x, y);
            const idx = (iy * steps + ix) * 3;
            pos[idx] = cx + x * size;
            pos[idx + 1] = cy + y * size;
            pos[idx + 2] = cz + (0.8 * Math.sqrt(Math.max(0, 1 - reach * reach)) + 0.3 * Math.sin(7 * x + p2)) * size;
          }
        }
        surfaceNormalsGrid(pos, steps, steps, norm);
        for (let iy = 0; iy < steps; iy++) {
          const y = -1 + (2 * iy) / (steps - 1);
          for (let ix = 0; ix < steps; ix++) {
            const x = -1 + (2 * ix) / (steps - 1);
            const reach = Math.hypot(x, y);
            const frill = 0.72 + 0.28 * Math.cos(5 * Math.atan2(y, x) + p1);
            if (reach >= frill) continue;
            const idx = (iy * steps + ix) * 3;
            cloud.addPoint(
              pos[idx], pos[idx + 1], pos[idx + 2],
              norm[idx], norm[idx + 1], norm[idx + 2],
              BLOSSOM_COLOR[0] * mul, BLOSSOM_COLOR[1] * mul, BLOSSOM_COLOR[2] * mul,
              LEAF_M, 0, 0, 0.4 + 0.6 * (reach / frill), 0
            );
          }
        }
      }
    }

    _bow(seconds) {
      const tied = smoothstep(KNOT_TIMES[0], KNOT_TIMES[1], seconds);
      if (tied <= 0) return null;
      const cloud = new Cloud(this);
      const loop = spring(progress(LOOP_TIMES, seconds));
      const tail = smoothstep(TAIL_TIMES[0], TAIL_TIMES[1], seconds);

      for (let i = 0; i < SATIN.length; i++) {
        const [rows, depth, bulge, folds] = SATIN[i];
        const grown = i < 2 ? loop : tail;
        if (grown > 0.01) this._satin(cloud, rows, depth, bulge, folds, grown, i < 2, new RNG(SEED, 90 + i));
      }

      const tN = Math.ceil(60 * this.density);
      const hN = Math.ceil(50 * this.density);
      const pos = new Float32Array(hN * tN * 3);
      const norm = new Float32Array(hN * tN * 3);
      const wide = KNOT_SIZE[0] * tied, high = KNOT_SIZE[1] * tied, deep = KNOT_SIZE[2] * tied;
      for (let ih = 0; ih < hN; ih++) {
        const tall = -1 + (2 * ih) / (hN - 1);
        const ring = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(tall), 2.6)));
        for (let it = 0; it < tN; it++) {
          const turn = (it / (tN - 1)) * Math.PI;
          const wrap = 1 + 0.06 * Math.sin(9 * tall + 1.6 * Math.cos(turn) + 1);
          const idx = (ih * tN + it) * 3;
          pos[idx] = wide * ring * Math.cos(turn) * wrap + KNOT[0];
          pos[idx + 1] = high * tall + KNOT[1];
          pos[idx + 2] = deep * ring * Math.sin(turn) * wrap + KNOT_DEPTH;
        }
      }
      surfaceNormalsGrid(pos, hN, tN, norm);
      for (let i = 0; i < hN * tN * 3; i += 3) {
        cloud.addPoint(
          pos[i], pos[i + 1], pos[i + 2],
          norm[i], norm[i + 1], norm[i + 2],
          SATIN_COLOR[0], SATIN_COLOR[1], SATIN_COLOR[2],
          SATIN_M, 1.0, 0, 1, 0
        );
      }
      return cloud;
    }

    _satin(cloud, rows, depth, bulge, folds, grown, isLoop, rng) {
      const reach = isLoop ? 1.0 : grown;
      const uN = Math.ceil((isLoop ? 170 : 300) * reach * this.density) + 4;
      const vN = Math.ceil((isLoop ? 130 : 100) * this.density);
      const p0 = rng.uniform(0, TAU), p1 = rng.uniform(0, TAU), p2 = rng.uniform(0, TAU), p3 = rng.uniform(0, TAU);
      const pos = new Float32Array(uN * vN * 3);
      const norm = new Float32Array(uN * vN * 3);

      const vCols = new Array(vN);
      for (let iv = 0; iv < vN; iv++) {
        const tv = 0.5 + 0.5 * (-1 + (2 * iv) / (vN - 1));
        vCols[iv] = rows.map(row => splinePoint(row, tv));
      }

      for (let iu = 0; iu < uN; iu++) {
        const u = (iu / (uN - 1)) * reach;
        const gather = Math.exp(-u / 0.30);
        const body = Math.pow(Math.max(0, Math.sin(3.14 * (0.04 + 0.96 * u))), 0.8);
        const s02 = smoothstep(0.02, 0.25, u);
        const s03 = smoothstep(0, 0.3, u);
        for (let iv = 0; iv < vN; iv++) {
          const w = -1 + (2 * iv) / (vN - 1);
          const flat = splinePoint(vCols[iv], u);
          let fx = flat[0], fy = flat[1];
          if (isLoop) {
            fx = KNOT[0] + (fx - KNOT[0]) * grown;
            fy = KNOT[1] + (fy - KNOT[1]) * (0.35 + 0.65 * grown);
          }
          let h = isLoop ? body * (1 - 0.75 * w * w) : 0.7 * Math.sin(4.4 * u + p0 + 0.7 * w) * s03;
          h = bulge * h + folds * (1.0 + 0.6 * u) * Math.sin(folds * 1.5 * w + p1 + 2.2 * u) * s02;
          h += 2.4 * gather * Math.sin(11 * w + p2) + 1.5 * Math.sin(6.5 * w - 5.0 * u + p3) * body;
          const idx = (iu * vN + iv) * 3;
          pos[idx] = fx;
          pos[idx + 1] = fy;
          pos[idx + 2] = depth + h;
        }
      }
      surfaceNormalsGrid(pos, uN, vN, norm);
      for (let iu = 0; iu < uN; iu++) {
        const u = (iu / (uN - 1)) * reach;
        const gatherShade = 1 - 0.45 * Math.exp(-u / 0.30);
        for (let iv = 0; iv < vN; iv++) {
          const w = -1 + (2 * iv) / (vN - 1);
          const hem = 1 - 0.22 * Math.exp(-Math.pow((Math.abs(w) - 0.93) / 0.018, 2));
          const mul = hem * gatherShade;
          const idx = (iu * vN + iv) * 3;
          cloud.addPoint(
            pos[idx], pos[idx + 1], pos[idx + 2],
            norm[idx], norm[idx + 1], norm[idx + 2],
            SATIN_COLOR[0] * mul, SATIN_COLOR[1] * mul, SATIN_COLOR[2] * mul,
            SATIN_M, 1.0, 0, 1, 0.25
          );
        }
      }
    }

    _gather(seconds, turn) {
      this.blooms = [];
      this.heads = [];
      const parts = [];
      for (let i = 0; i < FLOWERS.length; i++) parts.push(this._flower(i, seconds, turn));
      for (let i = 0; i < LILIES.length; i++) parts.push(this._lily(i, seconds, turn));

      const key = seconds >= INTRO_SECONDS ? this.blooms.join(",") : null;
      if (key && this.sceneCacheKey === key) return this.sceneCacheVal;

      if (key) {
        if (!this.stillCache) {
          this.stillCache = [
            this._greens(seconds).flatten(),
            this._wrapper(seconds).flatten(),
            this._bow(seconds).flatten(),
          ];
        }
        parts.push(...this.stillCache);
      } else {
        const g = this._greens(seconds);
        if (g && g.count) parts.push(g.flatten());
        const wr = this._wrapper(seconds);
        if (wr.count) parts.push(wr.flatten());
        const b = this._bow(seconds);
        if (b && b.count) parts.push(b.flatten());
      }

      const total = this.width * this.height;
      const traits = new Float32Array(total * CHANNELS);
      const kind = new Uint8Array(total);
      const depthBuf = new Float32Array(total).fill(FAR);

      for (const part of parts) {
        if (!part) continue;
        const { pixels, traits: pT, kinds: pK } = part;
        for (let i = 0; i < pixels.length; i++) {
          const pix = pixels[i];
          const src = i * CHANNELS;
          const d = pT[src + DEPTH];
          if (d > depthBuf[pix]) {
            depthBuf[pix] = d;
            kind[pix] = pK[i];
            const dst = pix * CHANNELS;
            for (let c = 0; c < CHANNELS; c++) traits[dst + c] = pT[src + c];
          }
        }
      }

      const clampedDepth = new Float32Array(total);
      let shownCount = 0;
      for (let i = 0; i < total; i++) {
        clampedDepth[i] = depthBuf[i] > -95 ? depthBuf[i] : -95;
        if (kind[i]) shownCount++;
      }
      const around = softBlur1(clampedDepth, this.width, this.height, Math.max(1, Math.round((NOOK_RADIUS * this.k) / 1.7)));

      const shown = new Int32Array(shownCount);
      const shownTraits = new Float32Array(shownCount * CHANNELS);
      let k = 0;
      for (let i = 0; i < total; i++) {
        if (!kind[i]) continue;
        shown[k] = i;
        const src = i * CHANNELS, dst = k * CHANNELS;
        for (let c = 0; c < CHANNELS; c++) shownTraits[dst + c] = traits[src + c];
        shownTraits[dst + NOOK] *= 1 - NOOK_DARK * smoothstep(0, NOOK_DEPTH, around[i] - depthBuf[i]);
        k++;
      }

      const result = { shown, traits: shownTraits, kind };
      if (key) {
        this.sceneCacheKey = key;
        this.sceneCacheVal = result;
      }
      return result;
    }

    _shadow(shown, traits) {
      const total = this.width * this.height;
      const field = new Float32Array(total).fill(FAR);
      for (let i = 0; i < shown.length; i++) field[shown[i]] = traits[i * CHANNELS + DEPTH];

      const out = new Float32Array(shown.length);
      const lx = this.light[0] * this.k, ly = this.light[1] * this.k, lz = this.light[2];
      const w = this.width, h = this.height;
      for (let i = 0; i < shown.length; i++) {
        const pix = shown[i];
        const x = pix % w, y = (pix / w) | 0;
        const d = traits[i * CHANNELS + DEPTH];
        let dark = 0;
        for (let s = 0; s < SHADOW_STEPS.length; s++) {
          const step = SHADOW_STEPS[s];
          const col = clamp((x + lx * step) | 0, 0, w - 1);
          const row = clamp((y + ly * step) | 0, 0, h - 1);
          const above = field[row * w + col] - d - lz * step;
          if (above < SHADOW_THICK && above > SHADOW_BIAS) {
            const v = clamp((above - SHADOW_BIAS) / (SHADOW_SOFT + 0.12 * step), 0, 1);
            if (v > dark) dark = v;
          }
        }
        out[i] = 1 - (1 - SHADOW_LIGHT) * dark;
      }
      return out;
    }

    _shade(shown, traits, kind, dusk, dawn, swing, outImage) {
      const shadow = this._shadow(shown, traits);
      const w = this.width;
      const [lx, ly, lz] = this.light;
      const half = unit3([lx, ly, lz + 1]);
      const mixAmt = Math.max(dusk, 0.8 * (1 - dawn));
      const keyR = KEY_COLOR[0] + (DUSK_COLOR[0] - KEY_COLOR[0]) * mixAmt;
      const keyG = KEY_COLOR[1] + (DUSK_COLOR[1] - KEY_COLOR[1]) * mixAmt;
      const keyB = KEY_COLOR[2] + (DUSK_COLOR[2] - KEY_COLOR[2]) * mixAmt;
      const duskMul = KEY_LIGHT * dawn * (1 - (1 - DUSK_LIGHT) * dusk);
      const ember = DUSK_GLOW * Math.max(dusk, 0.6 * (1 - dawn));
      const poolShift = CAMERA_CENTER[0] + POOL_SWING * (2 * swing - 1);
      const invPRX = 1 / POOL_REACH[0], invPRY = 1 / POOL_REACH[1];

      for (let i = 0; i < shown.length; i++) {
        const pix = shown[i];
        const o = i * CHANNELS;
        const nx = traits[o], ny = traits[o + 1], nz = traits[o + 2];
        const ar = traits[o + 3], ag = traits[o + 4], ab = traits[o + 5];
        const gloss = traits[o + GLOSS], glow = traits[o + GLOW];
        const nook = traits[o + NOOK], thin = traits[o + THIN];

        const facing = nx * lx + ny * ly + nz * lz;
        const lit = clamp((facing + DIFFUSE_WRAP) / (1 + DIFFUSE_WRAP), 0, 1)
          + THIN_LIGHT * thin * clamp(0.35 - facing, 0, 1);
        const x = ((pix % w) - this.shiftX) / this.k - poolShift;
        const y = (((pix / w) | 0) - this.shiftY) / this.k - CAMERA_CENTER[1] + 60;
        const pool = 0.34 + 0.66 * Math.exp(-0.5 * Math.pow(x * x * invPRX * invPRX + y * y * invPRY * invPRY, 1.4));
        const power = duskMul * pool * shadow[i];

        const shine = clamp(nx * half[0] + ny * half[1] + nz * half[2], 0, 1);
        const mat = kind[pix];
        const isSatin = mat === SATIN_M;
        const isLily = mat === LILY_M;
        const isWrap = mat === WRAP_M;
        const gleam = isSatin
          ? SATIN_LIGHT * Math.pow(shine, 26) + SATIN_SHEEN * Math.pow(shine, 5)
          : gloss * Math.pow(shine, 14);

        const wrapDim = isWrap ? 0.82 : 1.0;
        const diff = lit * power * (0.35 + 0.65 * nook) * wrapDim;
        const amb = AMBIENT * dawn * nook * wrapDim;
        const fill = FILL_LIGHT * dawn * nook * clamp(nx * FILL_DIRECTION[0] + ny * FILL_DIRECTION[1] + nz * FILL_DIRECTION[2], 0, 1);

        const lR = diff * keyR + amb * AMBIENT_COLOR[0] + fill * FILL_COLOR[0];
        const lG = diff * keyG + amb * AMBIENT_COLOR[1] + fill * FILL_COLOR[1];
        const lB = diff * keyB + amb * AMBIENT_COLOR[2] + fill * FILL_COLOR[2];

        const spec = gleam * power * nook;
        const sR = isSatin ? SATIN_SHINE[0] : 1;
        const sG = isSatin ? SATIN_SHINE[1] : 1;
        const sB = isSatin ? SATIN_SHINE[2] : 1;

        const gR = isLily ? LILY_GLOW[0] : GLOW_COLOR[0];
        const gG = isLily ? LILY_GLOW[1] : GLOW_COLOR[1];
        const gB = isLily ? LILY_GLOW[2] : GLOW_COLOR[2];

        const out = pix * 3;
        outImage[out] = ar * lR + spec * keyR * sR + ember * glow * gR;
        outImage[out + 1] = ag * lG + spec * keyG * sG + ember * glow * gG;
        outImage[out + 2] = ab * lB + spec * keyB * sB + ember * glow * gB;
      }
    }

    _swing(image, kind, turn) {
      const windX = new Float32Array(this.swayCount);
      const windY = new Float32Array(this.swayCount);
      for (let a = 0; a < this.swayCount; a++) {
        const phase = TAU * turn - this.swayLate[a];
        windX[a] = this.swaySize[a] * (Math.sin(phase) + 0.35 * Math.sin(2 * phase + 0.8)) * this.k;
        windY[a] = 0.32 * this.swaySize[a] * Math.sin(2 * phase + 1.9) * this.k;
      }
      const totalGrid = this.swayRows * this.swayCols;
      for (let g = 0; g < totalGrid; g++) {
        const wBase = g * this.swayCount;
        let bx = 0, by = 0;
        for (let a = 0; a < this.swayCount; a++) {
          const wt = this.swayWeight[wBase + a];
          bx += wt * windX[a];
          by += wt * windY[a];
        }
        this.bend[g * 2] = bx;
        this.bend[g * 2 + 1] = by;
      }

      const w = this.width, h = this.height;
      let minR = h, maxR = -1, minC = w, maxC = -1;
      for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
          if (kind[row + x]) {
            if (y < minR) minR = y;
            if (y > maxR) maxR = y;
            if (x < minC) minC = x;
            if (x > maxC) maxC = x;
          }
        }
      }
      if (maxR < 0) return { image, kind };

      const slack = Math.ceil(1.5 * TAIL_SWAY * this.k) + 1;
      const top = Math.max(0, minR - slack), bottom = Math.min(h, maxR + slack + 1);
      const left = Math.max(0, minC - slack), right = Math.min(w, maxC + slack + 1);
      const resImg = new Float32Array(w * h * 3);
      const resKind = new Uint8Array(w * h);
      const shrink = this.swayShrink;
      const sc = this.swayCols, sr = this.swayRows;

      for (let y = top; y < bottom; y++) {
        const gy = y / shrink;
        const r0 = Math.min(gy | 0, sr - 2), r1 = r0 + 1, fy0 = gy - r0, iy0 = 1 - fy0;
        for (let x = left; x < right; x++) {
          const gx = x / shrink;
          const c0 = Math.min(gx | 0, sc - 2), c1 = c0 + 1, fx0 = gx - c0, ix0 = 1 - fx0;
          const b00 = (r0 * sc + c0) * 2, b01 = (r0 * sc + c1) * 2;
          const b10 = (r1 * sc + c0) * 2, b11 = (r1 * sc + c1) * 2;
          const mx = (this.bend[b00] * ix0 + this.bend[b01] * fx0) * iy0 + (this.bend[b10] * ix0 + this.bend[b11] * fx0) * fy0;
          const my = (this.bend[b00 + 1] * ix0 + this.bend[b01 + 1] * fx0) * iy0 + (this.bend[b10 + 1] * ix0 + this.bend[b11 + 1] * fx0) * fy0;

          const sx = clamp(x - mx, 0, w - 1.01);
          const sy = clamp(y - my, 0, h - 1.01);
          const ix = sx | 0, iy = sy | 0;
          const fx = sx - ix, fy = sy - iy;
          const base = iy * w + ix;
          const p00 = base * 3, p01 = p00 + 3, p10 = (base + w) * 3, p11 = p10 + 3;
          const out = (y * w + x) * 3;
          const w00 = (1 - fx) * (1 - fy), w01 = fx * (1 - fy), w10 = (1 - fx) * fy, w11 = fx * fy;
          resImg[out] = image[p00] * w00 + image[p01] * w01 + image[p10] * w10 + image[p11] * w11;
          resImg[out + 1] = image[p00 + 1] * w00 + image[p01 + 1] * w01 + image[p10 + 1] * w10 + image[p11 + 1] * w11;
          resImg[out + 2] = image[p00 + 2] * w00 + image[p01 + 2] * w01 + image[p10 + 2] * w10 + image[p11 + 2] * w11;
          const near = base + (fx > 0.5 ? 1 : 0) + (fy > 0.5 ? w : 0);
          resKind[y * w + x] = kind[near];
        }
      }
      return { image: resImg, kind: resKind };
    }

    _drift(seconds, turn, dusk, dawn) {
      const tall = this.height / this.k + 4 * DRIFT_LENGTH[1];
      const keyMul = KEY_LIGHT * dawn * (1 - (1 - DUSK_LIGHT) * dusk) * DRIFT_LIGHT;
      const keyR = (KEY_COLOR[0] + (DUSK_COLOR[0] - KEY_COLOR[0]) * dusk) * keyMul;
      const keyG = (KEY_COLOR[1] + (DUSK_COLOR[1] - KEY_COLOR[1]) * dusk) * keyMul;
      const keyB = (KEY_COLOR[2] + (DUSK_COLOR[2] - KEY_COLOR[2]) * dusk) * keyMul;
      const [lx, ly, lz] = this.light;
      const uN = this.driftU, vN = this.driftV, totalV = uN * vN;

      for (let i = 0; i < DRIFTERS; i++) {
        const age = ((this.driftRate[i] * turn + this.driftPhase[i]) % 1 + 1) % 1;
        const entered = seconds - (age * LOOP_SECONDS) / this.driftRate[i];
        if (entered < DRIFT_START) continue;
        const wave = TAU * (2 * age + this.driftPhase[i]);
        const cx = this.driftX[i] + this.driftSwing[i] * Math.sin(wave);
        const cy = CAMERA_CENTER[1] + tall * (age - 0.5) + 0.35 * this.driftSwing[i] * Math.cos(2 * wave);
        const sp = this.driftSpin[i], tr = this.driftTurns[i];
        const m = turningMatrix(sp[0] + TAU * tr[0] * age, sp[1] + TAU * tr[1] * age, sp[2] + TAU * tr[2] * age);
        const len = this.driftLen[i];
        const front = this.driftFront[i];
        const dim = front ? 1.0 : 0.55;

        for (let k = 0; k < totalV * 3; k += 3) {
          const sx = this.driftBaseShape[k] * len;
          const sy = this.driftBaseShape[k + 1] * len;
          const sz = this.driftBaseShape[k + 2] * len;
          this._driftPos[k] = sx * m[0] + sy * m[3] + sz * m[6];
          this._driftPos[k + 1] = sx * m[1] + sy * m[4] + sz * m[7];
          this._driftPos[k + 2] = sx * m[2] + sy * m[5] + sz * m[8];
        }
        surfaceNormalsGrid(this._driftPos, uN, vN, this._driftNorm);

        for (let k = 0; k < totalV * 3; k += 3) {
          const px = Math.floor((this._driftPos[k] + cx) * this.k + this.shiftX);
          const py = Math.floor((this._driftPos[k + 1] + cy) * this.k + this.shiftY);
          if (px < 0 || px >= this.width || py < 0 || py >= this.height) continue;
          const target = py * this.width + px;
          if (!front && this.kind[target] !== NONE_M) continue;
          const facing = this._driftNorm[k] * lx + this._driftNorm[k + 1] * ly + this._driftNorm[k + 2] * lz;
          const light = (0.20 + clamp(facing, 0, 1) + THIN_LIGHT * clamp(0.35 - facing, 0, 1)) * dim;
          this.image[target * 3] = this.driftColor[k] * light * keyR;
          this.image[target * 3 + 1] = this.driftColor[k + 1] * light * keyG;
          this.image[target * 3 + 2] = this.driftColor[k + 2] * light * keyB;
          this.kind[target] = PETAL_M;
        }
      }
    }

    _band(x, y, turn) {
      let light = 0;
      for (const [begin, end] of SWEEP_TIMES) {
        const age = (turn - begin) / (end - begin);
        if (age >= 0 && age <= 1) {
          const line = x - CAMERA_CENTER[0] + SWEEP_SLANT * (y - CAMERA_CENTER[1]) - 640 * (2 * age - 1);
          light += Math.exp(-Math.pow(line / SWEEP_WIDTH, 2))
            + 0.35 * Math.exp(-Math.pow((line + 2.4 * SWEEP_WIDTH) / (0.4 * SWEEP_WIDTH), 2));
        }
      }
      return light;
    }

    _sweep(turn) {
      let active = false;
      for (const [b, e] of SWEEP_TIMES) if (turn >= b && turn <= e) active = true;
      if (!active) return;
      const w = this.width, invK = 1 / this.k;
      for (let i = 0; i < this.kind.length; i++) {
        if (!this.kind[i]) continue;
        const x = ((i % w) - this.shiftX) * invK;
        const y = (((i / w) | 0) - this.shiftY) * invK;
        const band = this._band(x, y, turn);
        if (band <= 0.01) continue;
        const o = i * 3;
        const r = this.image[o], g = this.image[o + 1], b = this.image[o + 2];
        const peak = Math.sqrt(Math.max(r, g, b, 0));
        const add = SWEEP_LIGHT * band * peak;
        const mul = 1 + SWEEP_GAIN * band;
        this.image[o] = r * mul + add * SWEEP_COLOR[0];
        this.image[o + 1] = g * mul + add * SWEEP_COLOR[1];
        this.image[o + 2] = b * mul + add * SWEEP_COLOR[2];
      }
    }

    _dot(px, py, sizeIn, light, color) {
      const x = px * this.k + this.shiftX;
      const y = py * this.k + this.shiftY;
      const size = Math.max(0.75, sizeIn * this.k);
      const reach = Math.ceil(2.5 * size);
      const left = Math.max(0, (x | 0) - reach), right = Math.min(this.width, (x | 0) + reach + 1);
      const top = Math.max(0, (y | 0) - reach), bottom = Math.min(this.height, (y | 0) + reach + 1);
      const invS2 = 1 / (size * size);
      for (let row = top; row < bottom; row++) {
        const dy = row + 0.5 - y;
        const dy2 = dy * dy;
        for (let col = left; col < right; col++) {
          const dx = col + 0.5 - x;
          const glow = light * Math.exp(-(dx * dx + dy2) * invS2);
          const target = row * this.width + col;
          const o = target * 3;
          this.image[o] += glow * color[0];
          this.image[o + 1] += glow * color[1];
          this.image[o + 2] += glow * color[2];
          if (glow > 0.25) this.kind[target] = MOTE_M;
        }
      }
    }

    _star(x, y, reachIn, light, color) {
      const arm = reachIn * this.k * (0.45 + 0.55 * light);
      const reach = Math.ceil(1.5 * arm);
      const left = Math.max(0, (x | 0) - reach), right = Math.min(this.width, (x | 0) + reach + 1);
      const top = Math.max(0, (y | 0) - reach), bottom = Math.min(this.height, (y | 0) + reach + 1);
      const thin = Math.max(0.6, SPARKLE_WIDTH * this.k);
      const invThin2 = 1 / (thin * thin);
      const invArm2 = 1 / (0.55 * arm * 0.55 * arm);
      const invCore2 = 1 / (2.2 * this.k * 2.2 * this.k);

      for (let row = top; row < bottom; row++) {
        const dy = row + 0.5 - y;
        const dy2 = dy * dy;
        for (let col = left; col < right; col++) {
          const dx = col + 0.5 - x;
          const dx2 = dx * dx;
          const star = SPARKLE_LIGHT * light * (
            Math.exp(-dy2 * invThin2 - dx2 * invArm2)
            + Math.exp(-dx2 * invThin2 - dy2 * invArm2)
            + 0.8 * Math.exp(-(dx2 + dy2) * invCore2)
          );
          const target = row * this.width + col;
          const o = target * 3;
          this.image[o] += star * color[0];
          this.image[o + 1] += star * color[1];
          this.image[o + 2] += star * color[2];
          if (star > 0.35) this.kind[target] = SPARK_M;
        }
      }
    }

    _motes(seconds, turn, dusk) {
      const fade = (0.30 + 0.70 * dusk) * smoothstep(1.2, 3.0, seconds);
      for (let i = 0; i < MOTES; i++) {
        const age = ((this.moteRate[i] * turn + this.motePhase[i]) % 1 + 1) % 1;
        const light = MOTE_LIGHT * Math.pow(Math.max(0, Math.sin(Math.PI * age)), 1.5) * fade;
        if (light <= 0.06) continue;
        const x = this.moteX[i] + this.moteDrift[i] * Math.sin(TAU * (age + this.motePhase[i]));
        const y = this.moteY[i] - this.moteRise[i] * (age - 0.3);
        this._dot(x, y, this.moteSize[i], light, MOTE_COLOR);
      }
      for (const [place, power] of this.heads) {
        if (power > 0.03) {
          this._dot(place[0], place[1], 7.0, 0.5 * SEED_LIGHT * power, GLOW_COLOR);
          this._star(place[0] * this.k + this.shiftX, place[1] * this.k + this.shiftY, 20.0, power, MOTE_COLOR);
        }
      }
    }

    _sparkle(seconds, turn, dusk) {
      for (let i = 0; i < SPARKLES; i++) {
        let pulse = Math.pow(0.5 + 0.5 * Math.cos(TAU * (this.sparkleRate[i] * turn + this.sparklePhase[i])), SPARKLE_SHARPNESS);
        pulse *= smoothstep(this.sparkleStart[i], this.sparkleStart[i] + 0.3, seconds) * (1 - 0.6 * dusk);
        if (seconds >= INTRO_SECONDS) {
          pulse = Math.min(pulse + SWEEP_GLINT * this._band(this.sparkleX[i], this.sparkleY[i], turn), 1.2);
        }
        if (pulse <= 0.03) continue;
        const x = this.sparkleX[i] * this.k + this.shiftX;
        const y = this.sparkleY[i] * this.k + this.shiftY;
        const row = clamp((y / this.swayShrink) | 0, 0, this.swayRows - 1);
        const col = clamp((x / this.swayShrink) | 0, 0, this.swayCols - 1);
        const bi = (row * this.swayCols + col) * 2;
        this._star(x + this.bend[bi], y + this.bend[bi + 1], this.sparkleReach[i], pulse, SPARKLE_COLOR);
      }
    }

    render(seconds) {
      const turn = (((seconds - INTRO_SECONDS) / LOOP_SECONDS) % 1 + 1) % 1;
      const dusk = seconds >= INTRO_SECONDS ? this._dusk(turn) : 0.0;
      const { shown, traits, kind } = this._gather(seconds, turn);
      const swing = 0.5 - 0.5 * Math.cos(TAU * turn);
      this.light = unit3([
        LIGHT_START[0] * (1 - swing) + LIGHT_END[0] * swing,
        LIGHT_START[1] * (1 - swing) + LIGHT_END[1] * swing,
        LIGHT_START[2] * (1 - swing) + LIGHT_END[2] * swing + 0.30 * Math.sin(Math.PI * swing),
      ]);
      const dawn = 0.30 + 0.70 * smoothstep(0.2, 2.6, seconds);
      const rawImage = new Float32Array(this.width * this.height * 3);
      if (shown.length) this._shade(shown, traits, kind, dusk, dawn, swing, rawImage);

      const warped = this._swing(rawImage, kind, turn);
      this.image = warped.image;
      this.kind = warped.kind;

      this._drift(seconds, turn, dusk, dawn);
      if (seconds >= INTRO_SECONDS) this._sweep(turn);
      this._motes(seconds, turn, dusk);
      this._sparkle(seconds, turn, dusk);

      let bloomMean = 0;
      for (const b of this.blooms) bloomMean += b;
      bloomMean /= Math.max(1, this.blooms.length);
      return {
        image: this.image,
        kind: this.kind,
        bloomShare: bloomMean,
        daylight: dawn * (1 - (1 - DUSK_LIGHT) * dusk),
      };
    }
  }

  // --- Painter: Multi-scale Bloom, ASCII Edge Matcher & Compositor ---
  class Painter {
    constructor(width, height, charScale = 1.0) {
      this.width = width;
      this.height = height;
      this.k = width / WIDTH;
      this.charSize = Math.max(5, Math.round(CHAR_SIZE * charScale * this.k));
      this.fontStr = `${BOLD ? "bold " : ""}${this.charSize}px ${FONT_STACK}`;
      this.hudSize = Math.max(11, Math.round(HUD_SIZE * this.k));
      this.hudFontStr = `${this.hudSize}px ${FONT_STACK}`;

      const probe = makeCanvas().getContext("2d");
      probe.font = this.fontStr;
      this.cellW = Math.max(1, Math.round(probe.measureText("0").width));
      this.cellH = Math.max(1, Math.round(this.charSize * LINE_HEIGHT));
      this.cols = Math.floor(width / this.cellW);
      this.rows = Math.floor(height / this.cellH);
      this.gridW = this.cols * this.cellW;
      this.gridH = this.rows * this.cellH;
      this.sampleW = this.cols * CELL_SAMPLES[0];
      this.sampleH = this.rows * CELL_SAMPLES[1];

      const sceneW = this.sampleW;
      const sceneH = Math.round((sceneW * this.gridH) / this.gridW);
      this.scene = new Scene(sceneW, sceneH);

      this.canvas = makeCanvas();
      this.canvas.width = width;
      this.canvas.height = height;
      this.ctx = this.canvas.getContext("2d");
      this.frameData = this.ctx.createImageData(width, height);

      this._buildAtlas();
      this._buildLetters();
      this._buildBloom();
    }

    _buildAtlas() {
      const allText = " " + Object.values(WORDS).join("") + EDGE_CHARS;
      this.chars = Array.from(new Set(allText)).sort();
      this.blank = this.chars.indexOf(" ");
      const cw = this.cellW, ch = this.cellH;
      const sw = CELL_SAMPLES[0], sh = CELL_SAMPLES[1];
      const cellCanvas = makeCanvas();
      cellCanvas.width = cw; cellCanvas.height = ch;
      const cellCtx = cellCanvas.getContext("2d", { willReadFrequently: true });

      const smallCanvas = makeCanvas();
      smallCanvas.width = sw; smallCanvas.height = sh;
      const smallCtx = smallCanvas.getContext("2d", { willReadFrequently: true });
      smallCtx.imageSmoothingEnabled = true;

      this.atlas = new Uint8Array(this.chars.length * cw * ch);
      const rawShapes = new Float32Array(this.chars.length * sw * sh);

      for (let i = 0; i < this.chars.length; i++) {
        cellCtx.fillStyle = "#000";
        cellCtx.fillRect(0, 0, cw, ch);
        cellCtx.fillStyle = "#fff";
        cellCtx.font = this.fontStr;
        cellCtx.textAlign = "left";
        cellCtx.textBaseline = "middle";
        cellCtx.fillText(this.chars[i], 0, ch * 0.52);

        const pix = cellCtx.getImageData(0, 0, cw, ch).data;
        const base = i * cw * ch;
        for (let p = 0; p < cw * ch; p++) this.atlas[base + p] = pix[p * 4];

        smallCtx.clearRect(0, 0, sw, sh);
        smallCtx.drawImage(cellCanvas, 0, 0, sw, sh);
        const spix = smallCtx.getImageData(0, 0, sw, sh).data;
        const sbase = i * sw * sh;
        for (let p = 0; p < sw * sh; p++) rawShapes[sbase + p] = spix[p * 4] / 255;
      }

      const uniqueEdges = Array.from(new Set(EDGE_CHARS));
      this.edgeCodes = Int32Array.from(uniqueEdges, c => this.chars.indexOf(c));
      const dims = sw * sh;
      this.edgeShapes = new Float32Array(this.edgeCodes.length * dims);
      for (let e = 0; e < this.edgeCodes.length; e++) {
        const src = this.edgeCodes[e] * dims;
        let mean = 0;
        for (let d = 0; d < dims; d++) mean += rawShapes[src + d];
        mean /= dims;
        let norm = 0;
        for (let d = 0; d < dims; d++) {
          const v = rawShapes[src + d] - mean;
          this.edgeShapes[e * dims + d] = v;
          norm += v * v;
        }
        const inv = 1 / Math.max(Math.sqrt(norm), 1e-6);
        for (let d = 0; d < dims; d++) this.edgeShapes[e * dims + d] *= inv;
      }
    }

    _buildLetters() {
      const cells = this.rows * this.cols;
      this.letters = new Int32Array((SPARK_M + 1) * cells).fill(this.blank);
      for (const [kindStr, word] of Object.entries(WORDS)) {
        const kind = Number(kindStr);
        const codes = Array.from(word, c => this.chars.indexOf(c));
        const base = kind * cells;
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            this.letters[base + r * this.cols + c] = codes[(c + 5 * r) % codes.length];
          }
        }
      }
    }

    _buildBloom() {
      this.shrink = Math.max(1, Math.round((BLOOM_SCALE * this.scene.width) / WIDTH));
      this.smallH = Math.ceil(this.scene.height / this.shrink);
      this.smallW = Math.ceil(this.scene.width / this.shrink);
    }

    _bloom(image) {
      const sw = this.scene.width, sh = this.scene.height;
      const bw = this.smallW, bh = this.smallH, shrk = this.shrink;
      const small = new Float32Array(bw * bh * 3);
      const invArea = 1 / (shrk * shrk);

      for (let y = 0; y < sh; y++) {
        const by = (y / shrk) | 0;
        for (let x = 0; x < sw; x++) {
          const bx = (x / shrk) | 0;
          const src = (y * sw + x) * 3;
          const dst = (by * bw + bx) * 3;
          small[dst] += Math.min(image[src], BLOOM_CEILING) * invArea;
          small[dst + 1] += Math.min(image[src + 1], BLOOM_CEILING) * invArea;
          small[dst + 2] += Math.min(image[src + 2], BLOOM_CEILING) * invArea;
        }
      }

      const bright = new Float32Array(bw * bh * 3);
      for (let i = 0; i < bw * bh * 3; i += 3) {
        const peak = Math.max(small[i], small[i + 1], small[i + 2]);
        const f = clamp((peak - BLOOM_THRESHOLD) / (1 - BLOOM_THRESHOLD), 0, 1);
        bright[i] = small[i] * f;
        bright[i + 1] = small[i + 1] * f;
        bright[i + 2] = small[i + 2] * f;
      }

      const glowSmall = new Float32Array(bw * bh * 3);
      for (let r = 0; r < BLOOM_RADII.length; r++) {
        const rad = Math.max(1, Math.round(((BLOOM_RADII[r] * sw) / WIDTH) * (BLOOM_SCALE / shrk)));
        const blurred = softBlur3(bright, bw, bh, rad);
        const gain = BLOOM_GAINS[r];
        for (let i = 0; i < glowSmall.length; i++) glowSmall[i] += gain * blurred[i];
      }

      for (let i = 0; i < glowSmall.length; i += 3) {
        glowSmall[i] = Math.max(glowSmall[i] * BLOOM_TINT[0] - 0.003, 0);
        glowSmall[i + 1] = Math.max(glowSmall[i + 1] * BLOOM_TINT[1] - 0.003, 0);
        glowSmall[i + 2] = Math.max(glowSmall[i + 2] * BLOOM_TINT[2] - 0.003, 0);
      }

      const glowFull = new Float32Array(sw * sh * 3);
      for (let y = 0; y < sh; y++) {
        const py = clamp((y + 0.5) / shrk - 0.5, 0, bh - 1);
        const y0 = Math.min(py | 0, bh - 2), y1 = y0 + 1, fy = py - y0, iy = 1 - fy;
        for (let x = 0; x < sw; x++) {
          const px = clamp((x + 0.5) / shrk - 0.5, 0, bw - 1);
          const x0 = Math.min(px | 0, bw - 2), x1 = x0 + 1, fx = px - x0, ix = 1 - fx;
          const i00 = (y0 * bw + x0) * 3, i01 = (y0 * bw + x1) * 3;
          const i10 = (y1 * bw + x0) * 3, i11 = (y1 * bw + x1) * 3;
          const dst = (y * sw + x) * 3;
          const w00 = iy * ix, w01 = iy * fx, w10 = fy * ix, w11 = fy * fx;
          glowFull[dst] = glowSmall[i00] * w00 + glowSmall[i01] * w01 + glowSmall[i10] * w10 + glowSmall[i11] * w11;
          glowFull[dst + 1] = glowSmall[i00 + 1] * w00 + glowSmall[i01 + 1] * w01 + glowSmall[i10 + 1] * w10 + glowSmall[i11 + 1] * w11;
          glowFull[dst + 2] = glowSmall[i00 + 2] * w00 + glowSmall[i01 + 2] * w01 + glowSmall[i10 + 2] * w10 + glowSmall[i11 + 2] * w11;
        }
      }
      return glowFull;
    }

    static _exposeRGB(r, g, b, out, idx) {
      const gray = r * LUMA[0] + g * LUMA[1] + b * LUMA[2];
      let er = Math.max(gray + (r - gray) * VIVID, 0) * BRIGHTNESS;
      let eg = Math.max(gray + (g - gray) * VIVID, 0) * BRIGHTNESS;
      let eb = Math.max(gray + (b - gray) * VIVID, 0) * BRIGHTNESS;
      const peak = Math.max(er, eg, eb, 1e-6);
      const shown = peak > 0.75 ? 1 - 0.25 * Math.exp(-(peak - 0.75) / 0.25) : peak;
      const scale = shown / peak;
      er *= scale; eg *= scale; eb *= scale;
      const desat = 0.60 * smoothstep(0.85, 2.2, peak);
      out[idx] = er + (shown - er) * desat;
      out[idx + 1] = eg + (shown - eg) * desat;
      out[idx + 2] = eb + (shown - eb) * desat;
    }

    draw(seconds) {
      const { image, kind, bloomShare, daylight } = this.scene.render(seconds);
      const glow = this._bloom(image);
      const sw = this.scene.width, sh = this.scene.height;
      const sampW = this.sampleW, sampH = this.sampleH;
      const [across, down] = CELL_SAMPLES;
      const dims = across * down;

      const combined = new Float32Array(sampW * sampH * 3);
      for (let y = 0; y < sampH; y++) {
        const sy = ((y + 0.5) * sh) / sampH - 0.5;
        const y0 = clamp(Math.floor(sy), 0, sh - 1), y1 = Math.min(y0 + 1, sh - 1), fy = clamp(sy - y0, 0, 1);
        for (let x = 0; x < sampW; x++) {
          const sx = ((x + 0.5) * sw) / sampW - 0.5;
          const x0 = clamp(Math.floor(sx), 0, sw - 1), x1 = Math.min(x0 + 1, sw - 1), fx = clamp(sx - x0, 0, 1);
          const i00 = (y0 * sw + x0) * 3, i01 = (y0 * sw + x1) * 3;
          const i10 = (y1 * sw + x0) * 3, i11 = (y1 * sw + x1) * 3;
          const w00 = (1 - fy) * (1 - fx), w01 = (1 - fy) * fx, w10 = fy * (1 - fx), w11 = fy * fx;
          const dst = (y * sampW + x) * 3;
          for (let c = 0; c < 3; c++) {
            const v00 = image[i00 + c] + GLOW_TINT * glow[i00 + c];
            const v01 = image[i01 + c] + GLOW_TINT * glow[i01 + c];
            const v10 = image[i10 + c] + GLOW_TINT * glow[i10 + c];
            const v11 = image[i11 + c] + GLOW_TINT * glow[i11 + c];
            combined[dst + c] = v00 * w00 + v01 * w01 + v10 * w10 + v11 * w11;
          }
        }
      }

      const cells = this.rows * this.cols;
      const cellMean = new Float32Array(cells * 3);
      const cellLevel = new Float32Array(cells);
      const cellKind = new Uint8Array(cells);
      const chars = new Int32Array(cells);

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const ci = r * this.cols + c;
          let mr = 0, mg = 0, mb = 0, mk = 0;
          for (let dy = 0; dy < down; dy++) {
            const sy = r * down + dy;
            const ky = Math.min(sh - 1, Math.floor(((sy + 0.5) * sh) / sampH));
            for (let dx = 0; dx < across; dx++) {
              const sx = c * across + dx;
              const kx = Math.min(sw - 1, Math.floor(((sx + 0.5) * sw) / sampW));
              const kVal = kind[ky * sw + kx];
              if (kVal > mk) mk = kVal;
              const idx = (sy * sampW + sx) * 3;
              mr += combined[idx]; mg += combined[idx + 1]; mb += combined[idx + 2];
            }
          }
          mr /= dims; mg /= dims; mb /= dims;
          cellMean[ci * 3] = mr; cellMean[ci * 3 + 1] = mg; cellMean[ci * 3 + 2] = mb;
          cellLevel[ci] = Math.max(mr * LUMA[0] + mg * LUMA[1] + mb * LUMA[2], 1e-4);
          cellKind[ci] = mk;
          chars[ci] = Math.max(mr, mg, mb) < DARKEST_LETTER ? this.blank : this.letters[mk * cells + ci];
        }
      }

      const tmpLvl = new Float32Array(cells);
      const aroundLvl = new Float32Array(cells);
      boxBlur1(cellLevel, this.cols, this.rows, 1, false, tmpLvl);
      boxBlur1(tmpLvl, this.cols, this.rows, 1, true, aroundLvl);

      const front = new Float32Array(cells * 3);
      const back = new Float32Array(cells * 3);
      const lightSample = new Float32Array(dims);
      const share = new Float32Array(dims);
      const tmpCol = new Float32Array(3);
      let letterCount = 0;

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const ci = r * this.cols + c;
          const sharp = clamp(1 + SHARPNESS * (1 - aroundLvl[ci] / cellLevel[ci]), 0.65, 1.5);
          Painter._exposeRGB(cellMean[ci * 3] * sharp, cellMean[ci * 3 + 1] * sharp, cellMean[ci * 3 + 2] * sharp, front, ci * 3);
          back[ci * 3] = front[ci * 3] * CELL_FILL;
          back[ci * 3 + 1] = front[ci * 3 + 1] * CELL_FILL;
          back[ci * 3 + 2] = front[ci * 3 + 2] * CELL_FILL;

          let lo = 1e9, hi = -1e9, sIdx = 0;
          for (let dy = 0; dy < down; dy++) {
            const sy = r * down + dy;
            for (let dx = 0; dx < across; dx++) {
              const idx = (sy * sampW + c * across + dx) * 3;
              const l = combined[idx] * LUMA[0] + combined[idx + 1] * LUMA[1] + combined[idx + 2] * LUMA[2];
              lightSample[sIdx++] = l;
              if (l < lo) lo = l;
              if (l > hi) hi = l;
            }
          }

          if (hi - lo > Math.max(EDGE_CONTRAST, EDGE_SHARE * hi)) {
            const invSpan = 1 / (hi - lo);
            let meanShare = 0;
            for (let s = 0; s < dims; s++) {
              share[s] = (lightSample[s] - lo) * invSpan;
              meanShare += share[s];
            }
            meanShare /= dims;

            if (cellKind[ci] !== SPARK_M) {
              let bestE = 0, bestScore = -1e9;
              for (let e = 0; e < this.edgeCodes.length; e++) {
                let dot = 0;
                const eb = e * dims;
                for (let s = 0; s < dims; s++) dot += (share[s] - meanShare) * this.edgeShapes[eb + s];
                if (dot > bestScore) { bestScore = dot; bestE = e; }
              }
              chars[ci] = this.edgeCodes[bestE];
            }

            let br = 0, bg = 0, bb = 0, bwSum = 0;
            let dr = 0, dg = 0, db = 0, dwSum = 0;
            sIdx = 0;
            for (let dy = 0; dy < down; dy++) {
              const sy = r * down + dy;
              for (let dx = 0; dx < across; dx++) {
                const shVal = share[sIdx++];
                const wB = shVal * shVal, wD = (1 - shVal) * (1 - shVal);
                const idx = (sy * sampW + c * across + dx) * 3;
                br += combined[idx] * wB; bg += combined[idx + 1] * wB; bb += combined[idx + 2] * wB; bwSum += wB;
                dr += combined[idx] * wD; dg += combined[idx + 1] * wD; db += combined[idx + 2] * wD; dwSum += wD;
              }
            }
            br /= bwSum; bg /= bwSum; bb /= bwSum;
            dr /= dwSum; dg /= dwSum; db /= dwSum;
            Painter._exposeRGB(br * EDGE_LIGHT, bg * EDGE_LIGHT, bb * EDGE_LIGHT, front, ci * 3);
            Painter._exposeRGB(
              dr + (cellMean[ci * 3] - dr) * EDGE_FILL,
              dg + (cellMean[ci * 3 + 1] - dg) * EDGE_FILL,
              db + (cellMean[ci * 3 + 2] - db) * EDGE_FILL,
              tmpCol, 0
            );
            back[ci * 3] = tmpCol[0] * CELL_FILL;
            back[ci * 3 + 1] = tmpCol[1] * CELL_FILL;
            back[ci * 3 + 2] = tmpCol[2] * CELL_FILL;
          }
          if (chars[ci] !== this.blank) letterCount++;
        }
      }

      const out = this.frameData.data;
      out.fill(0);
      for (let i = 3; i < out.length; i += 4) out[i] = 255;

      const cw = this.cellW, ch = this.cellH, gw = this.gridW, gh = this.gridH, W = this.width;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const ci = r * this.cols + c;
          const fr = front[ci * 3], fg = front[ci * 3 + 1], fb = front[ci * 3 + 2];
          const br = back[ci * 3], bg = back[ci * 3 + 1], bb = back[ci * 3 + 2];
          const glyphBase = chars[ci] * cw * ch;

          for (let py = 0; py < ch; py++) {
            const gy = r * ch + py;
            const sy = ((gy + 0.5) * sh) / gh - 0.5;
            const y0 = clamp(Math.floor(sy), 0, sh - 1), y1 = Math.min(y0 + 1, sh - 1), fy = clamp(sy - y0, 0, 1);
            for (let px = 0; px < cw; px++) {
              const gx = c * cw + px;
              const sx = ((gx + 0.5) * sw) / gw - 0.5;
              const x0 = clamp(Math.floor(sx), 0, sw - 1), x1 = Math.min(x0 + 1, sw - 1), fx = clamp(sx - x0, 0, 1);
              const i00 = (y0 * sw + x0) * 3, i01 = (y0 * sw + x1) * 3;
              const i10 = (y1 * sw + x0) * 3, i11 = (y1 * sw + x1) * 3;
              const w00 = (1 - fy) * (1 - fx), w01 = (1 - fy) * fx, w10 = fy * (1 - fx), w11 = fy * fx;

              const glR = glow[i00] * w00 + glow[i01] * w01 + glow[i10] * w10 + glow[i11] * w11;
              const glG = glow[i00 + 1] * w00 + glow[i01 + 1] * w01 + glow[i10 + 1] * w10 + glow[i11 + 1] * w11;
              const glB = glow[i00 + 2] * w00 + glow[i01 + 2] * w01 + glow[i10 + 2] * w10 + glow[i11 + 2] * w11;

              const ink = this.atlas[glyphBase + py * cw + px] / 255;
              const lr = fr * ink + br * (1 - ink);
              const lg = fg * ink + bg * (1 - ink);
              const lb = fb * ink + bb * (1 - ink);

              const dst = (gy * W + gx) * 4;
              out[dst] = Math.round(clamp(Math.max(glR, lr), 0, 1) * 255);
              out[dst + 1] = Math.round(clamp(Math.max(glG, lg), 0, 1) * 255);
              out[dst + 2] = Math.round(clamp(Math.max(glB, lb), 0, 1) * 255);
            }
          }
        }
      }

      this.ctx.putImageData(this.frameData, 0, 0);
      this._drawHud(bloomShare, daylight, letterCount);
      return this.canvas;
    }

    _drawHud(bloom, daylight, letters) {
      const ctx = this.ctx;
      const margin = Math.round(HUD_MARGIN * this.k);
      const line = Math.round(this.hudSize * 1.35);
      const lines = [
        [`bloom ${String(Math.round(bloom * 100)).padStart(3, " ")}%   daylight ${String(Math.round(daylight * 100)).padStart(3, " ")}%`, HUD_DIM],
        [`letters ${letters.toLocaleString("en-US")}`, HUD_DIM],
      ];
      ctx.font = this.hudFontStr;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const top = this.height - margin - line * lines.length;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillStyle = lines[i][1];
        ctx.fillText(lines[i][0], margin, top + i * line);
      }
    }
  }

  // --- Responsive Device Tuning ---
  function getDeviceSettings() {
    const params = new URLSearchParams(location.search);
    const scaleParam = parseFloat(params.get("scale"));
    const fpsParam = parseInt(params.get("fps"), 10);

    const isTouch = matchMedia("(pointer: coarse)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displayW = Math.min(window.innerWidth, window.innerHeight * (WIDTH / HEIGHT));

    // Match physical screen pixels without exhausting mobile RAM
    const lowMem = navigator.deviceMemory && navigator.deviceMemory <= 4;
    const maxScale = isTouch ? (lowMem ? 0.78 : 0.92) : 1.0;
    const minScale = isTouch ? 0.65 : 0.72;
    const autoScale = clamp((displayW * dpr) / WIDTH, minScale, maxScale);

    const scale = Number.isFinite(scaleParam) ? clamp(scaleParam, 0.2, 2.0) : autoScale;
    const fps = Number.isFinite(fpsParam) ? clamp(fpsParam, 12, 60) : (isTouch ? 24 : FPS);
    const charScale = displayW < 480 ? 1.18 : 1.0;
    const maxWorkers = isTouch ? (lowMem ? 2 : 3) : 6;

    return { scale, fps, charScale, isTouch, maxWorkers };
  }

  // --- Interactive Player & WebM Recorder ---
  function main() {
    const { scale, fps, charScale, isTouch, maxWorkers } = getDeviceSettings();
    const width = 2 * Math.round((WIDTH * scale) / 2);
    const height = 2 * Math.round((HEIGHT * scale) / 2);

    const canvas = document.getElementById("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    const progressEl = document.getElementById("progress");
    const statusEl = document.getElementById("status");

    // Safari falls back to huge PNGs for WebP canvas blobs; use crisp JPEG there
    const supportsWebP = (() => {
      const probe = document.createElement("canvas");
      probe.width = probe.height = 1;
      return probe.toDataURL("image/webp").startsWith("data:image/webp");
    })();
    const frameMime = supportsWebP ? "image/webp" : "image/jpeg";
    const frameQuality = supportsWebP ? 0.96 : 0.92;

    const total = Math.round((INTRO_SECONDS + LOOP_SECONDS) * fps);
    const frames = new Array(total);
    const readyHint = isTouch ? "Tap: pause · Double-tap: replay" : "Space: pause · R: replay · S: save";

    let ready = 0, index = 0, paused = false, playing = false, began = 0;
    let recording = false, recorder = null, recChunks = [], recFrame = 0;
    let tabHidden = false, lastTap = 0, workerUrl = null, statusTimer = null;

    function setStatus(msg) {
      if (statusTimer) {
        clearTimeout(statusTimer);
        statusTimer = null;
      }
      statusEl.textContent = msg;
    }

    function flashStatus(msg, ms = 1200) {
      setStatus(msg);
      statusTimer = setTimeout(() => {
        statusTimer = null;
        if (!recording && done === total) {
          statusEl.textContent = paused ? (isTouch ? "Paused (tap to resume)" : "Paused") : readyHint;
        }
      }, ms);
    }

    function encodeFrame(srcCanvas) {
      return new Promise(resolve => srcCanvas.toBlob(blob => resolve(blob), frameMime, frameQuality));
    }

    let done = 0;
    function store(frame, blob) {
      frames[frame] = blob;
      done++;
      while (ready < total && frames[ready]) ready++;
      if (!began) began = performance.now();

      const pct = Math.floor((100 * done) / total);
      progressEl.style.width = `${pct}%`;
      if (!playing && ready > 1) {
        const elapsed = (performance.now() - began) / 1000;
        const left = (elapsed / Math.max(1, done - 1)) * (total - done);
        if (ready === total || (ready > total / 4 && left * 1.3 < ready / fps)) {
          playing = true;
          progressEl.classList.add("hidden");
        }
      }
      if (done === total && workerUrl) {
        URL.revokeObjectURL(workerUrl);
        workerUrl = null;
      }
      if (!recording && !statusTimer) {
        statusEl.textContent = done === total ? readyHint : `Preparing ${pct}%`;
      }
    }

    // Fallback when workers are unavailable: render one frame at a time here.
    let painter = null;
    async function renderHere() {
      if (ready >= total) return;
      painter = painter || new Painter(width, height, charScale);
      const frame = ready;
      const rendered = painter.draw(frame / fps);
      if (frame === 0) ctx.drawImage(rendered, 0, 0);
      store(frame, await encodeFrame(rendered));
      setTimeout(renderHere, 0);
    }

    function renderInParallel() {
      const count = Math.min(maxWorkers, (navigator.hardwareConcurrency || 2) - 1);
      if (count < 2 || typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") return false;
      const workers = [];
      let next = 0, failed = false;
      const give = worker => {
        if (next < total) {
          worker.postMessage({
            frame: next++,
            width,
            height,
            fps,
            charScale,
            frameMime,
            frameQuality,
          });
        } else {
          worker.terminate();
        }
      };
      const fail = () => {
        if (failed) return;
        failed = true;
        workers.forEach(w => w.terminate());
        if (workerUrl) {
          URL.revokeObjectURL(workerUrl);
          workerUrl = null;
        }
        renderHere();
      };
      try {
        workerUrl = URL.createObjectURL(new Blob([`(${bouquet})();`], { type: "text/javascript" }));
        for (let i = 0; i < count; i++) {
          const worker = new Worker(workerUrl);
          worker.onerror = fail;
          worker.onmessage = async e => {
            if (failed) return;
            if (e.data.error) return fail();
            if (e.data.frame === 0 && !playing) {
              const bmp = await createImageBitmap(e.data.blob);
              ctx.drawImage(bmp, 0, 0);
              bmp.close();
            }
            store(e.data.frame, e.data.blob);
            give(worker);
          };
          workers.push(worker);
          give(worker);
        }
      } catch (err) {
        workers.forEach(w => w.terminate());
        if (workerUrl) {
          URL.revokeObjectURL(workerUrl);
          workerUrl = null;
        }
        return false;
      }
      return true;
    }

    let lastTick = 0, decoding = false;
    const interval = 1000 / fps;
    async function tick(now) {
      requestAnimationFrame(tick);
      if (!playing || tabHidden || decoding || now - lastTick < interval - 1) return;
      lastTick = lastTick && now - lastTick <= interval * 2 ? lastTick + interval : now;

      const prevIndex = index;
      const shown = Math.min(prevIndex, ready - 1);
      if (frames[shown]) {
        decoding = true;
        try {
          const bmp = await createImageBitmap(frames[shown]);
          ctx.drawImage(bmp, 0, 0);
          bmp.close();
        } finally {
          decoding = false;
        }
      }
      if (recording) {
        recFrame++;
        setStatus(`Recording ${Math.floor((100 * recFrame) / total)}%`);
        if (recFrame >= total) {
          recorder.stop();
          recording = false;
        }
      }
      if (!paused && index === prevIndex) index = (shown + 1) % total;
    }

    function startRecording() {
      if (recording || ready < total) return;
      if (typeof MediaRecorder === "undefined") {
        flashStatus("Recording not supported in this browser", 2000);
        return;
      }
      const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : MediaRecorder.isTypeSupported("video/webm")
          ? "video/webm"
          : "";
      if (!mime) {
        flashStatus("WebM recording not supported here", 2000);
        return;
      }
      recChunks = [];
      recFrame = 0;
      index = 0;
      paused = false;
      recorder = new MediaRecorder(canvas.captureStream(fps), { mimeType: mime, videoBitsPerSecond: 12_000_000 });
      recorder.ondataavailable = e => { if (e.data.size) recChunks.push(e.data); };
      recorder.onstop = () => {
        const url = URL.createObjectURL(new Blob(recChunks, { type: mime }));
        const a = document.createElement("a");
        a.href = url;
        a.download = "tulip_lily_bouquet.webm";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        flashStatus("Saved tulip_lily_bouquet.webm", 2500);
      };
      recording = true;
      setStatus("Recording 0%");
      recorder.start();
    }

    // Touch / click controls for phones & tablets
    canvas.addEventListener("pointerup", e => {
      if (e.button && e.button !== 0) return;
      const now = performance.now();
      if (now - lastTap < 300) {
        index = 0;
        paused = false;
        flashStatus("Replaying...", 1000);
      } else {
        paused = !paused;
        setStatus(paused ? (isTouch ? "Paused (tap to resume)" : "Paused") : readyHint);
      }
      lastTap = now;
    });

    // Keyboard controls for desktop
    window.addEventListener("keydown", e => {
      if (e.code === "Space") {
        e.preventDefault();
        paused = !paused;
        setStatus(paused ? "Paused" : readyHint);
      } else if (e.key === "r" || e.key === "R") {
        index = 0;
        paused = false;
        flashStatus("Replaying...", 1000);
      } else if (e.key === "s" || e.key === "S") {
        startRecording();
      }
    });

    // Pause frame decoding when switching apps/tabs to save phone battery
    document.addEventListener("visibilitychange", () => {
      tabHidden = document.hidden;
    });

    if (!renderInParallel()) renderHere();
    requestAnimationFrame(tick);
  }

  function work() {
    let painter = null;
    self.onmessage = async e => {
      const { frame, width, height, fps, charScale, frameMime, frameQuality } = e.data;
      try {
        painter = painter || new Painter(width, height, charScale);
        const rendered = painter.draw(frame / fps);
        const blob = await rendered.convertToBlob({ type: frameMime, quality: frameQuality });
        self.postMessage({ frame, blob });
      } catch (err) {
        self.postMessage({ error: String(err) });
      }
    };
  }

  if (IN_WORKER) work();
  else window.addEventListener("DOMContentLoaded", main);
})();