import type { Icon } from "./catalog";
import type { Method } from "./works";

/* Free UX learning library. Every guide is an original plain-language summary
   grounded in official standards, peer-reviewed research, and primary UX organizations,
   with explicit credit and links to every source. */

export type LearnCatId = "foundations" | "psychology" | "research" | "architecture" | "ethics";

export interface LearnCat {
  id: LearnCatId;
  name: string;
  line: string;
  icon: Icon;
  m: Method;
}

export interface LearnSource {
  org: string;
  title: string;
  year?: string;
  url: string;
}

export interface LearnSection {
  heading: string;
  paragraphs?: string[];
  points?: { term: string; detail: string }[];
  bullets?: string[];
  visual?: string;
}

export interface LearnTopic {
  id: string;
  cat: LearnCatId;
  icon: Icon;
  title: string;
  line: string;
  readMin: number;
  creditSummary: string;
  summary: string;
  sections: LearnSection[];
  practice?: { label: string; note: string; browseId?: string; method?: Method };
  sources: LearnSource[];
}

export const LEARN_CATS: LearnCat[] = [
  {
    id: "foundations",
    name: "Foundations",
    line: "What UX design is, how usability is evaluated, and how people build mental models of software.",
    icon: "book",
    m: "think",
  },
  {
    id: "psychology",
    name: "Psychology & Laws",
    line: "How human memory, attention, and movement speed shape interface decisions.",
    icon: "compass",
    m: "affinity",
  },
  {
    id: "research",
    name: "Research & Testing",
    line: "How to run interviews, think-aloud sessions, and usability measurements with real users.",
    icon: "mic",
    m: "journey",
  },
  {
    id: "architecture",
    name: "Structure & Flows",
    line: "How to organize navigation, labels, and end-to-end user journeys.",
    icon: "grid",
    m: "comp",
  },
  {
    id: "ethics",
    name: "Ethics & Accessibility",
    line: "Deceptive patterns to avoid, WCAG accessibility rules, and plain-language writing.",
    icon: "shield",
    m: "calc",
  },
];

export const OFFICIAL_CREDITS: LearnSource[] = [
  { org: "ISO", title: "ISO 9241-210:2019 Ergonomics of human-system interaction (Human-centred design)", year: "2019", url: "https://www.iso.org/standard/77520.html" },
  { org: "W3C WAI", title: "Web Content Accessibility Guidelines (WCAG) 2.2", year: "2023", url: "https://www.w3.org/TR/WCAG22/" },
  { org: "Nielsen Norman Group", title: "Evidence-based UX research articles and usability heuristics", url: "https://www.nngroup.com/articles/" },
  { org: "Deceptive Design", title: "Taxonomy of deceptive patterns by Dr. Harry Brignull", url: "https://www.deceptive.design/types" },
  { org: "U.S. Federal Trade Commission", title: "Bringing Dark Patterns to Light (FTC Staff Report)", year: "2022", url: "https://www.ftc.gov/reports/bringing-dark-patterns-light" },
  { org: "Digital.gov & USWDS", title: "U.S. federal usability and human-centered design guidance", url: "https://digital.gov/topics/usability/" },
  { org: "PlainLanguage.gov", title: "Federal Plain Language Guidelines", url: "https://www.plainlanguage.gov/guidelines/" },
  { org: "MeasuringU", title: "Quantitative usability metrics (SUS, SEQ, and sample size)", url: "https://measuringu.com/" },
  { org: "Laws of UX", title: "Best practices from cognitive psychology and HCI research", url: "https://lawsofux.com/" },
];

