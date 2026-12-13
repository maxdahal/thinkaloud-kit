/* Browse: every tool, template and method in one catalog.
   Tools run on the page. Templates are filled in on the page, then downloaded or printed.
   Methods are the saved kinds of work (think-aloud tests, affinity maps and the rest). */
import type { Method } from "./works";

export type CatId = "plan" | "test" | "analyze" | "map" | "access" | "share";
export type Kind = "tool" | "template" | "method" | "guide";

export const CATS: { id: CatId; name: string; line: string; m: Method }[] = [
  { id: "plan", name: "Plan and recruit", line: "Decide what to learn, find people and get consent.", m: "think" },
  { id: "test", name: "Test and observe", line: "Run sessions and capture what happens.", m: "heuristic" },
  { id: "analyze", name: "Analyze and measure", line: "Turn notes and numbers into answers.", m: "calc" },
  { id: "map", name: "Map and model", line: "Personas, journeys and the people behind them.", m: "journey" },
  { id: "access", name: "Accessibility and content", line: "Check color, words and questions.", m: "affinity" },
  { id: "share", name: "Report and share", line: "Write it up and bring the team along.", m: "personas" },
];

export const KIND_LABEL: Record<Kind, string> = { tool: "Tool", template: "Template", method: "Method", guide: "Guide" };

export type Icon =
  | "doc" | "mail" | "shield" | "filter" | "mic" | "contrast" | "eye" | "text" | "question" | "gauge"
  | "split" | "clock" | "rank" | "compass" | "access" | "grid" | "book" | "heart" | "calendar" | "chat" | "flag" | "star" | "users";

export interface Item {
  id: string;
  name: string;
  line: string;
  cat: CatId;
  kind: Kind;
  icon?: Icon;
  method?: Method;
  file?: "md" | "csv";
  body?: string;
  about?: string;
}

/* ---------- templates ---------- */

const RESEARCH_PLAN = `# Research plan: [Project name]

Prepared by [Your name] · [Date]

## Background
[Two or three sentences on the product, what is changing and why this research is needed now.]

## Goals
What decisions will this research help the team make?

1. [Goal 1, for example: decide whether the new checkout replaces the old one]
2. [Goal 2]

## Research questions
What do we need to learn to make those decisions?

- [Can people find X without help?]
- [What do people do today instead of X?]
- [Where do people hesitate, and why?]

## Method
[Method, for example: moderated think-aloud test, remote, 45 minutes each]

Why this method: [One sentence on why it answers the questions above.]

## Participants
- Number: [5 to 8 per group]
- Who: [The people who use or would use this, in plain terms]
- Must have: [Criteria]
- Exclude: [People who work in tech or research, employees, people from the last study]
- Incentive: [Amount and type]

## Schedule
| Step | Dates |
| --- | --- |
| Recruit | [Dates] |
| Sessions | [Dates] |
| Analysis | [Dates] |
| Share findings | [Date] |

## What we'll share
[Findings report, highlight clips, a readout meeting with the team]

## Team
- Moderator: [Name]
- Note taker: [Name]
- Observers: [Names]
`;

const TEST_SCRIPT = `# Usability test script: [Product name]

Moderator: [Your name] · Session length: [45] minutes

## Before the session
- Test the link, the prototype and the recording.
- Close notifications and other tabs.
- Have the consent form ready.

## Welcome (about 5 minutes)
Thanks for joining. My name is [Your name], and I'll be guiding you through this session today.

We're testing [Product name], not you. You can't do anything wrong here. If something is confusing, that's exactly what we need to hear, and it helps us fix it.

As you go, please think out loud. Tell me what you're looking at, what you're trying to do and what you expect to happen. I may not answer your questions right away, because I want to see what you'd do if I weren't here. I'll answer them at the end.

With your permission, I'd like to record the session. Only the research team will see it. Is that OK?

## Warm-up questions (about 5 minutes)
1. Tell me a little about what you do day to day.
2. When did you last [do the thing this product helps with]? Walk me through it.
3. What tools or apps do you use for that today?

## Tasks (about 25 minutes)
Read each task out loud and share it in the chat. Don't use the words that appear on the screen.

### Task 1
[Scenario: Imagine you're ... You want to ... Show me how you'd do that.]

Success looks like: [What counts as done]

After the task: "How easy or hard was that, on a scale from 1, very hard, to 7, very easy?"

### Task 2
[Scenario]

Success looks like: [What counts as done]

### Task 3
[Scenario]

Success looks like: [What counts as done]

## Useful prompts
- "What are you thinking right now?"
- "What did you expect to happen?"
- "Tell me more about that."
- "What would you do next?"
- If they ask you something: "What do you think?"

## Wrap-up (about 5 minutes)
1. What stood out to you, good or bad?
2. If you could change one thing, what would it be?
3. Is there anything I didn't ask that you'd like to tell me?

Thank you. [Explain how and when the incentive arrives.]
`;

