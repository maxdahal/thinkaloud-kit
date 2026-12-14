import type { ReactNode } from "react";

/* Coded UI wireframes for Learn UX guides.
   Pure HTML/CSS/SVG mockups that stay sharp at any zoom level and follow Light & Dark themes. */

interface WirePairProps {
  title: string;
  spot: string;
  bad: ReactNode;
  good: ReactNode;
}

function WirePair({ title, spot, bad, good }: WirePairProps) {
  return (
    <figure className="ln-wp">
      <figcaption className="ln-wp__title">{title}</figcaption>
      <div className="ln-wp__grid">
        <div className="ln-wf ln-wf--bad">
          <div className="ln-wf__head">
            <span className="uk-tag uk-tag--fail">✗ Deceptive</span>
          </div>
          <div className="ln-wf__stage" aria-hidden="true">{bad}</div>
        </div>
        <div className="ln-wf ln-wf--good">
          <div className="ln-wf__head">
            <span className="uk-tag uk-tag--pass">✓ Honest</span>
          </div>
          <div className="ln-wf__stage" aria-hidden="true">{good}</div>
        </div>
      </div>
      <p className="ln-wp__spot"><b>How to spot it:</b> {spot}</p>
    </figure>
  );
}

export function DarkPatternWireframes() {
  return (
    <div className="ln-wlist">
      <WirePair
        title="1. Visual interference (cookie & consent banners)"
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

export function LearnVisual({ id }: { id: string }) {
  if (id === "dark-patterns") return <DarkPatternWireframes />;
  return null;
}
