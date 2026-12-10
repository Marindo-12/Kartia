import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CardBlockButton } from "./CardBlockButton";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

describe("CardBlockButton", () => {
  beforeEach(() => {
    vi.spyOn(window, "fetch").mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ success: true }),
    });
    // Clear the global mockReload between tests
    (window as any).__mockReload.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows blocked message when card is blocked", () => {
    render(<CardBlockButton cardId="card-1" blocked={true} />);

    expect(screen.getByText("Blocked · contact school admin to replace")).toBeInTheDocument();
    expect(screen.queryByText("Report lost & block")).not.toBeInTheDocument();
  });

  it("shows block button when card is not blocked", () => {
    render(<CardBlockButton cardId="card-1" blocked={false} />);

    expect(screen.getByText("Report lost & block")).toBeInTheDocument();
    expect(screen.queryByText("Blocked")).not.toBeInTheDocument();
  });

  it("calls API to block card when button clicked", async () => {
    render(<CardBlockButton cardId="card-123" blocked={false} />);

    fireEvent.click(screen.getByText("Report lost & block"));

    await waitFor(() => {
      expect(window.fetch).toHaveBeenCalledWith("/api/cards/card-123", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blocked: true }),
      });
    });
  });

  it("shows loading state during block", async () => {
    let resolveFetch: (value: any) => void;
    vi.spyOn(window, "fetch").mockImplementation(() => new Promise((resolve) => {
      resolveFetch = resolve;
    }));

    render(<CardBlockButton cardId="card-1" blocked={false} />);

    fireEvent.click(screen.getByText("Report lost & block"));

    await waitFor(() => {
      expect(screen.getByText("Blocking…")).toBeInTheDocument();
    });

    resolveFetch!({
      ok: true,
      json: () => Promise.resolve({ success: true }),
    });

    await waitFor(() => {
      expect((window as any).__mockReload).toHaveBeenCalled();
    });
  });

  it("shows error message on API failure", async () => {
    vi.spyOn(window, "fetch").mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Card not found" }),
    });

    render(<CardBlockButton cardId="card-1" blocked={false} />);

    fireEvent.click(screen.getByText("Report lost & block"));

    await waitFor(() => {
      expect(screen.getByText("Card not found")).toBeInTheDocument();
    });
  });

  it("shows error message on network error", async () => {
    vi.spyOn(window, "fetch").mockRejectedValue(new Error("Network error"));

    render(<CardBlockButton cardId="card-1" blocked={false} />);

    fireEvent.click(screen.getByText("Report lost & block"));

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });
  });

  it("disables button while busy", async () => {
    let resolveFetch: (value: any) => void;
    vi.spyOn(window, "fetch").mockImplementation(() => new Promise((resolve) => {
      resolveFetch = resolve;
    }));

    render(<CardBlockButton cardId="card-1" blocked={false} />);

    const button = screen.getByText("Report lost & block");
    expect(button).not.toBeDisabled();

    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("Blocking…")).toBeDisabled();
    });

    resolveFetch!({
      ok: true,
      json: () => Promise.resolve({ success: true }),
    });
  });

  it("does nothing when card is already blocked", () => {
    const fetchSpy = vi.spyOn(window, "fetch");
    render(<CardBlockButton cardId="card-1" blocked={true} />);

    // No button to click, so no API call should happen
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("applies correct CSS classes for block button", () => {
    render(<CardBlockButton cardId="card-1" blocked={false} />);

    const button = screen.getByText("Report lost & block");
    expect(button).toHaveClass("border-red-300");
    expect(button).toHaveClass("text-red-700");
    expect(button).toHaveClass("hover:bg-red-50");
    expect(button).toHaveClass("dark:border-red-900");
    expect(button).toHaveClass("dark:text-red-300");
    expect(button).toHaveClass("dark:hover:bg-red-950");
  });

  it("applies correct CSS classes for blocked message", () => {
    render(<CardBlockButton cardId="card-1" blocked={true} />);

    const message = screen.getByText("Blocked · contact school admin to replace");
    expect(message).toHaveClass("text-red-700");
    expect(message).toHaveClass("dark:text-red-300");
  });

  it("shows error with alert role", async () => {
    vi.spyOn(window, "fetch").mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Server error" }),
    });

    render(<CardBlockButton cardId="card-1" blocked={false} />);

    fireEvent.click(screen.getByText("Report lost & block"));

    await waitFor(() => {
      const errorSpan = screen.getByText("Server error");
      expect(errorSpan).toHaveAttribute("role", "alert");
      expect(errorSpan).toHaveClass("text-red-600");
    });
  });
});