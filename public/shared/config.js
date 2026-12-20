export const W = 800,
  H = 450,
  ZONE = 0.3 * W,
  THICK = 6,
  LENGTH = 80,
  R = 5,
  INSET = 40;
export const MOVE = 1500,
  PING_INTERVAL = 2000,
  TICK_BUDGET = 16,
  START = 340,
  KMH_MAX = 130,
  SPEED_COLORS = ["white", "#ffeb55", "#ff9029", "#ff374f"],
  MAX = 1100,
  GAIN = 1.06,
  ANGLE = Math.PI / 3;
export const MIN_STOP = 30,
  MAX_STOP = 120,
  STEP = 2;
export const HZ = 60,
  SEND = 30,
  BUFFER = 100,
  RETURN = 30000,
  COUNT = 3000,
  BREAK = 1000,
  WIN = 7;
export const WIDTH = 480,
  HEIGHT = 270,
  FX = { trail: 10, sparks: 14, shake: 5, flash: 160, celebrate: 900 };
export const EXTRAPOLATION_MS = 150,
  INPUT_HISTORY_MS = 2000,
  SNAP_DISTANCE = 100,
  CORRECTION = 0.2,
  MAX_STEPS = 5;
export const DASH_TIME = 0.12,
  DASH_DISTANCE = 140,
  DASH_WINDOW = 0.08,
  DASH_GAIN = 1.7,
  DASH_STOP = 140,
  DASH_HIT_NOTES = [220, 110, 55, 330],
  DASH_SPEED = DASH_DISTANCE / DASH_TIME,
  DASH_CD = 1.5,
  SPIN = 2.4,
  HALF_LIFE = 0.6,
  MIN_X = 0.35,
  PUSH = 0.15;
export const HIT_METER = 2.5,
  EDGE_METER = 7.5,
  STAR_METER = 12.5,
  STAR_MIN = 6 * HZ,
  STAR_MAX = 10 * HZ,
  STAR_LIFE = 12 * HZ,
  STAR_BLINK = 2 * HZ,
  STAR_NOTES = [880, 1320, 1760],
  LOSS_METER = 5,
  FULL = 100,
  ARM = 3 * HZ,
  SUPER_MIN = 0.9 * MAX,
  POWER_MAX = (180 * MAX) / KMH_MAX,
  ULTRA_MAX = (220 * MAX) / KMH_MAX,
  FAST_RETURN = 0.9,
  ULTRA_STOP = 200,
  ULTRA_COLOR = "#d992ff",
  ULTRA_SHAKE = 1.35,
  SUPER_GAIN = 1.5,
  SUPER_SPIN = 6,
  SUPER_FLASH = 220,
  WALL_EVERY = 3,
  WALL_WARN = HZ,
  WALL_WIDTH = 6,
  BLINK = 100;
export const MAX_ITEMS = 2,
  ITEM_RADIUS = 12,
  STANDARD = 10 * HZ,
  FREEZE_TIME = HZ,
  LONG = 1.5,
  SHORT = 0.65,
  EXTRA_ANGLE = (25 * Math.PI) / 180,
  NOTICE = 2000;
export const HUD = {
  icon: 24,
  itemSize: 19,
  pulse: 2,
  pulseMs: 260,
  perRow: 7,
  iconGap: 6,
  effectsY: 63,
  meterWidth: 60,
  meterY: 47,
  meterHeight: 3,
  promptY: 59,
  promptSize: 6,
  glow: 10,
  barWidth: 2,

  dashOffset: 8,
  armedPadding: 3,
  duckSize: 16,
  superShake: 2,
};
export const SUPER_NOTES = [165, 330, 660, 1320, 880],
  BONUS_NOTES = [660, 880, 990];
export const NICK_MIN = 3,
  NICK_MAX = 16,
  PIN_LIMIT = 5,
  PIN_WINDOW = 600000,
  INITIAL_ELO = 1000;
export const LIMITS = [5, 7, 11];
export const HIT_FX = 480,
  GHOSTS = 6,
  DASH_NOTES = [440, 880];
export const BOT = {
    easy: { name: "Łatwy", reaction: 300, error: 75, dash: 0 },
    medium: {
      name: "Średni",
      reaction: 180,
      error: 40,

      dash: 0.25,
    },
    hard: { name: "Trudny", reaction: 90, error: 9, dash: 1 },
  },
  BOT_RANGE = 4,
  BOT_DASH_RANGE = DASH_TIME + DASH_WINDOW;
export const ROLL = 2.5 * HZ,
  DEFENSE = 4 * HZ;
export const ROUND_RATES = {
    RZADKO: 0.12,
    CLASSIC: 0.25,
    CZĘSTO: 0.4,
    CHAOS: 0.6,
  },
  RANDOM_ROUNDS = 3,
  ROUND_INTRO = 2 * HZ,
  BRICKS = Math.round(H / (4 * R)),
  MINI = 0.6,
  FAST = 0.7 * MAX,
  LIGHT = 48,
  GOLD = 2;
