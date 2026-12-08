/* Moderating content shown on Home and in the Guide. Plain, short, neutral. */

export const PROMPTS: { when: string; lines: string[] }[] = [
  { when: "When they go quiet", lines: ["What are you thinking right now?", "What are you looking for?", "Keep talking me through it."] },
  { when: "When they ask you for help", lines: ["What would you do if I weren't here?", "What do you think it does?", "Take your best guess."] },
  { when: "When something surprises them", lines: ["What did you expect to happen?", "Tell me more about that.", "How does that compare to what you thought?"] },
];

export const STEPS: { title: string; line: string; art: "write" | "run" | "review" }[] = [
  { title: "Write your tasks", line: "A short name and what you'll read aloud.", art: "write" },
  { title: "Run a session", line: "One task at a time. Type notes, then say how it went.", art: "run" },
  { title: "Review together", line: "Tick notes about the same problem and name it.", art: "review" },
];

export const TIPS: { title: string; body: string }[] = [
  { title: "Before the session", body: "Tell them you're testing the design, not them. Ask them to think aloud, and that there are no wrong answers. Try a warm-up task so talking aloud feels normal." },
  { title: "Reading a task", body: "Read it exactly as written, so every participant hears the same thing. Describe a goal, not the steps or the words on the buttons." },
  { title: "While they work", body: "Stay quiet longer than feels comfortable. Answer questions with questions. Write what they do and say, not what you think it means; that comes later." },
  { title: "Deciding how it went", body: "Passed: they finished without help. Struggled: they finished, but with detours or hesitation. Failed: they gave up, or needed you to step in." },
  { title: "After the last task", body: "Ask the wrap-up questionnaire before you chat, so your conversation doesn't change their answers. Then thank them and ask if they have anything to add." },
  { title: "How many people", body: "Five people per round usually surface the biggest problems. Fix those, then test again with five more." },
];

export const SCORES: { name: string; body: string }[] = [
  { name: "Ease (1 to 7)", body: "One question after each task: how easy or difficult was it? Around 5.5 is typical. Low scores on a task you marked Passed are worth a closer look." },
  { name: "Usability score (0 to 100)", body: "The System Usability Scale: ten statements at the end. 68 is average; above 80 is good. It compares rounds and products, not individual tasks." },
];
