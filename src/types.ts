export interface WordItem {
  id: string;
  day: number;
  /** Korean word (card front) */
  word: string;
  /** Revised Romanization */
  romanization?: string;
  /** Pronunciation written in Arabic letters */
  pronunciation?: string;
  /** Arabic meaning */
  meaning: string;
  /** Korean example sentence */
  example: string;
  /** Arabic translation of the example (may be empty) */
  example_ar?: string;
  /** Eng-Study headword this Korean meaning comes from */
  english?: string;
  /** Eng-Study English example sentence */
  example_en?: string;
  audioUrl?: string;
  exampleAudioUrl?: string;
}

export interface DayData {
  day: number;
  words: WordItem[];
  dayAudioUrl?: string;
}

export interface StudyManifest {
  days: DayData[];
  totalWords: number;
  sourceInfo: string;
}

export type PlaybackSpeed = 0.75 | 1 | 1.25;

/** Which side of the study card stays covered until tapped */
export type HideTarget = 'none' | 'meaning' | 'word';

export interface StudyProgress {
  /** Word IDs marked as studied/known */
  studiedIds: string[];
  /** Unknown (wrong) word IDs stored per day (keyed by day number string) */
  wrongByDay: Record<string, string[]>;
  /** Consecutive correct answer count per word ID in wrong-answer quiz */
  wrongCorrectStreak: Record<string, number>;
  /** Preferred audio playback speed */
  speed: PlaybackSpeed;
  /** Side of the study card covered until revealed (default 'none') */
  hide: HideTarget;
  /** Days whose first learning pass (just next, no known/unknown) is finished */
  learnedDays: number[];
}

/** learn: flip through to memorize; check: mark each word known or unknown */
export type StudyMode = 'learn' | 'check';
