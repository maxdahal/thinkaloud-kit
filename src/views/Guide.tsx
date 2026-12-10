import { PROMPTS, SCORES, TIPS } from "../content";

/* Editorial single-column moderating guide (max-width: 720px). */
export function Guide() {
  return (
    <div className="guide-page">
      <section className="guide-sec" aria-label="Core habits">
        <div className="guide">
          {TIPS.map((t, i) => (
            <article className="gcard" key={t.title}>
              <span className="gcard__n">{String(i + 1).padStart(2, "0")}</span>
              <h2>{t.title}</h2>
              <p>{t.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="guide-sec" aria-labelledby="guide-say-h">
        <h2 id="guide-say-h" className="guide-sec__h">What to say</h2>
        <div className="prompts prompts--flat">
          <div className="prompts__cols">
            {PROMPTS.map((p) => (
              <div className="prompts__group" key={p.when}>
                <p className="prompts__when">{p.when}</p>
                <div className="prompts__list">
                  {p.lines.map((l) => <p className="bubble" key={l}>{l}</p>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="guide-sec" aria-labelledby="guide-scores-h">
        <h2 id="guide-scores-h" className="guide-sec__h">The two scores</h2>
        <div className="guide">
          {SCORES.map((s) => (
            <article className="gcard" key={s.name}>
              <h3>{s.name}</h3>
              <p>{s.body}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
