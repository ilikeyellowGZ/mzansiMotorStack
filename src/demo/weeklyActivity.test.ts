import { describe, expect, it } from "vitest";
import { previewWeek, summariseWeek } from "./weeklyActivity";

describe("weekly activity", () => {
  it("keeps the bars and existing preview figures in sync", () => {
    expect(previewWeek.enquiries).toBe(18);
    expect(previewWeek.followUps).toBe(32);
    expect(previewWeek.days.map(day => day.total)).toEqual([7, 10, 6, 12, 9, 4, 2]);
    expect(previewWeek.peak?.day).toBe("Thursday");
  });

  it("keeps a zero day and leaves incomplete counts unavailable", () => {
    const week = summariseWeek([
      { day: "Monday", enquiries: 0, followUps: 0 },
      { day: "Tuesday", enquiries: null, followUps: 4 },
    ]);
    expect(week.days.map(day => day.total)).toEqual([0, null]);
    expect(week.enquiries).toBeNull();
    expect(week.followUps).toBe(4);
    expect(week.peak).toBeUndefined();
  });
});
