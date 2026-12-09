import { render, screen } from "@testing-library/react";
import { BalanceCard } from "./BalanceCard";
import { describe, it, expect } from "vitest";

const baseProps = {
  balance: 1500,
  meritScore: 2500,
  level: "SILVER" as const,
  levelProgress: {
    current: 2500,
    nextThreshold: 5000,
    progressPercent: 50,
  },
};

describe("BalanceCard", () => {
  it("renders spendable points with positive indicator", () => {
    render(<BalanceCard {...baseProps} />);

    expect(screen.getByText("Spendable Points")).toBeInTheDocument();
    // Number formatting varies by locale (1,500 vs 1.500), use regex
    expect(screen.getByText(/\+1[.,]500 pts/)).toBeInTheDocument();
    expect(screen.getByText("Positive")).toBeInTheDocument();
  });

  it("shows negative balance correctly", () => {
    render(<BalanceCard
      balance={-500}
      meritScore={2500}
      level="SILVER"
      levelProgress={{ current: 2500, nextThreshold: 5000, progressPercent: 50 }}
    />);

    expect(screen.getByText(/-500 pts/)).toBeInTheDocument();
    expect(screen.getByText("Negative")).toBeInTheDocument();
  });

  it("shows zero balance as positive", () => {
    render(<BalanceCard
      balance={0}
      meritScore={2500}
      level="SILVER"
      levelProgress={{ current: 2500, nextThreshold: 5000, progressPercent: 50 }}
    />);

    expect(screen.getByText(/[+]0 pts/)).toBeInTheDocument();
    expect(screen.getByText("Positive")).toBeInTheDocument();
  });

  it("renders level badge with correct color for each level", () => {
    // BRONZE
    render(<BalanceCard
      balance={1500}
      meritScore={2500}
      level="BRONZE"
      levelProgress={{ current: 2500, nextThreshold: 5000, progressPercent: 50 }}
    />);
    expect(screen.getByText("Bronze")).toBeInTheDocument();
    expect(screen.getByText("Bronze").closest("div")).toHaveClass("bg-amber-600");

    // SILVER
    render(<BalanceCard
      balance={1500}
      meritScore={2500}
      level="SILVER"
      levelProgress={{ current: 2500, nextThreshold: 5000, progressPercent: 50 }}
    />);
    expect(screen.getByText("Silver")).toBeInTheDocument();
    expect(screen.getByText("Silver").closest("div")).toHaveClass("bg-zinc-400");

    // GOLD
    render(<BalanceCard
      balance={1500}
      meritScore={2500}
      level="GOLD"
      levelProgress={{ current: 2500, nextThreshold: 5000, progressPercent: 50 }}
    />);
    expect(screen.getByText("Gold")).toBeInTheDocument();
    expect(screen.getByText("Gold").closest("div")).toHaveClass("bg-yellow-500");
  });

  it("renders merit score correctly", () => {
    render(<BalanceCard {...baseProps} />);

    expect(screen.getByText("Merit Score")).toBeInTheDocument();
    // The merit score appears in multiple places, check for the specific one in the merit section
    expect(screen.getByText(/2[.,]500 merit/)).toBeInTheDocument();
  });

  it("renders spendable points in merit section", () => {
    render(<BalanceCard {...baseProps} />);

    expect(screen.getByText("Spendable")).toBeInTheDocument();
    // The spendable value in the merit section (not the main balance)
    expect(screen.getByText(/1[.,]500$/)).toBeInTheDocument();
    expect(screen.getByText("pts")).toBeInTheDocument();
  });

  it("shows progress bar when nextThreshold exists", () => {
    render(<BalanceCard {...baseProps} />);

    // Text is split across elements, use flexible matchers
    expect(screen.getByText(/Silver \(/)).toBeInTheDocument();
    expect(screen.getByText(/Next:/)).toBeInTheDocument();
    expect(screen.getByText(/50% to next level/)).toBeInTheDocument();
  });

  it("shows maximum level message for GOLD", () => {
    render(<BalanceCard
      balance={1500}
      meritScore={5000}
      level="GOLD"
      levelProgress={{ current: 5000, nextThreshold: null, progressPercent: 100 }}
    />);

    expect(screen.getByText("🎉 Maximum level reached!")).toBeInTheDocument();
  });

  it("hides progress bar when nextThreshold is null (GOLD level)", () => {
    render(<BalanceCard
      balance={1500}
      meritScore={5000}
      level="GOLD"
      levelProgress={{ current: 5000, nextThreshold: null, progressPercent: 100 }}
    />);

    expect(screen.queryByText("Next:")).not.toBeInTheDocument();
    expect(screen.queryByText("% to next level")).not.toBeInTheDocument();
  });

  it("applies correct color for positive balance", () => {
    render(<BalanceCard {...baseProps} />);

    const balanceText = screen.getByText(/1[.,]500 pts/);
    expect(balanceText).toHaveClass("text-green-600");
  });

  it("applies correct color for negative balance", () => {
    render(<BalanceCard
      balance={-500}
      meritScore={2500}
      level="SILVER"
      levelProgress={{ current: 2500, nextThreshold: 5000, progressPercent: 50 }}
    />);

    const balanceText = screen.getByText(/-500 pts/);
    expect(balanceText).toHaveClass("text-red-600");
  });
});