export const LEARN_TOPICS: LearnTopic[] = [
  {
    id: "what-is-ux",
    cat: "foundations",
    icon: "book",
    title: "What is UX design?",
    line: "The scope of user experience, how it differs from UI and usability, and the ISO human-centered process.",
    readMin: 4,
    creditSummary: "ISO 9241-210, Nielsen Norman Group",
    summary: "User experience (UX) covers every interaction a person has with a product, service, and organization. It includes what happens before, during, and after someone uses a screen.",
    sections: [
      {
        heading: "Official definitions",
        paragraphs: [
          "ISO 9241-210:2019 defines user experience as a person's perceptions and responses resulting from the use or anticipated use of a system, product, or service. Those responses include emotions, beliefs, preferences, physical comfort, and task performance.",
          "Don Norman and Jakob Nielsen of Nielsen Norman Group describe UX as every aspect of an end user's interaction with a company, its services, and its products. A product can have a clean visual layout and still deliver a poor UX if the checkout fails, the terms are confusing, or customer support cannot resolve an issue.",
        ],
      },
      {
        heading: "How UX, UI, and usability differ",
        points: [
          { term: "User Interface (UI)", detail: "The visual and interactive controls a person touches or reads, such as buttons, typography, spacing, and form fields." },
          { term: "Usability", detail: "Defined in ISO 9241-11 as how effectively, efficiently, and satisfactorily specific users achieve specific goals in a given context." },
          { term: "User Experience (UX)", detail: "The full end-to-end experience, combining usability, utility (whether the product solves a real need), accessibility, performance, and trust." },
        ],
      },
      {
        heading: "The four iterative activities in ISO 9241-210",
        paragraphs: [
          "Human-centered design is a repeated loop rather than a single linear handoff. ISO 9241-210 outlines four core activities that repeat until the design meets user needs:",
        ],
        bullets: [
          "Understand and specify the context of use (who the users are, their goals, and their environment).",
          "Specify the user requirements that the product must satisfy.",
          "Produce design solutions, from rough sketches to interactive prototypes.",
          "Evaluate designs against requirements with real users, then iterate.",
        ],
      },
    ],
    practice: { label: "Method picker", note: "Not sure which UX method fits your current stage? Use the interactive Method picker in Browse.", browseId: "method-picker" },
    sources: [
      { org: "ISO", title: "ISO 9241-210:2019 Ergonomics of human-system interaction, Part 210: Human-centred design for interactive systems", year: "2019", url: "https://www.iso.org/standard/77520.html" },
      { org: "ISO", title: "ISO 9241-11:2018 Usability: Definitions and concepts", year: "2018", url: "https://www.iso.org/standard/63500.html" },
      { org: "Nielsen Norman Group", title: "The Definition of User Experience (UX)", url: "https://www.nngroup.com/articles/definition-user-experience/" },
    ],
  },
  {
    id: "usability-heuristics",
    cat: "foundations",
    icon: "flag",
    title: "10 Usability Heuristics",
    line: "Jakob Nielsen's 10 rules of thumb for evaluating user interfaces before or between usability tests.",
    readMin: 6,
    creditSummary: "Nielsen Norman Group (Jakob Nielsen, 1994)",
    summary: "Published by Jakob Nielsen in 1994, these 10 heuristics are general principles for interaction design. Teams use them during heuristic evaluations to catch common usability defects early.",
    sections: [
      {
        heading: "The 10 heuristics",
        points: [
          { term: "1. Visibility of system status", detail: "Keep users informed about what is happening through prompt, clear feedback. Show loading progress, saved states, and active selections." },
          { term: "2. Match between the system and the real world", detail: "Use words, concepts, and ordering that make sense to the user instead of internal engineering jargon." },
          { term: "3. User control and freedom", detail: "Provide clear exits such as Undo, Redo, Cancel, and Back so users can recover from mistakes without starting over." },
          { term: "4. Consistency and standards", detail: "Follow established platform conventions and keep labels, icons, and layouts consistent across your own product." },
          { term: "5. Error prevention", detail: "Prevent problems before they happen. Use sensible defaults, clear constraints, inline formatting hints, and confirmation for destructive actions." },
          { term: "6. Recognition rather than recall", detail: "Keep options, recent items, and instructions visible when needed so users do not have to memorize details across screens." },
          { term: "7. Flexibility and efficiency of use", detail: "Support shortcuts, keyboard navigation, and saved presets for frequent users without cluttering the screen for beginners." },
          { term: "8. Aesthetic and minimalist design", detail: "Keep only the information that supports the user's immediate goal. Every extra box or label competes with what matters." },
          { term: "9. Help users recognize, diagnose, and recover from errors", detail: "Write error messages in plain language, explain what went wrong, and state the exact fix instead of showing raw error codes." },
          { term: "10. Help and documentation", detail: "Make help easy to search, focused on concrete user tasks, and concise enough to scan quickly." },
        ],
      },
      {
        heading: "Visual examples: heuristics in action",
        paragraphs: [
          "Compare weak error handling and risky button placement against clear status feedback, plain-language diagnosis, and safe recovery.",
        ],
        visual: "usability-heuristics",
      },
      {
        heading: "How to run a heuristic review",
        paragraphs: [
          "Walk through a real user flow screen by screen, check each step against the 10 rules, and log every issue with its location and severity (from cosmetic to critical). Nielsen's research notes that having 3 to 5 independent evaluators review the same interface catches far more problems than a single reviewer working alone.",
        ],
      },
    ],
    practice: { label: "Heuristic review", note: "Walk through all 10 heuristics and log severity-rated issues in the uxlabs Workspace.", method: "heuristic" },
    sources: [
      { org: "Nielsen Norman Group", title: "10 Usability Heuristics for User Interface Design (Jakob Nielsen)", year: "1994 / updated 2024", url: "https://www.nngroup.com/articles/ten-usability-heuristics/" },
      { org: "Nielsen Norman Group", title: "How to Conduct a Heuristic Evaluation", url: "https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/" },
    ],
  },
  {
    id: "mental-models",
    cat: "foundations",
    icon: "users",
    title: "Mental models & Jakob's Law",
    line: "Why users expect your interface to behave like the products they already use every day.",
    readMin: 4,
    creditSummary: "Don Norman, Nielsen Norman Group, Laws of UX",
    summary: "A mental model is what a user believes about how a system works. Because people spend most of their time on other websites and apps, their expectations are shaped long before they open yours.",
    sections: [
      {
        heading: "What a mental model is",
        paragraphs: [
          "In cognitive psychology and Don Norman's design work, a mental model is the internal explanation a person builds to predict what will happen when they click a button, drag an item, or close a tab. Mental models are based on belief and past experience rather than technical accuracy.",
          "Usability breaks down when the product's conceptual model (how the team built it) clashes with the user's mental model. For example, if a user expects a shopping cart to save items across sessions and the site clears it on refresh, trust drops immediately.",
        ],
      },
      {
        heading: "Jakob's Law of Internet User Experience",
        paragraphs: [
          "Jakob Nielsen summarized this pattern in 2000: users spend most of their time on other sites, so they prefer your site to work the same way as the sites they already know. Standard patterns like search bars at the top, clickable logos that return home, and underlined links work because users already carry a mental model for them.",
        ],
        bullets: [
          "Follow familiar conventions for navigation, forms, and checkout flows unless a new pattern solves a proven problem.",
          "When you change an existing product significantly, let users adjust gradually or explain what moved.",
          "Test your labels and workflows with real users to see where your team's mental model differs from theirs.",
        ],
      },
    ],
    practice: { label: "Think-aloud test", note: "Listening to users narrate their expectations during a think-aloud session is the fastest way to uncover mental model mismatches.", method: "think" },
    sources: [
      { org: "Nielsen Norman Group", title: "Mental Models and User Experience Design (Jakob Nielsen)", url: "https://www.nngroup.com/articles/mental-models/" },
      { org: "Laws of UX", title: "Jakob's Law", url: "https://lawsofux.com/jakobs-law/" },
    ],
  },
  {
    id: "affordances-signifiers",
    cat: "foundations",
    icon: "eye",
    title: "Affordances, signifiers & feedback",
    line: "Don Norman's interaction concepts that make controls self-evident without instructions.",
    readMin: 4,
    creditSummary: "Don Norman (The Design of Everyday Things), NN/g",
    summary: "Good interfaces communicate what actions are possible without forcing users to guess or read a manual. Don Norman separates what an object can do (affordance) from the cues that show you how to use it (signifiers).",
    sections: [
      {
        heading: "Core interaction concepts",
        points: [
          { term: "Affordance", detail: "The relationship between an object's properties and a person's capabilities that determines how it can be used. A button affords clicking; a text field affords typing." },
          { term: "Signifier", detail: "A visible, audible, or tactile cue that communicates where and how to act. Underlined blue text, a raised button edge, a caret, and a hover state are signifiers." },
          { term: "Mapping", detail: "The spatial or logical relationship between controls and their effects. Placing a delete icon directly inside the row it deletes creates natural mapping." },
          { term: "Feedback", detail: "Immediate confirmation that the system registered an action. A checked box, a saved badge, or a brief status toast prevents repeated clicks and anxiety." },
          { term: "Constraints", detail: "Limits that prevent invalid input, such as disabling a submit button until required fields are filled or restricting a date picker to valid dates." },
        ],
      },
      {
        heading: "Common failure: flat UI without signifiers",
        paragraphs: [
          "When buttons look identical to plain headings or cards have no visible cue that they are tappable, users miss features or tap static labels by mistake. Strong signifiers pair clear visual contrast with concise labels and reliable hover or focus states.",
        ],
        visual: "affordances-signifiers",
      },
    ],
    practice: { label: "Contrast checker", note: "Check that interactive signifiers, icons, and labels meet WCAG contrast ratios.", browseId: "contrast" },
    sources: [
      { org: "Don Norman", title: "The Design of Everyday Things (Revised and Expanded Edition)", year: "2013", url: "https://jnd.org/books/the-design-of-everyday-things-revised-and-expanded-edition/" },
      { org: "Nielsen Norman Group", title: "Signifiers vs. Affordances", url: "https://www.nngroup.com/articles/signifiers-not-affordances/" },
    ],
  },
  {
    id: "cognitive-load",
    cat: "psychology",
    icon: "compass",
    title: "Cognitive load & working memory",
    line: "How limited working memory affects reading, navigation, and form completion.",
    readMin: 4,
    creditSummary: "John Sweller (1988), George Miller (1956), NN/g",
    summary: "Cognitive load is the total mental effort required to use an interface. Human working memory can only hold a small number of items at once, so unnecessary complexity causes errors and drop-offs.",
    sections: [
      {
        heading: "Intrinsic vs. extraneous cognitive load",
        paragraphs: [
          "Educational psychologist John Sweller introduced cognitive load theory in 1988, and UX researchers apply two of its categories directly to software:",
        ],
        points: [
          { term: "Intrinsic load", detail: "The natural mental effort built into the user's task itself, such as comparing two insurance policies or filing taxes." },
          { term: "Extraneous load", detail: "Extra mental effort caused by poor interface design, such as unclear labels, scattered controls, inconsistent layouts, or dense walls of text." },
        ],
      },
      {
        heading: "Chunking and working memory",
        paragraphs: [
          "George Miller's 1956 paper on short-term memory showed that people hold roughly 7 plus or minus 2 chunks of information in working memory (later research by Nelson Cowan suggested closer to 4 chunks without rehearsal). Grouping related details into scannable chunks makes complex information much easier to process.",
        ],
        bullets: [
          "Format long numbers into chunks (for example, credit card groups of 4 digits or formatted phone numbers).",
          "Keep form labels visible above fields rather than relying on placeholders that disappear when typing.",
          "Remove redundant decorations, duplicate navigation, and competing calls to action on the same screen.",
        ],
        visual: "cognitive-load",
      },
    ],
    practice: { label: "Readability checker", note: "Measure sentence length and reading grade level to cut extraneous cognitive load in your UI copy.", browseId: "readability" },
    sources: [
      { org: "Nielsen Norman Group", title: "Minimize Cognitive Load to Maximize Usability", url: "https://www.nngroup.com/articles/minimize-cognitive-load/" },
      { org: "Laws of UX", title: "Miller's Law", url: "https://lawsofux.com/millers-law/" },
      { org: "George A. Miller", title: "The Magical Number Seven, Plus or Minus Two (Psychological Review)", year: "1956", url: "https://psycnet.apa.org/record/1957-02914-001" },
    ],
  },
  {
    id: "fitts-and-hicks-law",
    cat: "psychology",
    icon: "gauge",
    title: "Fitts's Law & Hick's Law",
    line: "Target size, pointer distance, and how the number of choices affects decision speed.",
    readMin: 4,
    creditSummary: "Fitts (1954), Hick (1952), Hyman (1953), W3C WCAG 2.2",
    summary: "Two classic experimental psychology laws guide everyday UI layout: Fitts's Law predicts how fast someone can hit a target, and Hick's Law predicts how long it takes to choose among options.",
    sections: [
      {
        heading: "Fitts's Law (target size and distance)",
        paragraphs: [
          "Psychologist Paul Fitts showed in 1954 that the time required to move to a target depends on two variables: the distance to the target and the target's size. Larger, closer targets are faster and less error-prone to select.",
        ],
        bullets: [
          "Make primary buttons and touch targets generous. Apple Human Interface Guidelines recommend at least 44 by 44 pt on touch screens, and WCAG 2.2 Level AA sets a minimum target size of 24 by 24 CSS pixels (44 by 44 at AAA).",
          "Place related actions close to the content they affect so pointers do not have to cross the entire screen.",
          "Keep destructive actions (such as Delete) separated from frequent primary actions to reduce accidental clicks.",
        ],
      },
      {
        heading: "Hick's Law (decision time and choices)",
        paragraphs: [
          "William Hick (1952) and Ray Hyman (1953) demonstrated that decision time increases logarithmically as the number and complexity of choices grow. Giving a user 25 unsorted toolbar buttons slows them down far more than grouping options into clear menus.",
        ],
        bullets: [
          "Break multi-step tasks (such as checkout or onboarding) into focused steps instead of one overwhelming form.",
          "Highlight a clear recommended option when several plans or settings exist.",
          "Avoid oversimplifying to the point of hiding what users need; organize choices clearly rather than blindly deleting options.",
        ],
        visual: "fitts-and-hicks-law",
      },
    ],
    practice: { label: "Accessibility checklist", note: "Audit touch targets, spacing, and keyboard focus before shipping.", browseId: "a11y-checklist" },
    sources: [
      { org: "W3C WAI", title: "WCAG 2.2 Success Criterion 2.5.8 Target Size (Minimum)", year: "2023", url: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html" },
      { org: "Laws of UX", title: "Fitts's Law", url: "https://lawsofux.com/fittss-law/" },
      { org: "Laws of UX", title: "Hick's Law", url: "https://lawsofux.com/hicks-law/" },
    ],
  },
  {
    id: "progressive-disclosure",
    cat: "psychology",
    icon: "rank",
    title: "Progressive disclosure & visual hierarchy",
    line: "Showing essential controls first and moving secondary options into clear layers.",
    readMin: 4,
    creditSummary: "Nielsen Norman Group, Digital.gov",
    summary: "Progressive disclosure defers advanced or rarely used options to a secondary screen or expandable panel. Combined with clear visual hierarchy, it keeps products approachable for beginners and capable for experts.",
    sections: [
      {
        heading: "How progressive disclosure works",
        paragraphs: [
          "Instead of putting every setting on the first screen, show only the actions that most users need right away and provide a clear link or toggle for advanced details. Print dialogs are a classic example: most people only need the printer and page count, while paper trays and color profiles sit inside an expandable section.",
        ],
        bullets: [
          "Put the most common tasks on the primary layer.",
          "Limit nesting to two main levels so users do not get lost hunting through deep sub-menus.",
          "Label the toggle clearly so people know what lives inside before clicking.",
        ],
      },
      {
        heading: "Visual hierarchy",
        paragraphs: [
          "People scan web pages rather than reading word for word. Clear visual hierarchy uses size, weight, spacing, contrast, and alignment so the most important heading, status, or action registers first.",
        ],
        points: [
          { term: "Scale and weight", detail: "Use a clear step between page titles, section headings, body text, and metadata." },
          { term: "Proximity", detail: "Place labels close to the values they describe and add larger gaps between unrelated sections." },
          { term: "One primary action", detail: "Reserve the strongest filled button style for the main action in a view so secondary buttons stay visually quieter." },
        ],
        visual: "progressive-disclosure",
      },
    ],
    sources: [
      { org: "Nielsen Norman Group", title: "Progressive Disclosure (Jakob Nielsen)", url: "https://www.nngroup.com/articles/progressive-disclosure/" },
      { org: "Nielsen Norman Group", title: "Visual Hierarchy in UX: Definition", url: "https://www.nngroup.com/articles/visual-hierarchy-ux-definition/" },
    ],
  },
  {
    id: "user-interviews",
    cat: "research",
    icon: "chat",
    title: "User interviews & unbiased questions",
    line: "How to ask about past behavior instead of hypotheticals, and avoid leading wording.",
    readMin: 5,
    creditSummary: "Nielsen Norman Group, Digital.gov / USWDS",
    summary: "User interviews help teams understand goals, habits, and pain points before building. The quality of an interview depends heavily on asking open, neutral questions grounded in real past events.",
    sections: [
      {
        heading: "Ask about past behavior, not future predictions",
        paragraphs: [
          "People are unreliable at predicting what they would buy or use in the future, and social politeness pushes them to agree with your idea. Instead of asking 'Would you use a feature that sends bus alerts?', ask 'Tell me about the last time you missed a bus or worried about being late.' Real stories expose real workarounds and constraints.",
        ],
      },
      {
        heading: "Four question mistakes to avoid",
        points: [
          { term: "Closed yes/no questions", detail: "Questions starting with 'Do you' or 'Did you' often produce one-word answers. Reframe with 'How do you' or 'Walk me through'." },
          { term: "Leading questions", detail: "Phrases like 'How easy was that?' or 'Don't you prefer the cleaner menu?' nudge participants toward the answer you want." },
          { term: "Double-barreled questions", detail: "Asking two questions in one sentence confuses participants and usually causes them to skip the first half." },
          { term: "Internal jargon", detail: "Avoid team terms like 'onboarding funnel' or 'modal drawer' when speaking with everyday users." },
        ],
      },
      {
        heading: "Running a calm interview",
        bullets: [
          "Prepare 5 to 8 core open questions and leave room to follow up with 'Why?' or 'Can you show me an example?'.",
          "Stay comfortable with a few seconds of silence after a participant finishes speaking; they often add their most honest thought right after a pause.",
          "Note direct quotes separately from your own interpretations so findings stay grounded in evidence.",
        ],
      },
    ],
    practice: { label: "Question checker", note: "Paste your interview questions into the uxlabs Question checker to catch closed, leading, and predicting phrasing before your session.", browseId: "question-check" },
    sources: [
      { org: "Nielsen Norman Group", title: "User Interviews 101", url: "https://www.nngroup.com/articles/user-interviews/" },
      { org: "Digital.gov", title: "User Research Methods and Usability Guidance", url: "https://digital.gov/topics/usability/" },
    ],
  },
  {
    id: "usability-testing",
    cat: "research",
    icon: "mic",
    title: "Think-aloud usability testing",
    line: "Watch real users complete realistic tasks while narrating their thoughts in real time.",
    readMin: 5,
    creditSummary: "Nielsen Norman Group, ISO/IEC 25062",
    summary: "In a think-aloud usability test, you give participants realistic tasks to attempt on a live product or prototype and ask them to voice what they are looking for, noticing, and expecting as they go.",
    sections: [
      {
        heading: "Why think-aloud works",
        paragraphs: [
          "Jakob Nielsen calls thinking aloud the single most valuable usability engineering method. Watching behavior alone shows where someone got stuck; hearing their narration reveals why they clicked the wrong icon or misunderstood a label.",
        ],
      },
      {
        heading: "Writing realistic tasks",
        paragraphs: [
          "Give a concrete scenario with a clear goal rather than step-by-step instructions. Avoid using the exact button text in your prompt, because that turns the session into a word-search exercise instead of a real test.",
        ],
        points: [
          { term: "Weak prompt", detail: "Click the Filter icon and turn on Step-free boarding." },
          { term: "Strong prompt", detail: "You are meeting a friend who uses a wheelchair. Find the next bus to the main library that has step-free boarding." },
        ],
      },
      {
        heading: "Moderator habits during the session",
        bullets: [
          "Remind participants that you are testing the design, not them, and there are no wrong answers.",
          "Do not rescue a struggling participant too early; wait to see how they try to recover on their own.",
          "Use neutral prompts like 'What are you thinking right now?' or 'What did you expect to happen?' when they fall quiet.",
          "Log task outcome (passed, struggled, failed) alongside timestamped notes and optional post-task ease ratings.",
        ],
      },
    ],
    practice: { label: "Think-aloud test", note: "Plan tasks, run timed sessions with optional recordings, synthesize findings, and export reports inside uxlabs.", method: "think" },
    sources: [
      { org: "Nielsen Norman Group", title: "Thinking Aloud: The #1 Usability Tool (Jakob Nielsen)", url: "https://www.nngroup.com/articles/thinking-aloud-the-1-usability-tool/" },
      { org: "Nielsen Norman Group", title: "Usability Testing 101", url: "https://www.nngroup.com/articles/usability-testing-101/" },
    ],
  },
  {
    id: "five-user-rule",
    cat: "research",
    icon: "users",
    title: "Testing with 5 users (and when to test more)",
    line: "The math behind the 5-user guideline for qualitative tests, and when larger samples are needed.",
    readMin: 4,
    creditSummary: "Nielsen & Landauer (1993), NN/g, MeasuringU",
    summary: "Qualitative usability tests often use around 5 participants per round because the same major issues repeat quickly. However, 5 users is a rule for iterative problem discovery, not statistical benchmarking.",
    sections: [
      {
        heading: "Where the 5-user formula comes from",
        paragraphs: [
          "In 1993, Jakob Nielsen and Thomas Landauer modeled problem discovery across usability studies with the formula N(1 - (1 - L)^n), where L is the share of usability problems found by a single user (often around 31% in typical studies) and n is the number of participants.",
          "At L = 31%, 5 participants uncover roughly 85% of the major recurring usability problems. Running three small rounds of 5 users (fixing issues between rounds) produces far better designs than spending the same budget on one large round of 15 users.",
        ],
      },
      {
        heading: "When 5 users is not enough",
        bullets: [
          "Quantitative benchmarks: measuring completion rates, task times, or SUS scores with narrow confidence intervals typically requires 20 or more participants.",
          "Multiple distinct user groups: if buyers and sellers (or admins and customers) use completely different workflows, test 3 to 5 users per group.",
          "Card sorting and tree testing: quantitative IA validation usually needs 15 to 30+ participants to see stable category patterns.",
          "A/B experiments: comparing conversion rates requires statistical power calculations based on baseline rate and expected lift.",
        ],
      },
    ],
    practice: { label: "UX Calculators", note: "Test the discovery curve yourself and calculate confidence intervals in uxlabs Calculators.", method: "calc" },
    sources: [
      { org: "Nielsen Norman Group", title: "Why You Only Need to Test with 5 Users (Jakob Nielsen)", year: "2000", url: "https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/" },
      { org: "Nielsen & Landauer", title: "A Mathematical Model of the Finding of Usability Problems (ACM INTERCHI)", year: "1993", url: "https://dl.acm.org/doi/10.1145/169059.169166" },
      { org: "MeasuringU", title: "How to Determine Sample Sizes for Usability Studies", url: "https://measuringu.com/sample-size/" },
    ],
  },
  {
    id: "sus-and-seq",
    cat: "research",
    icon: "star",
    title: "Measuring usability with SUS & SEQ",
    line: "Two standard, validated questionnaires for tracking perceived usability over time.",
    readMin: 4,
    creditSummary: "John Brooke (1996), MeasuringU (Jeff Sauro)",
    summary: "Qualitative notes explain why a design failed, while standardized metrics let you track whether each redesign actually improved the experience. SUS and SEQ are two widely validated, free-to-use measures.",
    sections: [
      {
        heading: "System Usability Scale (SUS)",
        paragraphs: [
          "Created by John Brooke in 1996 at Digital Equipment Corporation, the System Usability Scale is a 10-item questionnaire rated on a 5-point scale from Strongly disagree (1) to Strongly agree (5). Odd items are worded positively and even items are worded negatively to reduce automatic agreeing.",
          "To score SUS, subtract 1 from odd-numbered answers, subtract even-numbered answers from 5, sum the 10 numbers, and multiply by 2.5 to get a 0 to 100 score. It is not a percentage: across hundreds of studies compiled by Jeff Sauro, the average SUS score is 68.",
        ],
      },
      {
        heading: "Single Ease Question (SEQ)",
        paragraphs: [
          "The Single Ease Question is asked right after a single task: 'Overall, how difficult or easy was this task?' rated from 1 (Very difficult) to 7 (Very easy). Because it takes seconds to answer while the task is fresh, it pinpoints exactly which task caused friction without fatiguing participants.",
          "Research by Sauro and Dumas showed that SEQ performs as reliably as longer post-task questionnaires, with average scores across tasks typically falling around 5.3 to 5.6 out of 7.",
        ],
      },
    ],
    practice: { label: "SUS questionnaire", note: "Score SUS responses or collect post-task ease ratings automatically inside Think-aloud sessions.", browseId: "sus-form" },
    sources: [
      { org: "John Brooke", title: "SUS: A 'quick and dirty' usability scale (Usability Evaluation in Industry)", year: "1996", url: "https://www.usability.gov/how-to-and-tools/methods/system-usability-scale.html" },
      { org: "MeasuringU", title: "Measuring Usability with the System Usability Scale (SUS)", url: "https://measuringu.com/sus/" },
      { org: "MeasuringU", title: "10 Things to Know About the Single Ease Question (SEQ)", url: "https://measuringu.com/seq10/" },
    ],
  },
  {
    id: "information-architecture",
    cat: "architecture",
    icon: "grid",
    title: "Information architecture & card sorting",
    line: "Structuring content, labels, and menus so users always know where they are and where to go.",
    readMin: 4,
    creditSummary: "Rosenfeld & Morville, Nielsen Norman Group",
    summary: "Information architecture (IA) is the practice of organizing, structuring, and labeling content so people can find information and complete tasks without guessing how an organization is structured internally.",
    sections: [
      {
        heading: "IA is broader than navigation menus",
        paragraphs: [
          "As Louis Rosenfeld and Peter Morville explain in Information Architecture for the Web and Beyond, IA combines four interconnected systems: organization (how content is grouped), labeling (what things are called), navigation (how people move around), and search (how people look things up directly).",
          "A common mistake is mirroring a company's org chart in the top menu. Visitors care about their own goals, not which internal department owns a feature.",
        ],
      },
      {
        heading: "Validating structure with card sorting and tree testing",
        points: [
          { term: "Open card sort", detail: "Participants group topics into piles that make sense to them and name each group in their own words. Best for discovering user mental models early." },
          { term: "Closed card sort", detail: "Participants sort topics into your existing category names. Useful for checking whether proposed labels make sense." },
          { term: "Tree testing", detail: "Participants find where a specific item lives using only a plain text hierarchy without visual design. Reveals structural navigation problems cleanly." },
        ],
      },
    ],
    practice: { label: "Affinity map", note: "Group research notes or card-sort concepts into clear themes inside uxlabs.", method: "affinity" },
    sources: [
      { org: "Nielsen Norman Group", title: "Information Architecture vs. Navigation", url: "https://www.nngroup.com/articles/ia-vs-navigation/" },
      { org: "Nielsen Norman Group", title: "Card Sorting: Uncover Users' Mental Models for Better Information Architecture", url: "https://www.nngroup.com/articles/card-sorting-definition/" },
    ],
  },
  {
    id: "journey-mapping",
    cat: "architecture",
    icon: "calendar",
    title: "User journey mapping",
    line: "Visualizing the end-to-end steps, emotions, and pain points a person experiences over time.",
    readMin: 4,
    creditSummary: "Nielsen Norman Group",
    summary: "A journey map tracks the chronological steps a specific user takes to reach a goal across screens, channels, and time. It aligns teams around where friction actually happens instead of looking at isolated screens.",
    sections: [
      {
        heading: "Core parts of a journey map",
        points: [
          { term: "Actor and scenario", detail: "One specific user role (or persona) trying to achieve one concrete goal, such as commuting to a morning class or returning a defective order." },
          { term: "Stages", detail: "The high-level chronological phases of the experience (for example: Plan, Travel, Arrive, Follow up)." },
          { term: "Actions, thoughts, and feelings", detail: "What the user actually does, what questions are in their head, and where confidence rises or drops." },
          { term: "Pain points and opportunities", detail: "Specific breakdowns backed by research evidence, paired with concrete design or process improvements." },
        ],
      },
      {
        heading: "Keep journey maps grounded in research",
        paragraphs: [
          "A journey map built purely in a conference room reflects team assumptions. Base each stage on real interviews, support tickets, or usability sessions, and treat the map as a tool to prioritize fixes rather than a poster that sits untouched.",
        ],
      },
    ],
    practice: { label: "Journey map", note: "Build an interactive journey map with stages, feelings, pain points, and Markdown export in uxlabs.", method: "journey" },
    sources: [
      { org: "Nielsen Norman Group", title: "Journey Mapping 101", url: "https://www.nngroup.com/articles/journey-mapping-101/" },
    ],
  },
  {
    id: "dark-patterns",
    cat: "ethics",
    icon: "shield",
    title: "Dark patterns (deceptive design)",
    line: "How to spot manipulative UI tricks with side-by-side deceptive vs. honest wireframes.",
    readMin: 6,
    creditSummary: "Deceptive Design (Harry Brignull), NN/g, U.S. FTC",
    summary: "Coined by UX researcher Dr. Harry Brignull in 2010 (now also called deceptive patterns), dark patterns are interface choices crafted to trick, pressure, or obstruct users into spending more money, sharing more data, or staying subscribed.",
    sections: [
      {
        heading: "How to spot a dark pattern in 10 seconds",
        paragraphs: [
          "Deceptive patterns rely on haste, habit, and visual imbalance. Whenever a screen makes you feel rushed or confused, run these five checks:",
        ],
        bullets: [
          "Count the clicks both ways: if saying yes takes one click but saying no or canceling takes three screens or a phone call, the flow is obstructed.",
          "Compare button weight: if 'Accept' is bright and large while 'Reject' looks like disabled gray text, the interface is using visual interference.",
          "Check the price from start to finish: compare the headline price on screen 1 against the total right before you enter payment details.",
          "Scan every checkbox and cart item: look for pre-checked protection plans, recurring billing toggles, or marketing consents you did not ask for.",
          "Test the urgency: refresh countdown timers in a private window and read decline buttons aloud to catch guilt-tripping language.",
        ],
      },
      {
        heading: "Deceptive vs. honest UI wireframes",
        paragraphs: [
          "Below are six common deceptive patterns documented by Dr. Harry Brignull on deceptive.design and in the U.S. FTC's 2022 staff report, paired with honest alternatives.",
        ],
        visual: "dark-patterns",
      },
      {
        heading: "Why deceptive design fails users and carries legal risk",
        paragraphs: [
          "Deceptive patterns may lift short-term conversion numbers, but they trigger chargebacks, support complaints, and lasting distrust. Regulators including the U.S. FTC and the European Union (under the Digital Services Act and GDPR) actively enforce fines against hidden fees, hard-to-cancel flows, and manipulative consent banners.",
        ],
      },
      {
        heading: "Honest design checklist",
        bullets: [
          "Show the full total price, including mandatory fees and renewal terms, before asking for payment details.",
          "Make cancellation and opt-out as straightforward as signing up.",
          "Give 'Accept' and 'Reject' choices equal visual weight on privacy and consent prompts.",
          "Use neutral, respectful labels on decline buttons (such as 'No thanks' or 'Not now').",
        ],
      },
    ],
    sources: [
      { org: "Deceptive Design", title: "Types of Deceptive Patterns (Dr. Harry Brignull)", url: "https://www.deceptive.design/types" },
      { org: "U.S. Federal Trade Commission", title: "Bringing Dark Patterns to Light (FTC Staff Report)", year: "2022", url: "https://www.ftc.gov/reports/bringing-dark-patterns-light" },
      { org: "Nielsen Norman Group", title: "Deceptive Patterns in UX: How to Recognize and Avoid Them", url: "https://www.nngroup.com/articles/deceptive-patterns/" },
    ],
  },
  {
    id: "accessibility-wcag",
    cat: "ethics",
    icon: "access",
    title: "Accessibility & WCAG 2.2 (POUR)",
    line: "The W3C Web Content Accessibility Guidelines and the four principles behind inclusive design.",
    readMin: 5,
    creditSummary: "W3C Web Accessibility Initiative (WCAG 2.2, 2023)",
    summary: "Web accessibility ensures people with visual, auditory, motor, speech, or cognitive disabilities can perceive, navigate, and interact with digital products. The global technical standard is W3C WCAG 2.2.",
    sections: [
      {
        heading: "The four POUR principles",
        points: [
          { term: "Perceivable", detail: "Information and UI components must be presented in ways users can perceive. Provide alt text for meaningful images, captions for video, and strong text contrast (at least 4.5:1 for normal text and 3:1 for large text or UI icons at Level AA)." },
          { term: "Operable", detail: "All functionality must work with a keyboard alone, show visible focus indicators, avoid seizure-inducing flashes, and provide adequate touch target sizes." },
          { term: "Understandable", detail: "Text and interface behavior should be readable and predictable. Label form inputs clearly, avoid surprise context switches, and describe input errors plainly." },
          { term: "Robust", detail: "Use valid, semantic HTML (real buttons, headings, landmarks, and labels) so assistive technologies such as screen readers can interpret the page reliably." },
        ],
      },
      {
        heading: "Key additions in WCAG 2.2 (October 2023)",
        bullets: [
          "Focus Not Obscured: sticky headers or banners must not completely cover the keyboard-focused element.",
          "Dragging Movements: any drag-and-drop action should also have a single-pointer alternative (such as move up/down buttons).",
          "Target Size (Minimum): interactive targets meet at least 24 by 24 CSS pixels or have equivalent spacing.",
          "Accessible Authentication: login flows should not force users to memorize passwords or solve cognitive puzzles without paste or password-manager support.",
        ],
      },
    ],
    practice: { label: "Contrast & color tools", note: "Test WCAG AA/AAA ratios with the Contrast checker and inspect color-vision deficiencies in Browse.", browseId: "contrast" },
    sources: [
      { org: "W3C WAI", title: "Web Content Accessibility Guidelines (WCAG) 2.2", year: "2023", url: "https://www.w3.org/TR/WCAG22/" },
      { org: "W3C WAI", title: "Introduction to Web Accessibility", url: "https://www.w3.org/WAI/fundamentals/accessibility-intro/" },
      { org: "W3C WAI", title: "What's New in WCAG 2.2", year: "2023", url: "https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/" },
    ],
  },
  {
    id: "plain-language",
    cat: "ethics",
    icon: "text",
    title: "Plain language & UX writing",
    line: "Writing interface copy, labels, and error messages so readers understand on the first pass.",
    readMin: 4,
    creditSummary: "PlainLanguage.gov, W3C WAI, Nielsen Norman Group",
    summary: "Plain language means writing so your audience can find what they need, understand it the first time they read it, and use it right away. Clear UI copy reduces errors, support tickets, and reading fatigue.",
    sections: [
      {
        heading: "Principles from the Federal Plain Language Guidelines",
        bullets: [
          "Put the most important information first (front-load headings, buttons, and alerts).",
          "Use active voice so it is obvious who does what ('Save your backup' instead of 'A backup should be saved').",
          "Choose common everyday words over bureaucratic substitutes ('use' instead of 'utilize', 'start' instead of 'initiate').",
          "Keep sentences short and focused on one idea; break long lists into bullet points.",
          "Address the reader directly as 'you' so instructions feel clear and personal.",
        ],
      },
      {
        heading: "Practical microcopy patterns",
        points: [
          { term: "Action buttons", detail: "Name the exact action ('Delete study', 'Export CSV') rather than generic 'OK' or 'Submit' labels." },
          { term: "Error messages", detail: "State what happened and how to fix it ('Enter a date in MM/DD/YYYY format') without blaming the user." },
          { term: "Empty states", detail: "Explain what belongs here and give one clear next step to get started." },
        ],
        visual: "plain-language",
      },
    ],
    practice: { label: "Readability checker", note: "Paste your microcopy or help text into the Readability checker to inspect Flesch reading ease and grade level.", browseId: "readability" },
    sources: [
      { org: "PlainLanguage.gov", title: "Federal Plain Language Guidelines", url: "https://www.plainlanguage.gov/guidelines/" },
      { org: "Nielsen Norman Group", title: "Writing for the Web: How Users Read", url: "https://www.nngroup.com/articles/how-users-read-on-the-web/" },
      { org: "W3C WAI", title: "Making Content Usable for People with Cognitive and Learning Disabilities", url: "https://www.w3.org/TR/coga-usable/" },
    ],
  },
];

export const learnCatById = (id: LearnCatId) => LEARN_CATS.find((c) => c.id === id)!;
export const learnTopicById = (id: string) => LEARN_TOPICS.find((t) => t.id === id);