const INTERVIEW_GUIDE = `# Interview guide: [Topic]

Interviewer: [Your name] · Length: [45] minutes

## Goal of these interviews
[What we want to understand, in one or two sentences.]

## Intro (about 3 minutes)
Thanks for making the time. I'm [Your name]. I'd like to learn about how you [topic] today. There are no right or wrong answers, and nothing you say will be judged. I'm here to learn from your experience.

Is it OK if I record so I can focus on our conversation? The recording stays with the research team.

## Background (about 5 minutes)
1. Tell me a bit about your role and what a typical week looks like.
2. How does [topic] fit into that?

## The last time (about 15 minutes)
Ask about a real, recent example. People remember specifics better than habits.

1. Think about the last time you [did the task]. When was that?
2. Walk me through what happened, from the start.
3. What were you trying to get done?
4. What did you use to do it?
5. What was the hardest part?
6. How did you work around it?

## Going deeper (about 15 minutes)
1. How do you decide [a choice in their process]?
2. Who else is involved? What do they need from you?
3. Tell me about a time it went badly.
4. Tell me about a time it went really well.

## Close (about 5 minutes)
1. If you had a magic wand, what would you change about [topic]?
2. Is there anything I should have asked but didn't?
3. Who else should I talk to about this?

## Reminders for the interviewer
- Ask "how" and "tell me about", not "do you" and "would you".
- Ask about the past, not what they might do in the future.
- Let silences run. People often add the best detail after a pause.
- Repeat their words back instead of naming things yourself.
`;

const STAKEHOLDER = `# Stakeholder interview guide: [Project name]

Interviewer: [Your name] · Stakeholder: [Name and role] · [30] minutes

## Why we're talking
I'd like to understand how you see [project], what success means to you and what worries you, so the research answers the questions that matter.

## Questions
1. What's your role in [project]?
2. In your words, what problem is this project solving?
3. Who is it for? Who is it not for?
4. What does success look like a year from now? How would we know?
5. What do we already know about the people who use this? Where does that come from?
6. What would you most like to learn from research?
7. What decision is waiting on this research?
8. What are you most worried about?
9. What has been tried before? What happened?
10. Are there constraints I should know about, like time, budget, tech or legal?
11. Who else should I talk to?

## After the interview
- Main goals: [Notes]
- Open questions: [Notes]
- Risks: [Notes]
`;

const SCREENER = `# Participant screener: [Study name]

Use this survey to find the right people. Keep the real goal of the study vague so people don't guess the "right" answers.

## Intro
Thanks for your interest. These questions take about 3 minutes. If you're a good fit, we'll invite you to a [45]-minute [remote] session, and you'll receive [incentive].

## Questions

1. How old are you?
   - Under 18 → screen out
   - 18 to 24
   - 25 to 34
   - 35 to 44
   - 45 to 54
   - 55 or older

2. Do you or anyone in your household work in any of these areas? Select all that apply.
   - Market research or user research → screen out
   - Design or software development → screen out
   - [The client's industry] → screen out
   - None of these

3. How often do you [behavior the study is about]?
   - Every day
   - A few times a week
   - A few times a month
   - Rarely or never → screen out

4. Which of these have you used in the past 3 months? Select all that apply.
   - [Product A]
   - [Product B]
   - [Product C]
   - None of these

5. In a sentence or two, tell us about the last time you [behavior].
   (Open text. Use this to check that people are real and can express themselves.)

6. Which device would you use for the session?
   - Laptop or desktop computer
   - Phone
   - Tablet

7. Are you comfortable sharing your screen and speaking your thoughts aloud during the session?
   - Yes
   - No → screen out

## Quotas
- [Number] people who [criteria]
- [Number] people who [criteria]
- A mix of ages, genders and backgrounds
`;

