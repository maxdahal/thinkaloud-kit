import type { ReactNode } from "react";

/* Coded UI wireframes for Learn UX guides.
   Pure HTML/CSS/SVG mockups that stay sharp at any zoom level and follow Light & Dark themes. */

interface WirePairProps {
  title: string;
  spot: string;
  badLabel?: string;
  goodLabel?: string;
  spotLabel?: string;
  bad: ReactNode;
  good: ReactNode;
}

function WirePair({
  title,
  spot,
  badLabel = "✗ Avoid",
  goodLabel = "✓ Better",
  spotLabel = "Why it works:",
  bad,
  good,
}: WirePairProps) {
  return (
    <figure className="ln-wp">
      <figcaption className="ln-wp__title">{title}</figcaption>
      <div className="ln-wp__grid">
        <div className="ln-wf ln-wf--bad">
          <div className="ln-wf__head">
            <span className="uk-tag uk-tag--fail">{badLabel}</span>
          </div>
          <div className="ln-wf__stage" aria-hidden="true">{bad}</div>
        </div>
        <div className="ln-wf ln-wf--good">
          <div className="ln-wf__head">
            <span className="uk-tag uk-tag--pass">{goodLabel}</span>
          </div>
          <div className="ln-wf__stage" aria-hidden="true">{good}</div>
        </div>
      </div>
      <p className="ln-wp__spot"><b>{spotLabel}</b> {spot}</p>
    </figure>
  );
}

