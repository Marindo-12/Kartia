import { describe, expect, it } from "vitest";
import { attendanceStreak, previousSchoolDay } from "@/lib/missions";

describe("mission streak helpers", () => {
  it("skips weekends when finding the previous school day", () => {
    expect(previousSchoolDay(new Date(Date.UTC(2026, 11, 14))).toISOString().slice(0, 10)).toBe("2026-12-11");
  });

  it("calculates the active consecutive school-day streak", () => {
    const dates = [
      new Date(Date.UTC(2026, 11, 9)),
      new Date(Date.UTC(2026, 11, 10)),
      new Date(Date.UTC(2026, 11, 11)),
    ];
    expect(attendanceStreak(dates, new Date(Date.UTC(2026, 11, 14)))).toBe(3);
  });

  it("returns zero when attendance streak is stale", () => {
    const dates = [new Date(Date.UTC(2026, 11, 8)), new Date(Date.UTC(2026, 11, 9))];
    expect(attendanceStreak(dates, new Date(Date.UTC(2026, 11, 14)))).toBe(0);
  });
});
