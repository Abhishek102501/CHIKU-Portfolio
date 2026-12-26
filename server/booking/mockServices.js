// In-memory stand-ins with the same functions as the Google services. For local work only; every
// result made with them is labelled as test data and nothing leaves the machine.
const events = new Map();
const copy = (e) => (e ? { ...e, props: { ...e.props } } : null);
export const calendar = {
  busy: async (from, to, ignore) => [...events.values()].filter((e) => !e.cancelled && e.eventId !== ignore && e.start < to && e.end > from).map((e) => ({ id: e.eventId, start: e.start, end: e.end, created: e.created, ours: true })),
  upcoming: async () => [...events.values()].filter((e) => !e.cancelled && e.start > Date.now()).map(copy),
  find: async (id) => copy(events.get(id)),
  reserve: async (b) => { events.set(b.eventId, { eventId: b.eventId, cancelled: false, invited: false, created: new Date().toISOString(), start: b.start, end: b.end, meetLink: null, meetPending: false, props: { source: 'chiku', visitor: b.email, bookingId: b.bookingId } }); return copy(events.get(b.eventId)); },
  invite: async (b) => { events.get(b.eventId).invited = true; return copy(events.get(b.eventId)); },
  saveProgress: async (id, props) => { Object.assign(events.get(id).props, props); return copy(events.get(id)); },
  cancel: async (id) => { const e = events.get(id); if (e) e.cancelled = true; },
};
export const sheets = { record: async () => {}, setStatus: async () => {} };
export const docs = { create: async () => 'test-document', fill: async () => {}, shareWith: async () => {}, markCancelled: async () => {}, documentUrl: () => null };
export const gmail = { send: async () => {} };