export function DarkPatternWireframes() {
  return (
    <div className="ln-wlist">
      <WirePair
        title="1. Visual interference (cookie & consent banners)"
        badLabel="✗ Deceptive"
        goodLabel="✓ Honest"
        spotLabel="How to spot it:"
        spot="Compare button size, contrast, and click count between Yes and No. If rejecting looks faded or takes extra menus, the layout is steering your choice."
        bad={
          <div className="wf-card">
            <span className="wf-h">We value your privacy</span>
            <span className="wf-p">We and 412 partners use cookies for personalized ads.</span>
            <div className="wf-col">
              <span className="wf-btn wf-btn--loud">Accept all cookies</span>
              <span className="wf-faint">Manage preferences (3 steps)</span>
            </div>
          </div>
        }
        good={
          <div className="wf-card">
            <span className="wf-h">Cookie preferences</span>
            <span className="wf-p">Choose whether to allow optional analytics cookies.</span>
            <div className="wf-row">
              <span className="wf-btn wf-btn--eq">Reject optional</span>
              <span className="wf-btn wf-btn--eq">Accept all</span>
            </div>
          </div>
        }
      />

      <WirePair
        title="2. Hidden costs (drip pricing at checkout)"
        badLabel="✗ Deceptive"
        goodLabel="✓ Honest"
        spotLabel="How to spot it:"
        spot="Compare the advertised price on screen 1 with the final total right before payment. Mandatory fees revealed only at the last step are drip pricing."
        bad={
          <div className="wf-card">
            <div className="wf-line"><span>Concert ticket</span><b>$29.00</b></div>
            <div className="wf-line wf-line--sneak"><span>Service &amp; venue fee</span><span>+$14.95</span></div>
            <div className="wf-line wf-line--sneak"><span>Order processing</span><span>+$6.00</span></div>
            <div className="wf-line wf-line--tot"><span>Total at Step 4</span><b>$49.95</b></div>
          </div>
        }
        good={
          <div className="wf-card">
            <div className="wf-line"><span>Concert ticket</span><b>$29.00</b></div>
            <div className="wf-line"><span>Mandatory fees (shown upfront)</span><span>$4.00</span></div>
            <div className="wf-line wf-line--tot"><span>Total price</span><b>$33.00</b></div>
            <span className="wf-note">No extra fees added at checkout.</span>
          </div>
        }
      />

      <WirePair
        title="3. Hard to cancel (obstruction / roach motel)"
        badLabel="✗ Deceptive"
        goodLabel="✓ Honest"
        spotLabel="How to spot it:"
        spot="Check how cancellation works before starting a free trial. If signing up takes one click online but leaving requires a phone call or chat agent, it is obstruction."
        bad={
          <div className="wf-card">
            <span className="wf-h">Manage subscription</span>
            <div className="wf-steps">
              <span>Sign up: <b>1 click online</b></span>
              <span className="wf-steps--bad">Cancel: <b>Call 1-800-555-0199</b> (Mon–Fri, 9–4)</span>
            </div>
            <span className="wf-btn wf-btn--loud">Keep my subscription</span>
          </div>
        }
        good={
          <div className="wf-card">
            <span className="wf-h">Manage subscription</span>
            <span className="wf-p">Renews May 14 for $12/mo. Cancel anytime online.</span>
            <div className="wf-row">
              <span className="wf-btn wf-btn--eq">Pause plan</span>
              <span className="wf-btn wf-btn--danger">Cancel plan</span>
            </div>
          </div>
        }
      />

      <WirePair
        title="4. Confirmshaming (guilt-tripping decline labels)"
        badLabel="✗ Deceptive"
        goodLabel="✓ Honest"
        spotLabel="How to spot it:"
        spot="Read the decline button aloud. If it sounds sarcastic or makes you admit something embarrassing just to close a popup, it is confirmshaming."
        bad={
          <div className="wf-card wf-card--center">
            <span className="wf-h">Get 10% off today</span>
            <span className="wf-btn wf-btn--loud">Yes, unlock my savings!</span>
            <span className="wf-shame">No thanks, I hate saving money and prefer paying full price.</span>
          </div>
        }
        good={
          <div className="wf-card wf-card--center">
            <span className="wf-h">Get 10% off your first order</span>
            <div className="wf-row wf-row--center">
              <span className="wf-btn wf-btn--eq">No thanks</span>
              <span className="wf-btn wf-btn--primary">Get 10% off</span>
            </div>
          </div>
        }
      />

      <WirePair
        title="5. Preselection & sneaking (pre-checked add-ons)"
        badLabel="✗ Deceptive"
        goodLabel="✓ Honest"
        spotLabel="How to spot it:"
        spot="Inspect every checkbox and cart row before submitting. Any paid protection plan, tip, or marketing opt-in already checked by default is preselection."
        bad={
          <div className="wf-card">
            <span className="wf-h">Before you continue</span>
            <div className="wf-chk wf-chk--on"><i>✓</i><span>Add $12/mo shipping protection</span></div>
            <div className="wf-chk wf-chk--on"><i>✓</i><span>Share my email with partner brands</span></div>
            <span className="wf-btn wf-btn--loud">Place order</span>
          </div>
        }
        good={
          <div className="wf-card">
            <span className="wf-h">Optional preferences</span>
            <div className="wf-chk"><i></i><span>Add $12/mo shipping protection (optional)</span></div>
            <div className="wf-chk"><i></i><span>Email me product updates</span></div>
            <span className="wf-btn wf-btn--primary">Place order</span>
          </div>
        }
      />

      <WirePair
        title="6. Fake urgency & scarcity (fabricated timers)"
        badLabel="✗ Deceptive"
        goodLabel="✓ Honest"
        spotLabel="How to spot it:"
        spot="Refresh the page in a private window. If the countdown clock resets back to 04:59 or 'Only 1 left' stays all week, the urgency is manufactured."
        bad={
          <div className="wf-card">
            <span className="wf-urg">HURRY! Deal expires in 04:59</span>
            <span className="wf-h">Wireless headphones · $79</span>
            <span className="wf-scarc">Only 1 left! 47 people viewing right now</span>
            <span className="wf-btn wf-btn--loud">Buy now before it's gone</span>
          </div>
        }
        good={
          <div className="wf-card">
            <span className="wf-h">Wireless headphones · $79</span>
            <span className="wf-p">In stock · Ships in 2 business days</span>
            <span className="wf-note">Sale price ends Friday at 11:59 PM.</span>
            <span className="wf-btn wf-btn--primary">Add to cart</span>
          </div>
        }
      />
    </div>
  );
}

