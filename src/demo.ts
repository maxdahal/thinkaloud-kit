import type { Group, Observation, Outcome, Session, Study, Tag, Task } from "./types";
import { STUDY_VERSION } from "./types";
import { fullLabel, uid } from "./store";

/* A filled-in sample study so the app opens mid-use. All of it is made up. */

export function blankStudy(): Study {
  return {
    version: STUDY_VERSION,
    id: uid(),
    title: "Untitled study",
    goal: "",
    questions: "",
    observer: "",
    tasks: [],
    sessions: [],
    observations: [],
    groups: [],
    savedAt: Date.now(),
  };
}

export function demoStudy(): Study {
  const tasks: Task[] = [
    { id: "t1", title: "Bus to library", prompt: "You have a class at the main library at 10. Find the next bus that gets you there in time.", success: "Names a bus that arrives before 10 without help." },
    { id: "t2", title: "Accessible filter", prompt: "You are meeting a friend who uses a wheelchair. Find the next bus to the main library with step-free boarding.", success: "Turns on the step-free filter and picks a route from the filtered list." },
    { id: "t3", title: "Departure alert", prompt: "Set a reminder so the app tells you 5 minutes before that bus leaves.", success: "Sets the alert and can say where to find it again." },
    { id: "t4", title: "Live disruptions", prompt: "There is a protest downtown today. Check whether your route is affected.", success: "Finds the disruption notice for their route within a minute." },
  ];
  const groups: Group[] = [
    { id: "g1", taskId: "t1", title: "Completed library route lookup smoothly", severity: 1 },
    { id: "g2", taskId: "t2", title: "Missed the accessibility filter behind the sliders icon", severity: 4, recommendation: "Surface a visible Step-free toggle directly in the route search bar." },
    { id: "g3", taskId: "t2", title: "Expected tapping the route card to open details", severity: 3, recommendation: "Make the entire route card tappable instead of only the small chevron." },
    { id: "g4", taskId: "t3", title: "Unsure whether the departure alert saved", severity: 3, recommendation: "Show a clear inline confirmation pill and active bell icon on the route." },
    { id: "g5", taskId: "t4", title: "Looked for a live delay banner at the top", severity: 2, recommendation: "Pin active service alerts in a dismissible top banner on affected routes." },
  ];
  const P = ["P1", "P2", "P3", "P4", "P5"];
  // [participant, task, mm:ss, tag, note, group]
  const rows: [string, string, string, Tag, string, string?][] = [
    ["P1", "t1", "01:30", "pass", "Found the library schedule right away from the home search", "g1"],
    ["P2", "t1", "02:05", "pass", "Found the main library schedule in under 15 seconds", "g1"],
    ["P3", "t1", "01:44", "pass", "Typed 'library' and picked the first suggestion", "g1"],
    ["P4", "t1", "01:58", "pass", "Used the map instead of search, still quick", "g1"],
    ["P5", "t1", "01:12", "pass", "Fastest of all, used the recent-places list", "g1"],
    ["P1", "t2", "02:14", "struggle", "Scrolled the whole results list looking for a wheelchair option", "g2"],
    ["P2", "t2", "04:12", "struggle", "Looked in the top search bar instead of the route filter icon", "g2"],
    ["P4", "t2", "03:50", "fail", "Gave up and said they would call the transit office", "g2"],
    ["P5", "t2", "01:48", "struggle", "Opened settings looking for accessibility", "g2"],
    ["P2", "t2", "03:48", "quote", "\"I wouldn't have guessed that sliders icon has accessibility options.\""],
    ["P2", "t2", "03:20", "friction", "Tapped the bus card twice expecting an expanded drawer", "g3"],
    ["P3", "t2", "02:55", "friction", "Tapped the card, nothing happened, tapped the arrow", "g3"],
    ["P5", "t2", "04:02", "friction", "Long-pressed the card hoping for details", "g3"],
    ["P1", "t3", "06:10", "fail", "Set the alert but the screen gave no confirmation, set it again", "g4"],
    ["P3", "t3", "05:42", "struggle", "Asked out loud: did that save?", "g4"],
    ["P4", "t3", "07:15", "struggle", "Went back to check the alert was still there", "g4"],
    ["P2", "t4", "06:48", "struggle", "Scanned the top of the screen for a disruption banner", "g5"],
    ["P4", "t4", "08:04", "struggle", "Expected a red bar at the top like other transit apps", "g5"],
    ["P3", "t1", "00:42", "quote", "\"Usually I just check the sign at the stop because the app feels cluttered.\""],
    ["P5", "t4", "07:34", "friction", "Mentioned glare from the dark map when standing outside at night"],
  ];
  const sec = (mmss: string) => Number(mmss.slice(0, 2)) * 60 + Number(mmss.slice(3));
  const observations: Observation[] = rows.map(([p, t, ts, tag, note, g]) => ({ id: uid(), participantId: p, taskId: t, t: sec(ts), tag, note, groupId: g }));
  const outcomes: Record<string, Outcome[]> = { P1: ["pass", "struggle", "fail", "pass"], P2: ["pass", "struggle", "pass", "struggle"], P3: ["pass", "pass", "struggle", "pass"], P4: ["pass", "fail", "struggle", "struggle"], P5: ["pass", "struggle", "pass", "pass"] };
  const easeScores: Record<string, (number | undefined)[]> = {
    P1: [6, 3, 2, 6],
    P2: [7, 3, 5, 4],
    P3: [6, 5, 4, 6],
    P4: [6, 1, 3, 3],
    P5: [7, 4, 6, 6],
  };
  const p2Transcript = [
    { id: uid(), t: 122, speaker: "Participant 2", text: "Okay, library schedule is right here at the top, that was super fast." },
    { id: uid(), t: 196, speaker: "Participant 2", text: "Wait, I tapped the bus card twice to see stops and nothing opened." },
    { id: uid(), t: 228, speaker: "Participant 2", text: "I wouldn't have guessed that sliders icon has accessibility options." },
    { id: uid(), t: 252, speaker: "Participant 2", text: "I was checking the search bar for a wheelchair filter instead." },
    { id: uid(), t: 408, speaker: "Participant 2", text: "If there's a protest downtown, I'd expect a red delay banner right at the top." },
  ];
  const sessions: Session[] = P.map((p, i) => ({
    id: p,
    label: fullLabel(p),
    dateISO: new Date(2026, 10, 16 + i, 10).toISOString(),
    durationSec: 540 + i * 37,
    outcomes: Object.fromEntries(tasks.map((t, j) => [t.id, outcomes[p][j]])),
    seq: Object.fromEntries(tasks.flatMap((t, j) => (easeScores[p][j] !== undefined ? [[t.id, easeScores[p][j]!]] : []))),
    done: true,
    transcript: p === "P2" ? p2Transcript : undefined,
  }));
  return { version: STUDY_VERSION, id: uid(), title: "Campus Transit Study (sample)", goal: "Learn whether riders can find accessible routes and trust departure alerts in the new transit app.", questions: "Can riders find step-free routes without help?\nDo riders trust that a departure alert has been saved?\nDo riders notice live service disruptions?", observer: "", tasks, sessions, observations, groups, savedAt: Date.now() };
}
