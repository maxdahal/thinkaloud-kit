import { PROMPTS, SCORES, TIPS } from "../content";

/* A short moderating guide: what to say, when to stay quiet, and what the scores mean. */
export function Guide() {
  return (
    <>
      <div className="guide guide--flush">
        {TIPS.map((t, i) => (
          <section className="gcard" key={t.title}>
            <span className="gcard__n">{String(i + 1).padStart(2, "0")}</span>
            <h2>{t.title}</h2>
            <p>{t.body}</p>
          </section>
        ))}
      </div>
      <h2 className="home-sub">What to say</h2>
      <div className="prompts prompts--flat">
        <div className="prompts__cols">
          {PROMPTS.map((p) => (
            <div key={p.when}>
              <p className="prompts__when">{p.when}</p>
              {p.lines.map((l) => <p className="bubble" key={l}>{l}</p>)}
            </div>
          ))}
        </div>
      </div>
      <h2 className="home-sub">The two scores</h2>
      <div className="guide guide--2">
        {SCORES.map((s) => <section className="gcard" key={s.name}><h2>{s.name}</h2><p>{s.body}</p></section>)}
      </div>
    </>
  );
}