function HeuristicsWireframes() {
  return (
    <div className="ln-wlist">
      <WirePair
        title="Error diagnosis & system status (Heuristics #1 and #9)"
        spot="Users should immediately know what failed and how to fix it without decoding server error codes."
        bad={
          <div className="wf-card">
            <span className="wf-h">Create account</span>
            <div className="wf-field"><span>Email</span><span className="wf-inp wf-inp--err">maya.chen@</span></div>
            <span className="wf-err">Error 422: VALIDATION_FAILED</span>
            <span className="wf-btn wf-btn--eq">Submit</span>
          </div>
        }
        good={
          <div className="wf-card">
            <span className="wf-h">Create account</span>
            <div className="wf-field"><span>Email</span><span className="wf-inp wf-inp--err">maya.chen@</span></div>
            <span className="wf-err">Enter a full email address, such as maya@example.com.</span>
            <span className="wf-btn wf-btn--primary">Create account</span>
          </div>
        }
      />

      <WirePair
        title="Error prevention & user control (Heuristics #3 and #5)"
        spot="Separate destructive actions from primary buttons and offer an immediate Undo exit when items are removed."
        bad={
          <div className="wf-card">
            <span className="wf-h">Campus Transit Study</span>
            <span className="wf-p">20 notes · 5 sessions recorded</span>
            <div className="wf-row">
              <span className="wf-btn wf-btn--danger">Delete study</span>
              <span className="wf-btn wf-btn--primary">Save</span>
            </div>
            <span className="wf-cap">Deletes immediately with no undo</span>
          </div>
        }
        good={
          <div className="wf-card">
            <span className="wf-h">Campus Transit Study</span>
            <span className="wf-p">20 notes · 5 sessions recorded</span>
            <div className="wf-toast"><span>Study archived</span><b>Undo</b></div>
            <span className="wf-note">Recoverable in one click if clicked by mistake.</span>
          </div>
        }
      />
    </div>
  );
}

function AffordancesWireframes() {
  return (
    <div className="ln-wlist">
      <WirePair
        title="Clear signifiers & immediate feedback"
        spot="Users should tell clickable controls from static text at a glance, and see instant confirmation after acting."
        bad={
          <div className="wf-card">
            <span className="wf-h">Study settings</span>
            <span className="wf-p">Auto-save local drafts</span>
            <div className="wf-flatrow">
              <span>Export</span>
              <span>Save</span>
              <span>Reset</span>
            </div>
            <span className="wf-cap">No visual difference between text and buttons</span>
          </div>
        }
        good={
          <div className="wf-card">
            <div className="wf-line"><span className="wf-h">Study settings</span><span className="wf-note">✓ Saved</span></div>
            <span className="wf-p">Auto-save local drafts</span>
            <div className="wf-row">
              <span className="wf-btn wf-btn--eq">Export JSON</span>
              <span className="wf-btn wf-btn--primary">Save changes</span>
            </div>
          </div>
        }
      />

      <WirePair
        title="Natural spatial mapping"
        spot="Place each control directly inside the item it acts on instead of making users guess which row a distant button affects."
        bad={
          <div className="wf-card">
            <div className="wf-item"><span>Task 1: Find bus schedule</span></div>
            <div className="wf-item"><span>Task 2: Filter step-free route</span></div>
            <div className="wf-row">
              <span className="wf-btn wf-btn--eq">Move up</span>
              <span className="wf-btn wf-btn--danger">Delete</span>
            </div>
          </div>
        }
        good={
          <div className="wf-card">
            <div className="wf-item"><span>Task 1: Find bus schedule</span><span className="wf-mini">↑ ↓ ×</span></div>
            <div className="wf-item"><span>Task 2: Filter step-free route</span><span className="wf-mini">↑ ↓ ×</span></div>
            <span className="wf-note">Controls sit beside the exact row they modify.</span>
          </div>
        }
      />
    </div>
  );
}

function CognitiveLoadWireframes() {
  return (
    <div className="ln-wlist">
      <WirePair
        title="Persistent labels & chunked formatting"
        spot="Keep labels visible above inputs so users never forget what a field expects once they start typing, and group long numbers into readable chunks."
        bad={
          <div className="wf-card">
            <span className="wf-h">Payment details</span>
            <span className="wf-inp">4242424242424242</span>
            <div className="wf-row">
              <span className="wf-inp">0828</span>
              <span className="wf-inp">419</span>
            </div>
            <span className="wf-cap">Placeholder labels disappeared; 16 digits blur together</span>
          </div>
        }
        good={
          <div className="wf-card">
            <span className="wf-h">Payment details</span>
            <div className="wf-field"><span>Card number</span><span className="wf-inp wf-mono">4242 4242 4242 4242</span></div>
            <div className="wf-row">
              <div className="wf-field"><span>Expiry</span><span className="wf-inp wf-mono">08 / 28</span></div>
              <div className="wf-field"><span>CVC</span><span className="wf-inp wf-mono">419</span></div>
            </div>
          </div>
        }
      />
    </div>
  );
}

