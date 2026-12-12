import { addDays, type Task } from './model';

// A made-up student's last three weeks and next five days. Fictional data only.
const history: [string, string, number, number, number][] = [
  // subject, title, due (days from today), guess, actual
  ['Chemistry', 'Density lab report', -20, 45, 80],
  ['Chemistry', 'Stoichiometry worksheet', -15, 60, 105],
  ['Chemistry', 'Gas laws pre-lab', -9, 30, 50],
  ['Chemistry', 'Reaction rates lab report', -4, 50, 95],
  ['English', 'Gatsby ch. 1-2 response', -19, 40, 60],
  ['English', 'Poetry close reading', -13, 30, 45],
  ['English', 'Argument essay draft', -8, 60, 85],
  ['English', 'Gatsby ch. 3-4 response', -3, 45, 70],
  ['Math', 'Problem set 3', -18, 40, 45],
  ['Math', 'Problem set 4', -12, 30, 35],
  ['Math', 'Problem set 5', -7, 45, 45],
  ['Math', 'Problem set 6', -2, 40, 50],
  ['Spanish', 'Vocab list 9', -16, 20, 20],
  ['Spanish', 'Preterite practice', -10, 25, 20],
  ['Spanish', 'Vocab list 10', -5, 15, 15],
  ['History', 'Ch. 10 reading notes', -14, 30, 40],
  ['History', 'Ch. 11 reading notes', -6, 40, 50],
];

const upcoming: [string, string, number, number][] = [
  ['Math', 'Problem set 7', 2, 40],
  ['Spanish', 'Vocab quiz: list 11', 2, 20],
  ['Chemistry', 'Titration lab report', 3, 60],
  ['English', 'Gatsby ch. 5 response', 3, 45],
  ['History', 'Ch. 12 reading notes', 4, 30],
  ['Math', 'Problem set 8', 5, 40],
];

export function sampleWeek(today: string): Task[] {
  let n = 0;
  const id = () => `sample-${++n}`;
  return [
    ...history.map(([subject, title, d, guess, actual]) => ({ id: id(), subject, title, due: addDays(today, d), guess, actual, done: true })),
    ...upcoming.map(([subject, title, d, guess]) => ({ id: id(), subject, title, due: addDays(today, d), guess, done: false })),
  ];
}
