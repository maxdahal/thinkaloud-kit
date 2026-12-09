/* "note" is a plain note (the redesign). The others come from studies made before it and still show. */
export type Tag = "note" | "pass" | "struggle" | "fail" | "quote" | "friction";
export type Outcome = "pass" | "struggle" | "fail" | "skipped";

export const TAGS: { id: Tag; label: string }[] = [
  { id: "pass", label: "Pass" },
  { id: "struggle", label: "Struggle" },
  { id: "fail", label: "Fail" },
  { id: "quote", label: "Quote" },
  { id: "friction", label: "Friction" },
];

export const OUTCOMES: { id: Outcome; label: string }[] = [
  { id: "pass", label: "Pass" },
  { id: "struggle", label: "Struggle" },
  { id: "fail", label: "Fail" },
  { id: "skipped", label: "Skipped" },
];

export interface Task {
  id: string;
  title: string;
  prompt: string; // the scenario read to the participant
  success?: string; // what counts as success, shown to the moderator only
}

export interface Observation {
  id: string;
  participantId: string;
  taskId: string;
  t: number; // seconds into the session
  tag: Tag;
  note: string;
  groupId?: string; // a rainbow-sheet row
  observer?: string; // who wrote it, when notes are merged from several observers
}

export interface TranscriptCue {
  id: string;
  t: number; // start time in seconds
  speaker?: string;
  text: string;
}

export interface Session {
  id: string;
  label: string; // P1, P2...
  dateISO: string;
  durationSec: number;
  outcomes: Record<string, Outcome>; // by task id
  done: boolean;
  seq?: Record<string, number>; // Single Ease Question per task id, 1 (very hard) to 7 (very easy)
  sus?: number[]; // System Usability Scale answers, 10 items, each 1 (strongly disagree) to 5 (strongly agree)
  recordings?: Recording[]; // screen + mic recordings kept on this device (not in backups)
  transcript?: TranscriptCue[]; // imported .vtt/.srt or live speech-to-text transcript cues
}

/* A recording segment. The video lives in IndexedDB as numbered chunks under its id.
   start is the session time (seconds) when it began, so a note at time t sits at t - start in the video. */
export interface Recording {
  id: string;
  start: number;
  mime: string;
  bytes?: number;
}

export interface Group {
  id: string;
  taskId: string;
  title: string;
  severity?: 1 | 2 | 3 | 4; // cosmetic, minor, major, critical
  recommendation?: string; // suggested design or engineering fix
}

export interface Study {
  version: number; // current schema: STUDY_VERSION
  id: string;
  title: string;
  goal: string;
  questions?: string; // research questions, one per line
  backedUpAt?: number; // last time a backup file was downloaded
  completedAt?: number; // when the researcher marked the study done
  planReady?: boolean;
  askEase?: boolean; // ask the Single Ease Question after each task (default on)
  observer: string;
  tasks: Task[];
  sessions: Session[];
  observations: Observation[];
  groups: Group[];
  savedAt: number;
}

export const STUDY_VERSION = 2;

/* What the library index keeps for each study, so the list opens without loading every study. */
export interface StudyMeta {
  id: string;
  title: string;
  savedAt: number;
  sessions: number;
  notes: number;
  findings?: number;
  goal?: string;
  tasks?: number;
  step?: 1 | 2 | 3; // which step the study is on
  complete?: boolean; // every note is sorted into a finding
  completedAt?: number; // when the researcher marked the study done
}
