export function parseApplicationDeadline(value: unknown): Date | null | undefined {
  if (value === null || value === "" || value === undefined) return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const deadline = new Date(`${value}T23:59:59.999Z`);
  return Number.isNaN(deadline.getTime()) || deadline.toISOString().slice(0, 10) !== value ? undefined : deadline;
}
