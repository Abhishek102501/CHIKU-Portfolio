import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, dateIn, formatDate, formatTime, weekday, zonedToUtc } from './rules';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const monthName = (m) => new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${m}-01T00:00:00Z`));

export function DatePicker({ days, value, onPick }) {
  const months = useMemo(() => [...new Set(Object.keys(days).map((d) => d.slice(0, 7)))], [days]);
  const [at, setAt] = useState(() => Math.max(months.indexOf(value?.slice(0, 7)), 0));
  const month = months[at], first = `${month}-01`, cells = [];
  for (let i = (weekday(first) + 6) % 7; i > 0; i--) cells.push(null);
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) cells.push(d);
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button type="button" className="bk-icon" disabled={!at} onClick={() => setAt(at - 1)} aria-label="Previous month"><ChevronLeft size={18} /></button>
        <p className="font-semibold text-white" aria-live="polite">{monthName(month)}</p>
        <button type="button" className="bk-icon" disabled={at >= months.length - 1} onClick={() => setAt(at + 1)} aria-label="Next month"><ChevronRight size={18} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEK.map((w) => <span key={w} className="text-xs text-[#A0A0A0] pb-1">{w}</span>)}
        {cells.map((d, i) => (d ? (
          <button key={d} type="button" className="bk-day" disabled={!days[d]} aria-pressed={value === d} onClick={() => onPick(d)} aria-label={`${formatDate(zonedToUtc(d, '12:00', 'Asia/Kolkata'))}${days[d] ? '' : ', not available'}`}>{Number(d.slice(8))}</button>
        ) : <span key={`x${i}`} />))}
      </div>
    </div>
  );
}

export function TimePicker({ slots, value, onPick, zone }) {
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone, far = slots.length > 0 && formatTime(slots[0], local) !== formatTime(slots[0], zone);
  const groups = [['Morning', slots.filter((s) => hour(s, zone) < 12)], ['Afternoon', slots.filter((s) => hour(s, zone) >= 12)]].filter(([, g]) => g.length);
  return (
    <div className="space-y-4">
      {groups.map(([name, list]) => (
        <div key={name} role="group" aria-label={name}>
          <p className="text-[13px] text-[#A0A0A0] mb-2">{name}</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {list.map((s) => (
              <button key={s} type="button" className="bk-slot" aria-pressed={value === s} onClick={() => onPick(s)}>
                {formatTime(s, zone)}{far && <small>{formatTime(s, local)}{dateIn(s, local) !== dateIn(s, zone) ? (dateIn(s, local) < dateIn(s, zone) ? ', day before' : ', day after') : ''}</small>}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="text-[13px] text-[#A0A0A0]">Times are in India (IST).{far && ` Your own time, ${local.split('/').pop().replace(/_/g, ' ')}, is underneath.`}</p>
    </div>
  );
}
const hour = (ms, zone) => Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: zone }).format(ms));
