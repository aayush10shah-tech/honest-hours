# Devpost fields

**Title:** Honest Hours

**Tagline:** Your homework guesses, corrected by your own track record, so you see Tuesday's all-nighter on Sunday and know exactly what to start early.

**Track:** Student Wellbeing and Productivity (opt in: Best Wellbeing & Productivity Project, Best Design)

**Built with:** typescript, react, vite, vitest, playwright, github-pages, kokoro-tts

**Links:** https://aayush10shah-tech.github.io/honest-hours/ · https://github.com/aayush10shah-tech/honest-hours

---

## Inspiration

On Sunday my homework planner always looks fine. Forty minutes for a problem set and an hour for a lab report fit easily into one evening. Then Tuesday night arrives, the lab report takes an hour and a half, and I am up late.

It is not only me. People guess short so consistently that psychologists have a name for it, the *planning fallacy* (Buehler, Griffin and Ross, 1994). We are also wrong by a different amount in every subject. Planners and to-do apps take our guesses at face value, so the crunch stays hidden until the night it happens.

## What it does

Honest Hours fixes the guess, not the student.

1. **Add tasks with your own guess.** Subject, task, due date and minutes.
2. **Log what really happened.** Start a timer, or type the minutes when you press Done.
3. **It learns your pattern, per subject.** Each finished task becomes a dot: the actual time divided by your guess. In the sample week, Chemistry runs about 1.5× the guess and Spanish is close to on time.
4. **It redraws your week at honest times.** Dashed outlines are your guesses and solid bars are honest time. The notebook's red margin line is the most you can do in one night. In the sample, doing each task the night before puts Tuesday 35 minutes over the limit, although the guesses said it would fit.
5. **Spread it out.** One click gives a plan where every night stays under your limit. Only the work that has to move is moved: "Tomorrow: 35 min of Gatsby ch. 5 response (due Wed)". If something cannot fit even then, it says so early, while there is still time to ask for an extension.

When you add a task, it corrects the guess immediately: "Your record says 45 min, not 30 min."

There is no account, nothing leaves the browser, and the data can be exported.

## How we built it

- **React + TypeScript + Vite**, a static site on GitHub Pages. It has a strict Content-Security-Policy and makes no network requests besides loading the page.
- **The estimate.** It averages `log(actual/guess)`, so "twice as long" and "half as long" balance out. The overall factor is shrunk toward 1× and each subject is shrunk toward the overall factor. That way, two tasks do not make a subject look extreme, and a new subject borrows your overall pattern.
- **The spread plan** fills nights backward from the last one, giving each night the tasks due soonest after it. Backward filling is the mirror image of earliest-deadline-first, so if any plan fits under your limit, this one finds it. It also keeps work as close to its due date as possible, so it asks you to start early only when you have to.
- **Tests.** Vitest covers date math across month, year and daylight-saving changes, the shrinkage, both plans and the "cannot fit" case.
- **Design.** It looks like a paper planner: ruled lines, pencil for guesses, ink for honest time, the red margin rule as your limit, and highlighter for trouble. Text is set in Atkinson Hyperlegible, a font designed for readability.

## Challenges we ran into

- **Small samples.** With only a few finished tasks, a raw average swings wildly. Shrinking toward the overall pattern, and showing every dot, keeps the estimate honest about how much it knows.
- **The fix had to be gentle.** A plan that front-loads everything is "safe" but nobody follows it. The backward fill moves the smallest amount of work possible.

## Accomplishments that we're proud of

- The core idea fits on one screen: the dashed bar is your guess, the solid bar is the truth, and the red line is your limit.
- It works fully offline and on a phone, with no account.

## What we learned

The planning fallacy research, how to shrink estimates from small samples, and that the mirror image of earliest-deadline-first gives the plan that starts work as late as possible while still being feasible.

## What's next

- Separate factors per task type (essay vs worksheet) within a subject.
- Different limits for different nights (practice days, weekends).
- A calendar export of the spread plan.

## Limits

It needs a few finished tasks before the correction means much, and the sample week is fictional. I have not run a study with students.

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI; its estimates come from the small statistical rule described above. The demo narration is synthetic (Kokoro TTS, running locally).
