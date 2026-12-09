import { render, screen } from "@testing-library/react";
import { StreakCard } from "./StreakCard";
import { describe, it, expect, vi } from "vitest";

describe("StreakCard", () => {
  const mockStreak = {
    currentStreak: 5,
    longestStreak: 10,
    lastActivityDate: new Date().toISOString(),
    streakType: "ATTENDANCE",
  };

  it("renders streak card with correct data", () => {
    render(<StreakCard streak={mockStreak} />);

    expect(screen.getByText("🔥")).toBeInTheDocument();
    expect(screen.getByText("ATTENDANCE Streak")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("Current Streak")).toBeInTheDocument();
    expect(screen.getByText("Longest Streak")).toBeInTheDocument();
    expect(screen.getByText("ATTENDANCE")).toBeInTheDocument();
    expect(screen.getByText("Streak Type")).toBeInTheDocument();
  });

  it("shows 'Active today' when last activity was within 24 hours", () => {
    render(<StreakCard streak={mockStreak} />);

    expect(screen.getByText("Active today")).toBeInTheDocument();
    expect(screen.queryByText("Inactive")).not.toBeInTheDocument();
  });

  it("shows 'Inactive' when last activity was more than 24 hours ago", () => {
    const oldDate = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const inactiveStreak = { ...mockStreak, lastActivityDate: oldDate };

    render(<StreakCard streak={inactiveStreak} />);

    expect(screen.getByText("Inactive")).toBeInTheDocument();
    expect(screen.queryByText("Active today")).not.toBeInTheDocument();
  });

  it("shows 'Never' when lastActivityDate is null", () => {
    const neverStreak = { ...mockStreak, lastActivityDate: null };

    render(<StreakCard streak={neverStreak} />);

    expect(screen.getByText("Never")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
  });

  it("shows encouraging message when current streak > 0", () => {
    render(<StreakCard streak={mockStreak} />);

    expect(screen.getByText("Keep it up! 5 days strong! 💪")).toBeInTheDocument();
  });

  it("shows singular 'day' when current streak is 1", () => {
    const oneDayStreak = { ...mockStreak, currentStreak: 1 };

    render(<StreakCard streak={oneDayStreak} />);

    expect(screen.getByText("Keep it up! 1 day strong! 💪")).toBeInTheDocument();
  });

  it("does not show encouraging message when current streak is 0", () => {
    const zeroStreak = { ...mockStreak, currentStreak: 0 };

    render(<StreakCard streak={zeroStreak} />);

    expect(screen.queryByText("Keep it up!")).not.toBeInTheDocument();
  });

  it("renders null when streak is null", () => {
    const { container } = render(<StreakCard streak={null} />);

    expect(container.firstChild).toBeNull();
  });

  it("renders correct date format for last activity", () => {
    const specificDate = new Date("2024-01-15T10:30:00Z").toISOString();
    const streakWithDate = { ...mockStreak, lastActivityDate: specificDate };

    render(<StreakCard streak={streakWithDate} />);

    // The date should be formatted to locale date string (format varies by locale)
    // Use a regex to match the date pattern (e.g., "1/15/2024", "15/1/2024", "15.1.2024", etc.)
    expect(screen.getByText(/15.*1.*2024|1.*15.*2024/)).toBeInTheDocument();
  });

  it("applies correct CSS classes for active status", () => {
    render(<StreakCard streak={mockStreak} />);

    const activeBadge = screen.getByText("Active today").closest("span");
    expect(activeBadge).toHaveClass("bg-green-100");
    expect(activeBadge).toHaveClass("text-green-700");
  });

  it("applies correct CSS classes for inactive status", () => {
    const oldDate = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const inactiveStreak = { ...mockStreak, lastActivityDate: oldDate };

    render(<StreakCard streak={inactiveStreak} />);

    const inactiveBadge = screen.getByText("Inactive").closest("span");
    expect(inactiveBadge).toHaveClass("bg-zinc-100");
    expect(inactiveBadge).toHaveClass("text-zinc-700");
  });
});