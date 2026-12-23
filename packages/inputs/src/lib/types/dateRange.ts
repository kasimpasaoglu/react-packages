/**
 * Date range (`DateRangePicker`). The ends are the UTC ISO strings of the local start / end of day: in UTC+3, 24–25.09 →
 * "…23T21:00:00.000Z" / "…25T20:59:59.999Z"; an empty end is `null`.
 */
export type DateRangeValue = { startDate: string | null; endDate: string | null };
