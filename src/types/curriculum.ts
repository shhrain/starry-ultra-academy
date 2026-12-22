export type SubjectId = 'math' | 'chinese' | 'english' | 'art' | 'reading';
export type StageId = 'stage-1-middle' | 'stage-2-prep' | 'stage-3-school';
export type VoiceRole = 'hero' | 'guide' | 'english';
export type MonsterType = 'chomp' | 'foggy' | 'bubble' | 'scribble';

export interface LearningStageInfo {
  id: StageId;
  order: number;
  title: string;
  shortTitle: string;
  ageRange: string;
  tagline: string;
  goalSummary: string;
  defaultUnlocked: boolean;
}

export interface CourseModule {
  id: string;
  subject: SubjectId;
  stageId: StageId;
  order: number;
  title: string;
  description: string;
  emoji: string;
}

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

// ---------- V2.0 Unified 6-Step Structured Lesson & Activity Model ----------

export type LessonActivityKind =
  | 'guided_counting'
  | 'drag_decompose'
  | 'single_choice'
  | 'pictograph_discover'
  | 'hanzi_recognize'
  | 'hanzi_trace';

export interface LessonTeachCard {
  id: string;
  title: string;
  mentorLine: string;
  visualEmoji: string;
  visualSummary: string;
  interactiveDemo?:
    | {
        kind: 'count_demo';
        target: number;
        itemEmoji: string;
      }
    | {
        kind: 'decompose_demo';
        total: number;
        leftPart: number;
        rightPart: number;
        itemEmoji: string;
      }
    | {
        kind: 'pictograph_demo';
        char: string;
        pinyin: string;
        meaning: string;
        mnemonic: string;
        emoji: string;
        words: string[];
      };
}

export interface BaseLessonActivity {
  id: string;
  kind: LessonActivityKind;
  phase: 'practice' | 'challenge';
  difficulty: 1 | 2 | 3;
  knowledgePointId: string;
  prompt: string;
  hint: string;
}

export interface GuidedCountingActivity extends BaseLessonActivity {
  kind: 'guided_counting';
  targetCount: number;
  itemEmoji: string;
  options: number[];
  answer: number;
}

export interface DragDecomposeActivity extends BaseLessonActivity {
  kind: 'drag_decompose';
  total: number;
  knownPart: number;
  itemEmoji: string;
  leftBoxLabel?: string;
  rightBoxLabel?: string;
  options: number[];
  answer: number;
}

export interface SingleChoiceActivity extends BaseLessonActivity {
  kind: 'single_choice';
  visualCaption?: string;
  visualItems?: { emoji: string; count: number; label?: string }[];
  equationText?: string;
  options: { value: string; label: string; emoji?: string }[];
  answer: string;
}

export interface PictographDiscoverActivity extends BaseLessonActivity {
  kind: 'pictograph_discover';
  char: string;
  pinyin: string;
  meaning: string;
  mnemonic: string;
  emoji: string;
  words: string[];
  sentence: string;
}

export interface HanziRecognizeActivity extends BaseLessonActivity {
  kind: 'hanzi_recognize';
  char: string;
  pinyin: string;
  wordHint: string;
  emoji: string;
  choices: string[];
  answer: string;
}

export interface HanziTraceActivity extends BaseLessonActivity {
  kind: 'hanzi_trace';
  char: string;
  pinyin: string;
  meaning: string;
}

export type LessonActivity =
  | GuidedCountingActivity
  | DragDecomposeActivity
  | SingleChoiceActivity
  | PictographDiscoverActivity
  | HanziRecognizeActivity
  | HanziTraceActivity;

export interface StructuredLesson {
  id: string;
  order: number;
  title: string;
  estimatedMinutes: number;
  introLine: string;
  teachCards: LessonTeachCard[];
  activities: LessonActivity[];
  summaryGoal: string;
}

export interface ChapterMeta {
  id: string;
  subject: SubjectId;
  stageId: StageId;
  moduleId?: string;
  order: number;
  title: string;
  subtitle: string;
  emoji: string;
  estimatedMinutes: number;
  knowledgePointIds: string[];
  source: 'builtin' | 'custom_ai';
  lessons?: StructuredLesson[];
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