function FittsHicksWireframes() {
  return (
    <div className="ln-wlist">
      <WirePair
        title="Fitts's Law: target size & touch spacing"
        spot="Tiny cramped icons cause mis-taps on phones and slow down desktop pointers. Generous 44px hit areas with clear spacing cut errors."
        bad={
          <div className="wf-card">
            <span className="wf-h">Session toolbar</span>
            <div className="wf-tinyrow">
              <span>▶</span><span>⏸</span><span>+</span><span>✎</span><span>↗</span><span>×</span>
            </div>
            <span className="wf-cap">18×18px targets packed 2px apart</span>
          </div>
        }
        good={
          <div className="wf-card">
            <span className="wf-h">Session toolbar</span>
            <div className="wf-row">
              <span className="wf-btn wf-btn--primary">Start session</span>
              <span className="wf-btn wf-btn--eq">+ Add note</span>
              <span className="wf-btn wf-btn--eq">Export</span>
            </div>
            <span className="wf-note">44px touch targets with clear text labels.</span>
          </div>
        }
      />

      <WirePair
        title="Hick's Law: grouped choices vs. a flat wall of actions"
        spot="Too many equal-weight choices stall decision-making. Highlight the main path and group secondary options cleanly."
        bad={
          <div className="wf-card">
            <span className="wf-h">Export study</span>
            <div className="wf-chips">
              <span>HTML</span><span>PDF</span><span>PPTX</span><span>CSV</span><span>TSV</span><span>JSON</span><span>MD</span><span>DOCX</span><span>Print</span>
            </div>
          </div>
        }
        good={
          <div className="wf-card">
            <span className="wf-h">Export study</span>
            <div className="wf-col">
              <span className="wf-btn wf-btn--primary">Download HTML report (recommended)</span>
              <div className="wf-row">
                <span className="wf-btn wf-btn--eq">Rainbow CSV</span>
                <span className="wf-btn wf-btn--eq">More formats ▾</span>
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}

function ProgressiveDisclosureWireframes() {
  return (
    <div className="ln-wlist">
      <WirePair
        title="Essential controls first, advanced settings layered"
        spot="Show what 80% of people need right away and tuck specialized switches behind a clearly labeled disclosure row."
        bad={
          <div className="wf-card">
            <span className="wf-h">Start usability session</span>
            <div className="wf-chips">
              <span>Participant ID</span><span>Bitrate 128k</span><span>Codec VP9</span><span>SEQ scale</span><span>Auto-gain</span><span>Frame rate</span><span>Export path</span>
            </div>
            <span className="wf-btn wf-btn--primary">Start</span>
          </div>
        }
        good={
          <div className="wf-card">
            <span className="wf-h">Start usability session</span>
            <div className="wf-field"><span>Participant label</span><span className="wf-inp">Participant 6</span></div>
            <div className="wf-disc"><span>▸ Recording &amp; ease options</span><span>Optional</span></div>
            <span className="wf-btn wf-btn--primary">Start session</span>
          </div>
        }
      />
    </div>
  );
}

function PlainLanguageWireframes() {
  return (
    <div className="ln-wlist">
      <WirePair
        title="Specific action buttons vs. ambiguous Cancel / OK dialogs"
        spot="Never make users re-read a sentence twice to figure out what 'Cancel' vs. 'OK' does. Name the exact outcome on each button."
        bad={
          <div className="wf-card">
            <span className="wf-h">Confirm termination</span>
            <span className="wf-p">Do you wish to abort the cancellation of your active session recording?</span>
            <div className="wf-row">
              <span className="wf-btn wf-btn--eq">Cancel</span>
              <span className="wf-btn wf-btn--primary">OK</span>
            </div>
          </div>
        }
        good={
          <div className="wf-card">
            <span className="wf-h">End this session?</span>
            <span className="wf-p">Your notes and recording stay saved in this browser.</span>
            <div className="wf-row">
              <span className="wf-btn wf-btn--eq">Keep running</span>
              <span className="wf-btn wf-btn--primary">End session</span>
            </div>
          </div>
        }
      />
    </div>
  );
}

export function LearnVisual({ id }: { id: string }) {
  switch (id) {
    case "dark-patterns": return <DarkPatternWireframes />;
    case "usability-heuristics": return <HeuristicsWireframes />;
    case "affordances-signifiers": return <AffordancesWireframes />;
    case "cognitive-load": return <CognitiveLoadWireframes />;
    case "fitts-and-hicks-law": return <FittsHicksWireframes />;
    case "progressive-disclosure": return <ProgressiveDisclosureWireframes />;
    case "plain-language": return <PlainLanguageWireframes />;
    default: return null;
  }
}
