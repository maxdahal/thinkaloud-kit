# uxlabs

UX research tools as React components. They run in the browser and send nothing anywhere.

These are the same tools that run on [uxlabs](https://maxdahal.github.io/uxlabs/).

```sh
npm install uxlabs
```

```tsx
import { ContrastChecker } from "uxlabs";
import "uxlabs/styles.css";

export default function Page() {
  return <ContrastChecker />;
}
```

## Components

| Component | What it does |
|---|---|
| `ContrastChecker` | Checks two colors against WCAG AA and AAA, with a live text sample |
| `ColorBlindPreview` | Shows a palette as people with four kinds of color blindness see it |
| `ReadabilityChecker` | Flesch reading ease, grade level, long sentences and long words |
| `QuestionChecker` | Flags closed, leading, predicting, double, jargon-filled and long interview questions |
| `NpsCalculator` | Net Promoter Score from counts or raw scores, with a margin of error |
| `AbTestCalculator` | Whether the difference between two conversion rates is likely real (95%) |
| `TimeOnTaskCalculator` | Average task time (geometric mean) with a confidence interval, and the median |
| `RiceScorer` | Ranks ideas by reach, impact, confidence and effort; downloads CSV |
| `SusQuestionnaire` | The ten-statement System Usability Scale, scored 0 to 100 with a grade |

Each one takes a `className`. Most also take a starting value:

```tsx
<ContrastChecker defaultForeground="#0B57D0" defaultBackground="#FFFFFF" />
<QuestionChecker defaultQuestions={"How did you find us?\nWould you use this?"} />
<RiceScorer storageKey="my-app.rice" />  {/* keeps the list in localStorage */}
<SusQuestionnaire onSubmit={(answers, score) => save(answers, score)} onSkip={close} />
```

## Just the math

Every calculation is also exported as a plain function. They don't use React or the DOM, so they also run on a server.

```ts
import { contrastRatio, susScore, susGrade, abTest, nps, readability, checkQuestion } from "uxlabs";

contrastRatio("#777777", "#ffffff"); // 4.48
susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]); // 100
abTest(1000, 100, 1000, 160)?.significant; // true
```

## Styling

The styles are scoped to `.uxl`, so they won't touch the rest of your page. To match your brand, set the custom properties on `.uxl` or on any parent:

```css
.uxl {
  --uxl-font: "Your Font", sans-serif;
  --uxl-accent: #0b57d0;
  --uxl-radius: 6px;
}
```

The full list is at the top of `uxlabs/styles.css`.

**Dark mode** turns on when `data-theme="dark"` or the class `dark` is on the component or any parent. It never follows the system setting by itself, so it can't put light text on a page that stays light.

Fonts aren't bundled. Without Google Sans Flex installed, the components use the system font.

## Requirements

React 18 or newer. The package ships as ES modules with TypeScript types.

## License

MIT
