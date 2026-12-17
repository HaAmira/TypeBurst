/**
 * Local word dataset (300+ English words) grouped by category.
 * Words are selected by difficulty level; see `pickWord`.
 */

export type WordCategory =
  | "beginner"
  | "intermediate"
  | "advanced"
  | "programming"
  | "technology"
  | "random";

export const WORDS: Record<WordCategory, readonly string[]> = {
  beginner: [
    "cat", "dog", "apple", "book", "house", "sun", "moon", "tree", "fish", "bird",
    "milk", "rain", "star", "cake", "door", "shoe", "ball", "hand", "farm", "boat",
    "cup", "hat", "lamp", "leaf", "road", "sand", "wind", "corn", "duck", "frog",
    "gold", "hill", "king", "lake", "nest", "pear", "ring", "sock", "wolf", "yard",
    "bear", "bell", "cart", "clay", "dust", "fire", "gate", "horse", "ice", "jam",
    "kite", "lion", "mask", "note", "oven", "pond", "queen", "rock", "snow", "toy",
  ],
  intermediate: [
    "computer", "keyboard", "developer", "internet", "monitor", "printer", "window", "picture",
    "morning", "evening", "holiday", "journey", "library", "machine", "mountain", "notebook",
    "package", "passion", "problem", "quality", "reading", "science", "sentence", "shoulder",
    "silence", "station", "student", "teacher", "traffic", "weather", "captain", "chapter",
    "concert", "country", "diamond", "distance", "elephant", "evidence", "festival", "freedom",
    "grammar", "harvest", "history", "hospital", "instant", "kitchen", "language", "marriage",
    "measure", "mystery", "network", "opinion", "outside", "painting", "pattern", "physics",
    "planet", "pocket", "railway", "recipe", "respect", "society",
  ],
  advanced: [
    "architecture", "implementation", "optimization", "consciousness", "extraordinary",
    "infrastructure", "responsibility", "transformation", "characteristic", "recommendation",
    "sustainability", "acknowledgement", "administration", "collaboration", "communication",
    "configuration", "determination", "differentiate", "encouragement", "environmental",
    "establishment", "experimental", "identification", "institutional", "international",
    "interpretation", "investigation", "manufacturing", "misunderstanding", "opportunities",
    "organizational", "philosophical", "predictability", "professionally", "psychological",
    "qualification", "rehabilitation", "representative", "revolutionary", "simultaneously",
    "sophisticated", "specification", "straightforward", "technological", "understanding",
    "unprecedented", "vulnerability", "accomplishment", "accountability", "approximately",
    "circumstances", "comprehension", "consequential", "constitutional", "demonstration",
    "entrepreneurial", "extraordinarily", "incomprehensible", "indistinguishable", "internationally",
  ],
  programming: [
    "javascript", "typescript", "react", "node", "database", "algorithm", "function", "component",
    "variable", "boolean", "array", "object", "promise", "async", "await", "import",
    "export", "module", "compiler", "runtime", "closure", "recursion", "iterator", "generator",
    "interface", "generic", "mutation", "reducer", "context", "provider", "middleware", "router",
    "endpoint", "schema", "query", "selector", "migration", "index", "cache", "buffer",
    "thread", "socket", "payload", "callback", "debounce", "throttle", "hydration", "renderer",
    "template", "syntax", "parser", "linter", "bundler", "namespace", "dependency", "repository",
    "branch", "commit", "merge", "deploy",
  ],
  technology: [
    "server", "cloud", "subnet", "protocol", "browser", "firewall", "encryption", "bandwidth",
    "hardware", "software", "storage", "backup", "cluster", "container", "kernel", "pipeline",
    "latency", "gateway", "terminal", "wireless", "satellite", "processor", "graphics", "display",
    "sensor", "robotics", "quantum", "blockchain", "analytics", "automation", "dashboard", "telemetry",
    "microchip", "battery", "circuit", "bluetooth", "streaming", "virtual", "augmented", "firmware",
    "digital", "binary", "hosting", "domain", "throughput", "session", "cookie", "token",
    "identity", "biometric",
  ],
  random: [
    "orbit", "velvet", "cascade", "harbor", "meadow", "lantern", "compass", "voyage",
    "thunder", "crystal", "ember", "glacier", "horizon", "mosaic", "nebula", "prism",
    "quartz", "ripple", "summit", "twilight", "vortex", "whisper", "zenith", "aurora",
    "breeze", "canyon", "drift", "echo", "flare", "gravity", "haven", "ivory",
    "jungle", "keeper", "legend", "marble", "nomad", "oasis", "pulse", "quiver",
    "radiant", "spiral", "tundra", "umbra", "valley", "willow", "xenon", "yonder",
  ],
};

/** Word pools per difficulty level (1-4). Higher level = longer / harder words. */
const LEVEL_POOLS: Record<number, readonly WordCategory[]> = {
  1: ["beginner", "random"],
  2: ["beginner", "intermediate", "random", "technology"],
  3: ["intermediate", "programming", "technology", "advanced"],
  4: ["advanced", "programming", "intermediate", "technology"],
};

/** Difficulty offsets the level so "hard" starts with tougher words. */
const DIFFICULTY_LEVEL_OFFSET = { easy: 0, medium: 1, hard: 2 } as const;

export function poolForLevel(level: number): readonly string[] {
  const clamped = Math.min(4, Math.max(1, Math.round(level)));
  const categories = LEVEL_POOLS[clamped] ?? LEVEL_POOLS[1]!;
  return categories.flatMap((category) => WORDS[category]);
}

/**
 * Picks a word for the given level that is not already in use.
 * Falls back to a suffix-free unique search across the whole dataset.
 */
export function pickWord(level: number, exclude: ReadonlySet<string>): string {
  const pool = poolForLevel(level).filter((word) => !exclude.has(word));
  if (pool.length > 0) {
    return pool[Math.floor(Math.random() * pool.length)]!;
  }
  const all = Object.values(WORDS)
    .flat()
    .filter((word) => !exclude.has(word));
  return all.length > 0
    ? all[Math.floor(Math.random() * all.length)]!
    : `word${Math.floor(Math.random() * 1000)}`;
}

export function levelOffsetForDifficulty(difficulty: keyof typeof DIFFICULTY_LEVEL_OFFSET): number {
  return DIFFICULTY_LEVEL_OFFSET[difficulty];
}

export const TOTAL_WORD_COUNT = Object.values(WORDS).reduce((sum, list) => sum + list.length, 0);