const CONSENT = `# Research participation consent

Study: [Study name]
Researcher: [Your name], [Organization]
Contact: [Email]

Thank you for taking part. Please read this before we start.

## What will happen
You'll take part in a [45]-minute session where you'll [try out a website or app and talk about it]. We're testing the product, not you.

## Recording
With your permission, we'll record [audio, your screen and video of you]. Recordings are used only by the research team to learn from the session.

## How your information is used
- Your name won't appear in any report. We'll call you "Participant" and a number.
- We may share short quotes or clips inside [Organization] to explain what we learned.
- We'll keep recordings until [date or "the end of the project"], then delete them.

## Your choices
- Taking part is voluntary.
- You can skip any question or task.
- You can stop at any time without giving a reason, and you'll still receive [incentive].
- You can ask us to delete your recording by emailing [Email].

## Agreement
By signing below, you agree to take part and to the recording described above.

Name: ______________________________

Signature: __________________________

Date: ______________________________

[ ] I agree to be recorded.

[ ] I agree that short anonymous clips may be shared inside [Organization].

This template is a starting point, not legal advice. Check your organization's and country's rules before you use it.
`;

const RECRUIT_EMAILS = `# Recruiting emails: [Study name]

## 1. Invitation
Subject: Share your thoughts on [topic], [incentive] for [45] minutes

Hi [First name],

I'm [Your name] from [Organization]. We're improving [product or topic], and we'd like to learn from people like you.

The session is a [45]-minute video call where you'll try out a design and tell us what you think. There are no right or wrong answers. As a thank-you, you'll receive [incentive].

If you're interested, please fill in this short form: [Link]

Thanks,
[Your name]

## 2. Confirmation
Subject: You're booked: [Day, date] at [time]

Hi [First name],

Thanks for agreeing to take part. Here are the details:

- When: [Day, date] at [time, time zone]
- Where: [Video link]
- Length: [45] minutes
- Please use: [a laptop with a camera and microphone, in a quiet place]

If you need to reschedule, just reply to this email.

See you then,
[Your name]

## 3. Reminder (the day before)
Subject: Reminder: our session tomorrow at [time]

Hi [First name],

A quick reminder about our session tomorrow, [day] at [time].

Join here: [Video link]

Please join from a laptop if you can, a couple of minutes early so we can check sound.

Thanks,
[Your name]

## 4. Thank you
Subject: Thank you for your time

Hi [First name],

Thank you for taking part today. What you shared is going to help us make [product] better.

Your [incentive] will arrive [how and when]. If you have any questions, just reply to this email.

All the best,
[Your name]
`;

const DIARY = `# Diary study kit: [Study name]

Length: [7] days · Entries: [one a day] · Tool: [app, form or messaging app]

## Welcome message
Hi [First name], thanks for joining the study. For the next [7] days, we'd like you to tell us about [topic] as it happens. Each entry takes about [5] minutes. Photos and screenshots are welcome.

## Daily prompt
1. Did you [behavior] today? If yes, what happened?
2. What were you trying to get done?
3. What went well?
4. What was annoying or got in the way?
5. Add a photo or screenshot if it helps explain.

## Prompts for specific days
- Day 1: Show us where and how you usually [behavior].
- Day [3]: What's one thing you wish was easier?
- Day [5]: Tell us about a time this week you gave up or found a workaround.
- Last day: Looking back at the week, what surprised you?

## Nudges
- If someone misses a day: "Hi [First name], no worries if you missed yesterday. Today's entry is still very useful."
- Halfway: "You're halfway. Thanks for sticking with it!"

## Wrap-up interview
1. Walk me through the week. What stood out?
2. Let's look at [an entry]. Tell me more about that.
3. Was this a normal week for you? What was different?
`;

