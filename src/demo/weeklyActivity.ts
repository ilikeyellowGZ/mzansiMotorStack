type Count = number | null;
type ActivityDay = { day: string; enquiries: Count; followUps: Count };

function add(a: Count, b: Count) {
  return a === null || b === null ? null : a + b;
}

export function summariseWeek(records: ActivityDay[]) {
  const days = records.map(row => ({ ...row, total: add(row.enquiries, row.followUps) }));
  const enquiries = days.reduce<Count>((sum, row) => add(sum, row.enquiries), 0);
  const followUps = days.reduce<Count>((sum, row) => add(sum, row.followUps), 0);
  const maximum = Math.max(...days.map(row => row.total ?? 0));
  const peak = enquiries !== null && followUps !== null && maximum > 0
    ? days.find(row => row.total === maximum)
    : undefined;
  return { days, enquiries, followUps, peak };
}

// Illustrative daily breakdown of the two weekly totals in the demo Overview.
export const previewWeek = summariseWeek([
  { day: "Monday", enquiries: 3, followUps: 4 },
  { day: "Tuesday", enquiries: 4, followUps: 6 },
  { day: "Wednesday", enquiries: 2, followUps: 4 },
  { day: "Thursday", enquiries: 4, followUps: 8 },
  { day: "Friday", enquiries: 3, followUps: 6 },
  { day: "Saturday", enquiries: 1, followUps: 3 },
  { day: "Sunday", enquiries: 1, followUps: 1 },
]);