export const ELO_K = 32,
  ELO_SCALE = 400,
  TOP = 50,
  RECENT = 30;
export const SENSITIVITY = { min: 0.5, max: 2, step: 0.1, default: 1 };
export const DRAFT_SIZE = 2,
  TURN = 20 * HZ,
  BOT_MIN = HZ,
  BOT_MAX = 2 * HZ,
  INTRO = 4 * HZ,
  IMPACT = HZ;
export const CURVE_SPIN = SPIN * 2.5;
export const REWIND_TICKS = 1.5 * HZ,
  HISTORY_TICKS = 2 * HZ,
  REWIND_MS = 500,
  REWIND_STOP = 250,
  SWING_THRESHOLD = 0.6,
  SWING_SPIN = 2,
  INVISIBLE = 4 * HZ,
  GIANT_TIME = 5 * HZ,
  GIANT_SIZE = 2.5,
  WIND_TIME = 4 * HZ,
  WIND_FORCE = 260,
  TELEPORT_STOP = 250,
  CLEARANCE = 120,
  SHADOW_ANGLE = Math.PI / 15,
  SHADOW_ALPHA = 0.85;
export const WATCHERS = 8,
  SUMMARY = 15 * HZ;
export const PICKUP_RATES = Object.freeze({
    off: 0,
    RZADKO: 0.25,
    CLASSIC: 0.5,
    CZĘSTO: 0.75,
    CHAOS: 1,
  }),
  ITEM_MIN = 2 * HZ,
  ITEM_MAX = 6 * HZ,
  ITEM_LIFE = 10 * HZ,
  HIDE_DELAY = 1.5 * HZ,
  HIDE_TIME = 2 * HZ,
  POWER_HIT = 1.8,
  OUTLINE = 0.32;

export const RECORD_LIMIT = 10;
export const CHAT_LIMIT = 200,
  CHAT_SIZE = 50,
  CHAT_DELAY = 1000,
  BUBBLE = 3000;
export const CLICK_WAIT = 10 * HZ;
export const CLASSIC = Object.freeze({
  advantage: false,
  wall: true,
  pickups: "CLASSIC",
  rounds: "all",
  frequency: "CLASSIC",
  selected: Object.freeze([]),
  limit: WIN,
  special: "ban",
});
export const MATCH_NOTICE = 1.5 * HZ;
export const EMOTES = ["KWAK!", "GG", "TY KURWO!", "🔥"],
  EMOTE_MS = 1500,
  EMOTE_DELAY = 3000;
export const REPLAY_MS = 4000,
  FREEZE_MS = 500,
  HISTORY_MS = REPLAY_MS + 500,
  SLOW = 0.4,
  MIN_CLIP = 4500,
  MAX_CLIP = 7500,
  CAPTION_MS = 700;
export const PLAYER_COLORS = ["#ffdb58", "#50ecd7"],
  VEIL = { zone: 0.105, edge: 0.32, smoke: 400, flash: 180 };
export const CUP = {
  min: 3,
  max: 32,
  wait: 120000,
  intermission: 10000,
  returnDelay: 3500,
  poll: 500,
};
export const FIELD_GOAL_MS = 1000;
export function pickupMode(value) {
  return value === false
    ? "off"
    : typeof value === "string" && Object.hasOwn(PICKUP_RATES, value)
      ? value
      : CLASSIC.pickups;
}
export const ROOM_LENGTH = 4,
  ROOM_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789",
  WORD_CHANCE = 0.25,
  ROOM_WORDS = [
    "DUPA",
    "CHUJ",
    "CIPA",
    "KUPA",
    "PUPA",
    "BEKA",
    "KWAK",
    "GLUT",
    "SIUR",
    "ZUPA",
  ];
export const BLOCK_HEIGHT = H / BRICKS,
  CLUSTER_GAP = 30,
  SERVE_GAP = 40,
  EDGE_GAP = 20,
  GOAL_GAP = W * 0.2;
export const DOUBLE_H = H * 1.3,
  DOUBLE_METER = 2,
  TEAM_BAN_WAIT = 15 * HZ;
export const SWAP_HOLD = 0.2,
  SWAP_FX = 300;
export const TRAINING_MAX = (999 * MAX) / KMH_MAX,
  RECORD_NOTICE = HZ;
export const WALL_MIN_ANGLE = (10 * Math.PI) / 180,
  TRAINING_STILL_Y = 1,
  TRAINING_JITTER_MIN = (4 * Math.PI) / 180,
  TRAINING_JITTER_MAX = (8 * Math.PI) / 180,
  WALL_STOP = 40,
  WALL_DASH_STOP = 60;
export const KING_LOAD_MS = 3000;
export const KING_ZONE = W * 0.4,
  KING_SERVE = (W * 55) / 100,
  KING_WALL = W * 0.7,
  KING_TOP = H * 0.25,
  KING_BOTTOM = H * 0.75,
  KING_CUE = HZ,
  KING_NOTICE = 2 * HZ;