const SUS_FORM = `# System Usability Scale (SUS)

Product: [Product name] · Participant: [Participant number] · Date: [Date]

For each statement, circle one number.
1 = Strongly disagree · 5 = Strongly agree

1. I think that I would like to use this system frequently.
   1  2  3  4  5

2. I found the system unnecessarily complex.
   1  2  3  4  5

3. I thought the system was easy to use.
   1  2  3  4  5

4. I think that I would need the support of a technical person to be able to use this system.
   1  2  3  4  5

5. I found the various functions in this system were well integrated.
   1  2  3  4  5

6. I thought there was too much inconsistency in this system.
   1  2  3  4  5

7. I would imagine that most people would learn to use this system very quickly.
   1  2  3  4  5

8. I found the system very cumbersome to use.
   1  2  3  4  5

9. I felt very confident using the system.
   1  2  3  4  5

10. I needed to learn a lot of things before I could get going with this system.
   1  2  3  4  5

## Scoring
- Odd items: subtract 1 from the answer.
- Even items: subtract the answer from 5.
- Add the ten results and multiply by 2.5. That's a score from 0 to 100.
- 68 is about average. Use the Calculators method in uxlabs to score a whole group.

SUS was created by John Brooke in 1986 and is free to use.
`;

const POST_TASK = `# Post-task and post-test questions: [Study name]

## After each task: Single Ease Question (SEQ)
Overall, how difficult or easy was this task to complete?

Very difficult  1  2  3  4  5  6  7  Very easy

Follow-up if the answer is 5 or lower: "What made it harder?"

## After each task: confidence
How confident are you that you completed the task correctly?

Not at all confident  1  2  3  4  5  6  7  Very confident

## After the session: UMUX-Lite
1 = Strongly disagree · 7 = Strongly agree

1. [Product]'s capabilities meet my requirements.
   1  2  3  4  5  6  7

2. [Product] is easy to use.
   1  2  3  4  5  6  7

## After the session: open questions
1. What was the best part of using [Product]?
2. What was the most frustrating part?
3. Describe [Product] in three words.
4. How likely are you to recommend [Product] to a friend or colleague, from 0 to 10? Why that number?
`;

const OBSERVER_CSV = `Participant,Task,Time,Outcome (pass / struggle / fail),What happened,Quote,Severity (1 to 4),Idea
Participant 1,Task 1,00:00,,,,,
Participant 1,Task 2,00:00,,,,,
Participant 1,Task 3,00:00,,,,,
Participant 2,Task 1,00:00,,,,,
Participant 2,Task 2,00:00,,,,,
Participant 2,Task 3,00:00,,,,,
Participant 3,Task 1,00:00,,,,,
Participant 3,Task 2,00:00,,,,,
Participant 3,Task 3,00:00,,,,,
`;

const HEURISTIC_CSV = `Heuristic,Where,Problem,Severity (1 cosmetic to 4 critical),Recommendation
1. Visibility of system status,,,,
2. Match between the system and the real world,,,,
3. User control and freedom,,,,
4. Consistency and standards,,,,
5. Error prevention,,,,
6. Recognition rather than recall,,,,
7. Flexibility and efficiency of use,,,,
8. Aesthetic and minimalist design,,,,
9. Help users recognize and recover from errors,,,,
10. Help and documentation,,,,
`;

const PERSONA = `# Persona: [Name]

"[A short quote in their own words that sums up how they feel.]"

[Age range] · [Role or life stage] · [Where they use the product]

## About
[Two or three sentences about their situation, based on what you heard in research.]

## Goals
- [What they want to get done]
- [What they want to feel]
- [What success looks like to them]

## Frustrations
- [What gets in the way today]
- [What they've tried that didn't work]

## How they do it today
- Tools: [Apps, paper, people]
- When: [Time and place]
- How often: [Frequency]

## What this means for the design
- [Design implication 1]
- [Design implication 2]

Based on: [Number] interviews and [other sources], [Date].
`;

const EMPATHY = `# Empathy map: [Person or persona]

Situation: [The moment or task this map is about]

## Says
What did they say out loud? Use real quotes.
- "[Quote]"
- "[Quote]"

## Thinks
What might they be thinking but not saying?
- [Thought]
- [Thought]

## Does
What did you see them do?
- [Action]
- [Action]

## Feels
What emotions did you notice? What caused them?
- [Feeling, and why]
- [Feeling, and why]

## Pains
- [Fear, frustration or obstacle]

## Gains
- [What they want, need or hope for]

Sources: [Interviews, sessions, dates]
`;

