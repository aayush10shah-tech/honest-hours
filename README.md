# Honest Hours

**How long will tonight really take?**

Live: https://aayush10shah-tech.github.io/honest-hours/

Students plan homework with guesses, and most of us guess short. We are also wrong by a different amount in every subject: a lab report might take almost twice the guess while vocab is right on. Psychologists call this the *planning fallacy* (Buehler, Griffin and Ross, 1994). The trouble is that the plan looks fine on Sunday and falls apart on Tuesday night.

Honest Hours fixes the guess, not the student:

1. **Add tasks with your own guess.** Subject, task, due date, minutes.
2. **Log what really happened.** Start a timer, or type the minutes when you press Done.
3. **It learns your pattern, per subject.** Each finished task is a dot: actual time divided by your guess.
4. **It redraws your week at honest times.** Dashed outlines are your guesses, solid bars are honest time, and the notebook's red margin line is the most you can do in one night. Nights that go over are highlighted.
5. **Spread it out.** One click gives a plan where every night stays under your limit, and it moves only the work that has to move. It then tells you, for example, "Tomorrow: 35 min of Titration lab report (due Wed)". If something cannot fit even then, it says so early, while there is still time to ask for an extension.

Track: **Student Wellbeing and Productivity** (planning, stress and burnout).

## How it works

- **Learning the factor.** For each finished task it takes `log(actual / guess)`, so "twice as long" and "half as long" balance out. The overall factor is shrunk toward 1× (2 virtual tasks), and each subject is shrunk toward the overall factor (3 virtual tasks). So a subject with two tasks does not jump to an extreme. A subject it has never seen uses the overall factor. Factors are clamped to 0.5×–4×.
- **Night-before plan.** Each open task lands on the evening before its due date, the way most homework actually gets done.
- **Spread plan.** It walks backward from the last night and fills each night up to the limit with the tasks due soonest after it. Backward filling is the mirror image of earliest-deadline-first, so if any plan fits under the limit, this one does. It also keeps work as close to its due date as possible, so the app asks you to start early only when you have to.
- The logic is in [`src/model.ts`](src/model.ts) and is covered by tests in [`tests/model.test.ts`](tests/model.test.ts).

## Privacy

There is no account and no server. Tasks are stored in your browser's `localStorage` and never leave your device. A strict Content-Security-Policy blocks every network request except to the site itself. Use Export and Import to move your data between devices.

## Limits

- It needs a few finished tasks before the correction means much. Until then it trusts your guesses.
- The factor is one number per subject. It does not yet know that essays run longer than worksheets within the same subject.
- Nights are equal. It does not know about practice, work shifts or weekends; set the nightly limit to what is realistic for you.
- The sample week is fictional.

## Run it

```
npm install
npm test
npm run dev
```

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI. Its estimates come from a small, transparent statistical rule, described above.

Built during Ryze Hacks 2026 (Dec 10–17, 2026). Reused from earlier projects: the GitHub Pages workflow, the TypeScript config and the MIT LICENSE text.

## License

MIT
