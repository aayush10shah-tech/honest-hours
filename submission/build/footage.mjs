// Captures the demo stills (with captions) and the Devpost screenshots from a built copy of the app.
//   node footage.mjs [url]   (default http://localhost:4191/, i.e. `npm run preview -- --port 4191`)
// The page clock is fixed to Sunday 13 Dec 2026, 7 pm, so the narration's days match the screen.
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';

const base = process.argv[2] || 'http://localhost:4191/';
const lines = Object.fromEntries(JSON.parse(readFileSync('script.json', 'utf8')).map((l) => [l.id, l.text]));
for (const d of ['work/still', '../screenshots']) mkdirSync(d, { recursive: true });
const b = await chromium.launch({ channel: 'msedge' });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, colorScheme: 'light' });
const p = await ctx.newPage();
p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text().slice(0, 140)));
await p.clock.install({ time: new Date('2026-12-13T19:00:00') });

const deco = (cap, hl) => p.evaluate(([cap, hl]) => {
  document.querySelectorAll('.x-deco').forEach((e) => e.remove());
  if (hl) {
    const r = document.querySelector(hl).getBoundingClientRect(); const d = document.createElement('div');
    d.className = 'x-deco';
    Object.assign(d.style, { position: 'fixed', left: `${r.left - 8}px`, top: `${r.top - 6}px`, width: `${r.width + 16}px`, height: `${r.height + 12}px`, border: '3px solid #c0392b', borderRadius: '8px', zIndex: 50, pointerEvents: 'none' });
    document.body.append(d);
  }
  if (cap) {
    const c = document.createElement('div'); c.className = 'x-deco'; c.textContent = cap;
    Object.assign(c.style, { position: 'fixed', left: '50%', bottom: '18px', transform: 'translateX(-50%)', maxWidth: '1060px', background: 'rgba(35,34,31,.93)', color: '#fbf8f1', font: '22px/1.35 "Atkinson Hyperlegible", sans-serif', padding: '10px 20px', borderRadius: '6px', zIndex: 60, textAlign: 'center' });
    document.body.append(c);
  }
}, [cap, hl]);
const top = (sel, off = 16) => p.evaluate(([s, o]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollTo(0, scrollY + r.top - o); }, [sel, off]);
const tag = (sel, text, cls) => p.evaluate(([s, t, c]) => { [...document.querySelectorAll(s)].find((e) => e.textContent.includes(t)).classList.add(c); }, [sel, text, cls]);
async function shot(id, hl, submitAs) {
  await p.mouse.move(1279, 1);
  await p.waitForTimeout(150);
  if (submitAs) { await deco(null, null); await p.screenshot({ path: `../screenshots/${submitAs}.png` }); }
  await deco(lines[id], hl);
  await p.screenshot({ path: `work/still/${id}.png` });
  await deco(null, null);
}
async function card(id, html) {
  const c = await ctx.newPage();
  await c.goto(base); // same origin, so the app's fonts load
  await c.evaluate((h) => { document.body.innerHTML = h; scrollTo(0, 0); }, html);
  await c.waitForTimeout(300);
  await c.screenshot({ path: `work/still/${id}.png` });
  await c.close();
}
const cardCss = `<style>body{margin:0;background:#fbf8f1;background-image:linear-gradient(transparent 31px,#dfe6ef 31px);background-size:100% 32px}
.c{height:720px;display:flex;flex-direction:column;justify-content:center;padding-left:170px;border-left:3px solid #c0392b;margin-left:120px}
h1{font:600 84px/1 'Iowan Old Style','Palatino Linotype',Georgia,serif;margin:0;color:#23221f}p{font:30px/1.4 'Atkinson Hyperlegible',sans-serif;color:#4c4943;margin:18px 0 0}
.u{font:24px 'JetBrains Mono',monospace;color:#23221f;margin-top:40px}.s{font-size:22px;color:#6b675f}</style>`;

await p.goto(base);
await p.waitForTimeout(500);
await shot('s00-empty', null, '07-first-visit');
await p.getByRole('button', { name: 'Load a sample week' }).click();
await p.waitForTimeout(300);

await card('s01-title', `${cardCss}<div class="c"><h1>Honest Hours</h1><p>How long will tonight <i>really</i> take?</p></div>`);

await top('#tasks-h');
await tag('.task', 'Problem set 7', 'x-a');
await shot('s02-tasks', '.tasks');
await shot('s03-tasks', '.tasks');

await top('#rec-h');
await shot('s04-record', '.record ul', '03-track-record');
await tag('.record li', 'Chemistry', 'x-chem');
await shot('s05-record', '.x-chem');

await top('#week-h');
await shot('s06-week', '.nights', '01-week-night-before');
await tag('.night', 'Tue', 'x-tue');
await shot('s07-crunch', '.x-tue', '02-crunch-night');

await p.getByRole('radio', { name: 'Spread it out' }).click();
await top('#week-h');
await shot('s08-spread', '.nights', '04-spread-it-out');
await shot('s09-moves', '.moves');

await p.getByRole('radio', { name: 'Night before' }).click();
await top('#tasks-h');
await p.getByLabel('Subject', { exact: true }).fill('Chemistry');
await p.getByLabel('Task', { exact: true }).fill('Electrochemistry pre-lab');
await p.getByLabel('My guess (min)').fill('30');
await shot('s10-add', '.add', '05-add-task-corrects-guess');
await p.getByRole('button', { name: 'Add', exact: true }).click();

await tag('.task', 'Problem set 7', 'x-ps7');
await p.locator('.x-ps7').getByRole('button', { name: 'Start' }).click();
await p.clock.fastForward('24:13');
await p.waitForTimeout(200);
await top('#tasks-h');
await shot('s11-timer', '.x-ps7', '06-timer');

await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
await shot('s12-private', 'footer');

await card('s13-end', `${cardCss}<div class="c"><h1>Honest Hours</h1><p>Your homework guesses, corrected by your own track record.</p><p class="u">aayush10shah-tech.github.io/honest-hours</p><p class="s">Made by Aayush Shah with the assistance of Claude Code &middot; Ryze Hacks 2026</p></div>`);

// Phone.
const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const mp = await m.newPage();
await mp.clock.install({ time: new Date('2026-12-13T19:00:00') });
await mp.goto(base);
await mp.getByRole('button', { name: 'Load a sample week' }).click();
await mp.evaluate(() => { const r = document.querySelector('#week-h').getBoundingClientRect(); scrollTo(0, scrollY + r.top - 10); });
await mp.waitForTimeout(300);
await mp.screenshot({ path: '../screenshots/08-phone.png' });
await b.close();
console.log('done');