const JOURNEY_CSV = `Row,Stage 1: [Name],Stage 2: [Name],Stage 3: [Name],Stage 4: [Name],Stage 5: [Name]
Doing,,,,,
Thinking,,,,,
Feeling (1 very low to 5 very good),,,,,
Touchpoints,,,,,
Pain points,,,,,
Opportunities,,,,,
`;

const A11Y_CHECKLIST = `# Accessibility checklist: [Page or product]

Checked by [Your name] on [Date]. Based on WCAG 2.2 level AA. This covers the most common problems, not every rule.

## See
- [ ] Body text has a contrast ratio of at least 4.5:1 with its background.
- [ ] Large text (24px, or 19px bold) and icons have at least 3:1.
- [ ] Color is never the only way to show meaning. Errors, links and status also use text or a mark.
- [ ] The page still works when zoomed to 200%, with no lost content.
- [ ] Content reflows at 320px wide without scrolling sideways.
- [ ] Text spacing can be increased without text getting cut off.

## Use a keyboard
- [ ] Everything that works with a mouse works with the keyboard alone.
- [ ] You can see where the keyboard focus is at all times.
- [ ] Focus moves in a logical order and never gets stuck.
- [ ] Focus isn't hidden behind sticky headers or banners.
- [ ] Dialogs keep focus inside and return it when closed.
- [ ] There's a way to skip repeated navigation.

## Understand
- [ ] Each page has a clear, unique title.
- [ ] Headings describe the content and follow order (h1, then h2, and so on).
- [ ] Links and buttons say what they do. No "click here".
- [ ] Every form field has a visible label.
- [ ] Error messages say what went wrong and how to fix it, next to the field.
- [ ] The page language is set.

## Screen readers
- [ ] Images that carry meaning have alt text. Decorative images have empty alt text.
- [ ] Icon-only buttons have an accessible name.
- [ ] Status messages (saved, error, loading) are announced.
- [ ] Tables have header cells.

## Touch and motion
- [ ] Touch targets are at least 24 by 24 pixels, ideally 44 by 44.
- [ ] Nothing depends on dragging alone. There's a click or tap option too.
- [ ] Nothing flashes more than three times a second.
- [ ] Animations respect the "reduce motion" setting.
- [ ] Audio and video have captions. Autoplaying media can be paused.

## Notes
[Problems found, where, and who will fix them]
`;

const FINDINGS = `# [Study name]: findings

[Your name] · [Date] · [Number] participants

## Summary
[Three to five sentences. What did we learn, and what should we do about it? Write this last, and write it for someone who reads nothing else.]

## What we did
- Method: [Method]
- Participants: [Number and who]
- Dates: [Dates]
- Questions we set out to answer: [List]

## Key findings

### 1. [Finding as a short sentence, for example: People missed the filter behind the sliders icon]
Severity: [Critical / Major / Minor / Cosmetic] · Seen with [4 of 6] participants

[What happened, and why it matters.]

> "[Quote]" (Participant [N])

Recommendation: [What to change]

### 2. [Finding]
Severity: [ ] · Seen with [ ]

[What happened, and why it matters.]

Recommendation: [What to change]

### 3. [Finding]
Severity: [ ] · Seen with [ ]

[What happened, and why it matters.]

Recommendation: [What to change]

## What worked well
- [Thing to keep]
- [Thing to keep]

## Results by task
| Task | Passed | Struggled | Failed |
| --- | --- | --- | --- |
| [Task 1] | [ ] | [ ] | [ ] |
| [Task 2] | [ ] | [ ] | [ ] |

## Next steps
1. [Action, owner, date]
2. [Action, owner, date]

## Open questions
- [What we still don't know]
`;

