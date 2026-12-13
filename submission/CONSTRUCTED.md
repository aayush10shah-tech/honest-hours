Title: Honest Hours
Tagline: A homework planner that corrects your time guesses with your own track record, so students see Tuesday's all-nighter on Sunday and learn to plan honestly.
Built with: typescript, react, vite, vitest, playwright, github-pages
Links: https://aayush10shah-tech.github.io/honest-hours/ , https://github.com/aayush10shah-tech/honest-hours
Video: https://youtu.be/qBmxBR9mAzk
---
**Suggested tracks:** App/Software Development · Support and Empower (also Understand and Diagnose)

## The educational problem

Students are told to "plan ahead," but almost nobody teaches *how* to estimate how long schoolwork takes. People underestimate task time so consistently that psychologists have a name for it: the **planning fallacy** (Buehler, Griffin & Ross, 1994). Students are also wrong by a different amount in each subject.

Planners and to-do apps take a student's guesses at face value. So on Sunday the week looks fine, and the crunch stays hidden until Tuesday night, when the work that "takes 40 minutes" takes 90. The result is a late night, rushed work and the conclusion "I'm bad at managing time." The real problem is a skill that was never taught: **calibrating your own estimates from evidence.** This is a metacognitive learning skill, and it carries over into college and work.

## Inspiration

My own planner always looks fine on Sunday. Then the lab report takes an hour and a half instead of an hour, and I'm up late.

## The solution

Honest Hours fixes the guess, not the student, and shows the student why.

1. **Add tasks with your own guess:** subject, task, due date and minutes.
2. **Log what really happened.** Start a timer, or type the minutes when you press Done.
3. **See your pattern, per subject.** Each finished task becomes a dot: actual time divided by your guess. In the sample week, Chemistry runs about 1.5× the guess and Spanish is close to on time. The student sees their own evidence, not a lecture about procrastination.
4. **See your week at honest times.** Dashed outlines are your guesses and solid bars are honest time. A red margin line marks the most you can do in one night.
5. **Spread it out.** One click gives a plan where every night stays under your limit. It moves only the work that has to move, for example "Tomorrow: 35 min of Gatsby ch. 5 response (due Wed)". If something cannot fit even then, it says so early, while there is still time to ask for an extension.

When you add a task, it corrects the guess on the spot: "Your record says 45 min, not 30 min." Over time, the student's own guesses should move toward the honest number. That shift is the learning.

There is no account, nothing leaves the browser, and the data can be exported.

## How I made it

- **React, TypeScript and Vite,** a static site on GitHub Pages with a strict Content-Security-Policy and no network requests after load.
- **The estimate.** It averages `log(actual/guess)`, so "twice as long" and "half as long" balance out. The overall factor is shrunk toward 1×, and each subject is shrunk toward the overall factor. That way two tasks cannot make a subject look extreme, and a new subject borrows your overall pattern.
- **The spread plan** fills nights backward from the due dates (the mirror image of earliest-deadline-first). If any plan fits under your limit, this one finds it, and it asks you to start early only when you have to.
- **Design.** It looks like a paper planner: pencil for guesses, ink for honest time, a red margin rule for your limit. Text is set in Atkinson Hyperlegible.

## Evaluation

What I have measured:

- **10 automated tests pass.** They cover date math across month, year and daylight-saving changes, the shrinkage estimate, both plans and the "cannot fit" case.
- **Worked example (fictional sample week).** Doing each task the night before puts Tuesday **35 minutes over** the nightly limit, even though the student's guesses said it would fit. The spread plan keeps every night under the limit by moving 35 minutes of one task to an earlier night.

What I have **not** measured: whether students' planning actually improves. I have not run a study with students, and the sample week is fictional.

**Planned learning evaluation.** A three-week trial with student volunteers. The app already stores each guess and actual time locally, so volunteers could export anonymous data and I could measure:

- **Calibration error**, |actual − guess| / guess, in week 1 versus week 3. If students learn, it should shrink.
- **Nights over their own limit,** per week.
- **A short survey** on stress and whether they started work earlier.

## Challenges

- **Small samples.** With only a few finished tasks, a raw average swings wildly. Shrinking toward the overall pattern, and showing every dot, keeps the estimate honest about how much it knows.
- **A gentle fix.** A plan that front-loads everything is "safe," but nobody follows it. The backward fill moves the least work possible.

## Limits

It needs a few finished tasks before the correction means much. It corrects time, not focus: a student who is distracted will see longer actual times, which is still honest data.

## Future plans

- Separate factors per task type (an essay versus a worksheet) within a subject.
- Different limits for different nights (practice days, weekends) and a calendar export.
- A short "how estimation works" explainer inside the app, so the skill transfers beyond the tool.
- The three-week calibration study above.

## Links

- Live: https://aayush10shah-tech.github.io/honest-hours/
- Code: https://github.com/aayush10shah-tech/honest-hours
- Video: https://youtu.be/qBmxBR9mAzk

**Also entered in Ryze Hacks 2026 (Devpost, December 2026).** ConstructEd welcomes projects made before the submission period. Honest Hours was built in December 2026.

## Source

Buehler, R., Griffin, D., & Ross, M. (1994). Exploring the "planning fallacy": Why people underestimate their task completion times. *Journal of Personality and Social Psychology*, 67(3), 366–381.

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI. Its estimates come from the small statistical rule described above. The demo narration is synthetic (Kokoro TTS, running locally).
