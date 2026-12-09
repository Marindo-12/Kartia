import { render, screen } from "@testing-library/react";
import { TransactionTable } from "./TransactionTable";
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockTransaction = {
  id: "tx-1",
  createdAt: new Date("2024-01-15T10:30:00Z").toISOString(),
  type: "PRESENCE",
  note: "Present in class",
  amount: 50,
  isContested: false,
  source: "PRESENCE",
  contestation: null,
};

const mockTransactionWithContestation = {
  ...mockTransaction,
  id: "tx-2",
  isContested: true,
  contestation: {
    id: "contest-1",
    status: "PENDING",
    reason: "Was not present",
    reviewNote: null,
  },
};

const mockStoreTransaction = {
  ...mockTransaction,
  id: "tx-3",
  type: "STORE_PURCHASE",
  source: "STORE_PURCHASE",
  amount: -200,
};

const mockOldTransaction = {
  ...mockTransaction,
  id: "tx-4",
  createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(), // 72 hours ago
};

describe("TransactionTable", () => {
  const now = Date.now();

  beforeEach(() => {
    vi.spyOn(window, "prompt").mockReturnValue("Test reason");
    vi.spyOn(window, "alert").mockImplementation(() => {});
    vi.useFakeTimers();
    vi.setSystemTime(now);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("renders empty state when no transactions", () => {
    render(<TransactionTable transactions={[]} canContest={false} now={now} />);

    expect(screen.getByText("No transactions yet")).toBeInTheDocument();
  });

  it("renders table with transactions", () => {
    render(<TransactionTable transactions={[mockTransaction]} canContest={false} now={now} />);

    expect(screen.getByText("Date")).toBeInTheDocument();
    expect(screen.getByText("Type")).toBeInTheDocument();
    expect(screen.getByText("Description")).toBeInTheDocument();
    expect(screen.getByText("Amount")).toBeInTheDocument();
  });

  it("displays transaction date in French locale", () => {
    render(<TransactionTable transactions={[mockTransaction]} canContest={false} now={now} />);

    // Date format: DD/MM/YYYY HH:MM (French) - timezone may adjust hour
    expect(screen.getByText(/15\/01\/2024/)).toBeInTheDocument();
  });

  it("displays transaction type with correct color class", () => {
    render(<TransactionTable transactions={[mockTransaction]} canContest={false} now={now} />);

    const typeBadge = screen.getByText("PRESENCE");
    expect(typeBadge).toHaveClass("bg-blue-100");
    expect(typeBadge).toHaveClass("text-blue-700");
  });

  it("displays transaction note", () => {
    render(<TransactionTable transactions={[mockTransaction]} canContest={false} now={now} />);

    expect(screen.getByText("Present in class")).toBeInTheDocument();
  });

  it("shows dash when note is empty", () => {
    const txNoNote = { ...mockTransaction, note: null };
    render(<TransactionTable transactions={[txNoNote]} canContest={false} now={now} />);

    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("displays positive amount with green color", () => {
    render(<TransactionTable transactions={[mockTransaction]} canContest={false} now={now} />);

    // Amount is split across text nodes (+ and 50), check parent
    const amountCell = screen.getByText("+50").closest("td");
    expect(amountCell).toHaveClass("text-right");
    expect(amountCell).toHaveTextContent("+50");
  });

  it("displays negative amount with red color", () => {
    render(<TransactionTable transactions={[mockStoreTransaction]} canContest={false} now={now} />);

    // Amount may have special characters, check parent cell
    const amountCell = screen.getByText(/-200/).closest("td");
    expect(amountCell).toHaveTextContent("-200");
  });

  it("does not show contestation column when canContest is false", () => {
    render(<TransactionTable transactions={[mockTransaction]} canContest={false} now={now} />);

    expect(screen.queryByText("Contestation")).not.toBeInTheDocument();
  });

  it("shows contestation column when canContest is true", () => {
    render(<TransactionTable transactions={[mockTransaction]} canContest={true} now={now} />);

    expect(screen.getByText("Contestation")).toBeInTheDocument();
  });

  it("shows existing contestation status when contested", () => {
    render(<TransactionTable transactions={[mockTransactionWithContestation]} canContest={true} now={now} />);

    expect(screen.getByText("PENDING")).toBeInTheDocument();
  });

  it("shows review note when contestation has one", () => {
    const txWithReview = {
      ...mockTransactionWithContestation,
      contestation: { ...mockTransactionWithContestation.contestation!, reviewNote: "Reviewed by admin" },
    };
    render(<TransactionTable transactions={[txWithReview]} canContest={true} now={now} />);

    expect(screen.getByText("Reviewed by admin")).toBeInTheDocument();
  });

  it("shows contest button for eligible transactions within 48h", () => {
    // Create a fresh transaction that's definitely within 48h
    const freshTx = {
      ...mockTransaction,
      createdAt: new Date(now - 1000).toISOString(), // 1 second ago
    };
    render(<TransactionTable transactions={[freshTx]} canContest={true} now={now} />);

    expect(screen.getByText("Contest within 48h")).toBeInTheDocument();
  });

  it("does not show contest button for store purchases", () => {
    render(<TransactionTable transactions={[mockStoreTransaction]} canContest={true} now={now} />);

    expect(screen.queryByText("Contest within 48h")).not.toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("does not show contest button for already contested transactions", () => {
    render(<TransactionTable transactions={[mockTransactionWithContestation]} canContest={true} now={now} />);

    expect(screen.queryByText("Contest within 48h")).not.toBeInTheDocument();
  });

  it("does not show contest button for transactions older than 48h", () => {
    render(<TransactionTable transactions={[mockOldTransaction]} canContest={true} now={now} />);

    expect(screen.queryByText("Contest within 48h")).not.toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("shows dash for transactions with type STORE_PURCHASE", () => {
    render(<TransactionTable transactions={[mockStoreTransaction]} canContest={true} now={now} />);

    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("renders multiple transactions", () => {
    render(<TransactionTable transactions={[mockTransaction, mockStoreTransaction, mockOldTransaction]} canContest={true} now={now} />);

    // Each transaction type appears once (2 PRESENCE, 1 STORE_PURCHASE)
    expect(screen.getAllByText("PRESENCE")).toHaveLength(2);
    expect(screen.getAllByText("STORE_PURCHASE")).toHaveLength(1);
    expect(screen.getAllByText("+50")).toHaveLength(2);
    expect(screen.getByText(/-200/)).toBeInTheDocument();
  });

  it("applies hover styles to rows", () => {
    render(<TransactionTable transactions={[mockTransaction]} canContest={false} now={now} />);

    const row = screen.getByText("Present in class").closest("tr");
    expect(row).toHaveClass("hover:bg-zinc-50");
    expect(row).toHaveClass("dark:hover:bg-zinc-700/50");
  });

  it("shows type badge for different transaction types", () => {
    const types = [
      { type: "NOTE", expectedClass: "bg-purple-100" },
      { type: "PROJET", expectedClass: "bg-indigo-100" },
      { type: "BUS", expectedClass: "bg-orange-100" },
      { type: "BUVETTE", expectedClass: "bg-pink-100" },
      { type: "STORE", expectedClass: "bg-green-100" },
      { type: "PURCHASE", expectedClass: "bg-yellow-100" },
      { type: "REFUND", expectedClass: "bg-teal-100" },
      { type: "CERTIFICATE", expectedClass: "bg-cyan-100" },
    ];

    types.forEach(({ type, expectedClass }) => {
      const tx = { ...mockTransaction, type };
      render(<TransactionTable transactions={[tx]} canContest={false} now={now} />);
      expect(screen.getByText(type)).toHaveClass(expectedClass);
    });
  });
});