const CRITIQUE = `# Design critique guide: [Design or feature]

Presenter: [Name] · Facilitator: [Name] · [45] minutes

## Ground rules
- Critique the design, not the designer.
- Tie feedback to the goal and to what we know about users.
- Ask questions before giving answers.
- The presenter decides what to do with the feedback.

## 1. Context (5 minutes, presenter)
- What is this, and who is it for?
- What problem does it solve?
- What stage is it at? What's decided and what's open?
- What kind of feedback do you want today?

## 2. Quiet look (5 minutes, everyone)
Everyone looks at the design alone and writes notes before anyone talks.

## 3. Questions (10 minutes)
Clarifying questions only. No opinions yet.

## 4. Feedback (20 minutes)
Go round the room. Use this shape:
- "I noticed [what you see]..."
- "...which might mean [effect on the user]..."
- "...because [reason, evidence or principle]."

Helpful prompts:
- Does it meet the goal we set?
- Where would a new person get stuck?
- What's the first thing your eye goes to? Is that right?
- What happens when it goes wrong: errors, empty states, slow connections?
- Is it consistent with the rest of the product?
- Does it work with a keyboard and a screen reader?

## 5. Wrap up (5 minutes, presenter)
- What I heard: [Summary]
- What I'll change: [List]
- What I'll test: [List]
`;

const USABILITY_DEBRIEF = `# Session debrief: [Participant number]

Fill this in together within 10 minutes of each session, while it's fresh.

Study: [Study name] · Date: [Date] · Moderator: [Name] · Note takers: [Names]

## Biggest surprise
[One or two sentences]

## Where they got stuck
- [Task]: [What happened]
- [Task]: [What happened]

## What worked
- [Thing]

## Best quote
"[Quote]"

## Anything that went wrong with the session itself
[Tech problems, a confusing task wording, a prototype bug]

## Change for the next session?
[ ] No changes · [ ] Reword a task · [ ] Fix the prototype · [ ] Other: [ ]
`;

/* ---------- the catalog ---------- */

