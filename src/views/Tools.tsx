import { useState } from "react";
import {
  AbTestCalculator, ColorBlindPreview, ContrastChecker, NpsCalculator, QuestionChecker, ReadabilityChecker, RiceScorer,
  TimeOnTaskCalculator,
} from "uxlabs";

/* The tools in Browse come from the uxlabs package (packages/uxlabs). Only the method picker lives here,
   because it links into this site's catalog. The RICE list stays in this browser so it survives a reload. */

/* ---------- method picker ---------- */

const NEEDS: { id: string; label: string; picks: [string, string][] }[] = [
  { id: "needs", label: "Understand people and their needs", picks: [["interview-guide", "Talk to 5 to 8 people about the last time they did the thing."], ["diary-kit", "When behavior happens over days or weeks."], ["empathy-map", "To make sense of what you heard."]] },
  { id: "usable", label: "See if people can use a design", picks: [["m-think", "Watch 5 people try real tasks. Finds most big problems."], ["test-script", "The words to say in each session."], ["post-task", "Add a number to how hard each task felt."]] },
  { id: "notes", label: "Make sense of notes I already have", picks: [["m-affinity", "Group notes into themes, then name each theme."], ["m-journey", "When the notes follow steps in a process."], ["m-personas", "When the notes describe different kinds of people."]] },
  { id: "quick", label: "Check a design quickly, without users", picks: [["m-heuristic", "Review it against ten usability rules."], ["a11y-checklist", "Catch the most common accessibility problems."], ["contrast", "Check text colors."]] },
  { id: "measure", label: "Measure and compare with numbers", picks: [["m-calc", "SUS scores, success rates and how many people you need."], ["ab-test", "Compare two live versions."], ["nps", "Track loyalty over time."]] },
  { id: "compete", label: "See what other products do", picks: [["m-comp", "Compare features side by side."], ["m-heuristic", "Review a competitor the same way you'd review your own."]] },
  { id: "decide", label: "Decide what to build next", picks: [["rice", "Score ideas so the team can agree."], ["critique", "Get useful feedback on a design."], ["findings", "Share what you learned so others can act."]] },
];

function MethodPicker({ onOpen, names }: { onOpen: (id: string) => void; names: (id: string) => string }) {
  const [need, setNeed] = useState<string | null>(null);
  const pick = NEEDS.find((n) => n.id === need);
  return (
    <div className="bx-tool">
      <fieldset className="bx-set bx-set--plain">
        <legend>What do you need to do?</legend>
        <div className="bx-choices">
          {NEEDS.map((n) => (
            <label key={n.id} className={"bx-choice" + (need === n.id ? " is-on" : "")}>
              <input type="radio" name="need" checked={need === n.id} onChange={() => setNeed(n.id)} />
              {n.label}
            </label>
          ))}
        </div>
      </fieldset>
      {pick && (
        <div className="bx-picks" role="status">
          <h3>Start with</h3>
          <ol>
            {pick.picks.map(([id, why]) => (
              <li key={id}>
                <button type="button" className="bx-pick" onClick={() => onOpen(id)}>
                  <b>{names(id)}</b><span>{why}</span><span className="bx-pick__go" aria-hidden="true">→</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export function ToolView({ id, onOpen, names }: { id: string; onOpen: (id: string) => void; names: (id: string) => string }) {
  switch (id) {
    case "contrast": return <ContrastChecker />;
    case "color-blind": return <ColorBlindPreview />;
    case "readability": return <ReadabilityChecker />;
    case "question-check": return <QuestionChecker />;
    case "nps": return <NpsCalculator />;
    case "ab-test": return <AbTestCalculator />;
    case "time-on-task": return <TimeOnTaskCalculator />;
    case "rice": return <RiceScorer storageKey="uxlabs.rice.v1" />;
    case "method-picker": return <MethodPicker onOpen={onOpen} names={names} />;
    default: return null;
  }
}
