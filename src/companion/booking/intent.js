import { addDays, bookingRules, dateIn, weekday } from './rules.js';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const WHEN = `(today|tomorrow|this week|next week|${DAYS.join('|')})`;
const ASKS = [
  /\b(schedule|book|arrange|set ?up|fix)\b.{0,30}\b(meeting|call|chat|interview|slot|time|appointment)\b/,
  new RegExp(`\\b(talk|speak|meet|call|connect|chat|interview)\\b.*\\b${WHEN}\\b`),
  /\b(can|could|may) (i|we) (talk|speak|meet|connect|have a (call|meeting))\b/,
  /\b(discuss|talk about)\b.{0,20}\b(job|role|position|opportunity|opening|internship|offer|freelance|project idea)\b/,
  /\b(want|like|need) (to|a) (meet|meeting|call|interview)\b/,
];

export const wantsMeeting = (text) => ASKS.some((re) => re.test(text.toLowerCase()));

/** What can be read from the sentence itself, to prefill the steps. The visitor sees and can change all of it. */
export function meetingHints(text, now = Date.now()) {
  const q = text.toLowerCase(), today = dateIn(now, bookingRules.timeZone), hints = {}, day = DAYS.findIndex((d) => q.includes(d));
  if (/\btomorrow\b/.test(q)) hints.date = addDays(today, 1);
  else if (/\btoday\b/.test(q)) hints.date = today;
  else if (day >= 0) hints.date = addDays(today, ((day - weekday(today) + 7) % 7) || 7);
  if (/\b(job|role|position|opportunity|opening|hiring)\b/.test(q)) hints.purpose = 'Job opportunity';
  else if (/\binterview\b/.test(q)) hints.purpose = 'Interview';
  else if (/\bintern/.test(q)) hints.purpose = 'Internship';
  else if (/\b(freelance|project idea)\b/.test(q)) hints.purpose = 'Freelance project';
  const email = text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/); if (email) hints.email = email[0];
  return hints;
}