export const ITEMS: Item[] = [
  // plan
  { id: "method-picker", name: "Which method should I use?", line: "Answer two questions and get a method to start with.", cat: "plan", kind: "tool", icon: "compass" },
  { id: "research-plan", name: "Research plan", line: "Goals, questions, method, people and dates on one page.", cat: "plan", kind: "template", icon: "doc", file: "md", body: RESEARCH_PLAN },
  { id: "stakeholder-guide", name: "Stakeholder interview guide", line: "Learn what the team needs before you plan.", cat: "plan", kind: "template", icon: "users", file: "md", body: STAKEHOLDER },
  { id: "screener", name: "Participant screener", line: "Survey questions that find the right people.", cat: "plan", kind: "template", icon: "filter", file: "md", body: SCREENER },
  { id: "recruit-emails", name: "Recruiting emails", line: "Invite, confirm, remind and thank participants.", cat: "plan", kind: "template", icon: "mail", file: "md", body: RECRUIT_EMAILS },
  { id: "consent", name: "Consent form", line: "Plain-language consent for sessions and recordings.", cat: "plan", kind: "template", icon: "shield", file: "md", body: CONSENT },
  { id: "interview-guide", name: "Interview guide", line: "Open questions about real, recent experiences.", cat: "plan", kind: "template", icon: "mic", file: "md", body: INTERVIEW_GUIDE },
  { id: "diary-kit", name: "Diary study kit", line: "Daily prompts, nudges and a wrap-up interview.", cat: "plan", kind: "template", icon: "calendar", file: "md", body: DIARY },
  // test
  { id: "m-think", name: "Think-aloud test", line: "Plan tasks, run sessions, mark outcomes as they happen.", cat: "test", kind: "method", method: "think" },
  { id: "test-script", name: "Usability test script", line: "Welcome, warm-up, tasks, prompts and wrap-up.", cat: "test", kind: "template", icon: "doc", file: "md", body: TEST_SCRIPT },
  { id: "sus-form", name: "SUS questionnaire", line: "The ten-question System Usability Scale, ready to print.", cat: "test", kind: "template", icon: "star", file: "md", body: SUS_FORM },
  { id: "post-task", name: "Post-task questions", line: "SEQ, confidence, UMUX-Lite and closing questions.", cat: "test", kind: "template", icon: "question", file: "md", body: POST_TASK },
  { id: "observer-sheet", name: "Observer note sheet", line: "A spreadsheet for note takers, one row per task.", cat: "test", kind: "template", icon: "grid", file: "csv", body: OBSERVER_CSV },
  { id: "debrief", name: "Session debrief", line: "Five-minute notes to fill in after each session.", cat: "test", kind: "template", icon: "chat", file: "md", body: USABILITY_DEBRIEF },
  { id: "m-heuristic", name: "Heuristic review", line: "Check a design against ten usability rules.", cat: "test", kind: "method", method: "heuristic" },
  { id: "heuristic-sheet", name: "Heuristic review sheet", line: "The ten heuristics as a spreadsheet to share.", cat: "test", kind: "template", icon: "grid", file: "csv", body: HEURISTIC_CSV },
  { id: "guide", name: "Think-aloud guide", line: "Habits for running calm, focused sessions.", cat: "test", kind: "guide", icon: "book" },
  // analyze
  { id: "m-affinity", name: "Affinity map", line: "Group every note into themes.", cat: "analyze", kind: "method", method: "affinity" },
  { id: "m-calc", name: "Calculators", line: "SUS scores, success rates and sample size.", cat: "analyze", kind: "method", method: "calc" },
  { id: "nps", name: "NPS calculator", line: "Net Promoter Score with its margin of error.", cat: "analyze", kind: "tool", icon: "gauge" },
  { id: "ab-test", name: "A/B test significance", line: "Is the difference between two versions real?", cat: "analyze", kind: "tool", icon: "split" },
  { id: "time-on-task", name: "Time on task", line: "Average time with a confidence interval.", cat: "analyze", kind: "tool", icon: "clock" },
  { id: "rice", name: "RICE prioritizer", line: "Score ideas by reach, impact, confidence and effort.", cat: "analyze", kind: "tool", icon: "rank" },
  // map
  { id: "m-personas", name: "Personas", line: "Built from quotes in your studies.", cat: "map", kind: "method", method: "personas" },
  { id: "persona-template", name: "Persona template", line: "A one-page persona to fill in.", cat: "map", kind: "template", icon: "users", file: "md", body: PERSONA },
  { id: "m-journey", name: "Journey map", line: "Stages, thoughts, feelings and pain points.", cat: "map", kind: "method", method: "journey" },
  { id: "journey-sheet", name: "Journey map sheet", line: "A blank journey map as a spreadsheet.", cat: "map", kind: "template", icon: "grid", file: "csv", body: JOURNEY_CSV },
  { id: "empathy-map", name: "Empathy map", line: "Says, thinks, does and feels.", cat: "map", kind: "template", icon: "heart", file: "md", body: EMPATHY },
  { id: "m-comp", name: "Competitive analysis", line: "Compare features across products.", cat: "map", kind: "method", method: "comp" },
  // access
  { id: "contrast", name: "Contrast checker", line: "Check text and background colors against WCAG.", cat: "access", kind: "tool", icon: "contrast" },
  { id: "color-blind", name: "Color blindness preview", line: "See your palette the way others might.", cat: "access", kind: "tool", icon: "eye" },
  { id: "readability", name: "Readability checker", line: "Reading level, long sentences and hard words.", cat: "access", kind: "tool", icon: "text" },
  { id: "question-check", name: "Interview question checker", line: "Find leading, closed and two-in-one questions.", cat: "access", kind: "tool", icon: "question" },
  { id: "a11y-checklist", name: "Accessibility checklist", line: "The common WCAG 2.2 AA checks in one list.", cat: "access", kind: "template", icon: "access", file: "md", body: A11Y_CHECKLIST },
  // share
  { id: "findings", name: "Findings report", line: "Summary, findings, quotes and next steps.", cat: "share", kind: "template", icon: "flag", file: "md", body: FINDINGS },
  { id: "critique", name: "Design critique guide", line: "Run a useful critique in 45 minutes.", cat: "share", kind: "template", icon: "chat", file: "md", body: CRITIQUE },
];

export const itemById = (id: string) => ITEMS.find((i) => i.id === id);
export const catName = (c: CatId) => CATS.find((x) => x.id === c)!.name;

/** Placeholders written as [Something] in a template, in order, without repeats. Blank boxes like [ ] are skipped. */
export function placeholders(body: string): string[] {
  const seen = new Set<string>();
  for (const m of body.matchAll(/\[([^\]\n]{2,80})\]/g)) {
    const k = m[1].trim();
    if (k && !seen.has(k)) seen.add(k);
  }
  return [...seen];
}

export function fill(body: string, values: Record<string, string>): string {
  return body.replace(/\[([^\]\n]{2,80})\]/g, (all, k: string) => (values[k.trim()]?.trim() ? values[k.trim()].trim() : all));
}
