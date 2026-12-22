export type SubjectId = 'math' | 'chinese' | 'english' | 'art' | 'reading';
export type StageId = 'stage-1-middle' | 'stage-2-prep';
export type VoiceRole = 'hero' | 'guide' | 'english';
export type MonsterType = 'chomp' | 'foggy' | 'bubble' | 'scribble';

export interface SubjectInfo {
  id: SubjectId;
  name: string;
  planetName: string;
  subtitle: string;
  voiceIntro: string;
  emoji: string;
  gradient: string;
  glowColor: string;
  accentHex: string;
  monsterType: MonsterType;
  monsterTitle: string;
}

export interface KnowledgePoint {
  id: string;
  subject: SubjectId;
  stageId: StageId;
  category: string;
  title: string;
  description: string;
  parentTip: string;
  prerequisites?: string[];
}

export interface ChapterMeta {
  id: string;
  subject: SubjectId;
  stageId: StageId;
  order: number;
  title: string;
  subtitle: string;
  emoji: string;
  estimatedMinutes: number;
  knowledgePointIds: string[];
  source: 'builtin' | 'custom_ai';
  isPlaceholder?: boolean;
  comingSoonNote?: string;
}

// ---------- Math ----------
export type MathQuestionKind = 'count' | 'compare' | 'decompose' | 'add_sub' | 'make_ten';

export interface MathQuestion {
  id: string;
  kind: MathQuestionKind;
  knowledgePointId: string;
  prompt: string;
  hint: string;
  itemEmoji: string;
  // For count
  targetCount?: number;
  // For compare
  leftCount?: number;
  rightCount?: number;
  compareGoal?: 'more' | 'less';
  // For decompose (total = leftPart + ?)
  total?: number;
  knownPart?: number;
  // For add_sub or make_ten
  operandA?: number;
  operandB?: number;
  operator?: '+' | '-';
  options: number[];
  answer: number;
  answerLabel?: string;
}

export interface MathChapter extends ChapterMeta {
  subject: 'math';
  questions: MathQuestion[];
}

// ---------- Chinese ----------
export interface ChineseCharItem {
  id: string;
  char: string;
  pinyin: string;
  meaning: string;
  mnemonic: string;
  emoji: string;
  words: string[];
  sentence: string;
  distractors: string[];
  knowledgePointId: string;
}

export interface ChineseChapter extends ChapterMeta {
  subject: 'chinese';
  items: ChineseCharItem[];
}

// ---------- English ----------
export interface EnglishWordItem {
  id: string;
  letter: string;
  lowercase: string;
  phonicsHint: string;
  word: string;
  zhMeaning: string;
  emoji: string;
  colorHex: string;
  exampleSentence: string;
  distractorWords: { word: string; emoji: string; zhMeaning: string }[];
  traceStrokes: Array<Array<[number, number]>>; // normalized 0..1 coordinates
  knowledgePointId: string;
}

export interface EnglishChapter extends ChapterMeta {
  subject: 'english';
  items: EnglishWordItem[];
}

// ---------- Art ----------
export type ArtWorkshopMode = 'free' | 'guided' | 'color-mix' | 'piano';

export interface GuidedDrawingTemplate {
  id: string;
  title: string;
  emoji: string;
  voiceIntro: string;
  steps: {
    instruction: string;
    svgPath: string;
    strokeColor: string;
  }[];
}

export interface PianoSong {
  id: string;
  title: string;
  emoji: string;
  notes: { noteIndex: number; lyric: string }[];
}

export interface ArtChapter extends ChapterMeta {
  subject: 'art';
  mode: ArtWorkshopMode;
  guidedTemplateIds?: string[];
}

// ---------- Reading ----------
export interface StoryPageEasterEgg {
  id: string;
  label: string;
  emoji: string;
  xPercent: number;
  yPercent: number;
  reactionText: string;
}

export interface StoryPage {
  pageNumber: number;
  sceneTheme: 'space' | 'planet' | 'rainbow' | 'sunset' | 'moon' | 'hero';
  illustrationEmoji: string;
  secondaryEmojis: string[];
  narration: string;
  highlightWords: string[];
  easterEgg: StoryPageEasterEgg;
}

export interface StoryQuizQuestion {
  id: string;
  knowledgePointId: string;
  prompt: string;
  hint: string;
  options: { id: string; label: string; emoji: string }[];
  answerId: string;
}

export interface ReadingChapter extends ChapterMeta {
  subject: 'reading';
  coverGradient: string;
  pages: StoryPage[];
  quiz: StoryQuizQuestion[];
}

export type AnyChapter =
  | MathChapter
  | ChineseChapter
  | EnglishChapter
  | ArtChapter
  | ReadingChapter;
