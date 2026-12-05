import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { PRForm } from "../PRForm";

const PR_URL = "https://github.com/owner/repo/pull/123";

/** PRForm is controlled; wrap it with real state so typing behaves like the app. */
function Harness({
  initialUrl = "",
  loading = false,
  paused = false,
  error = null,
  onAnalyze = vi.fn(),
}: {
  initialUrl?: string;
  loading?: boolean;
  paused?: boolean;
  error?: string | null;
  onAnalyze?: (url: string) => void;
}) {
  const [url, setUrl] = useState(initialUrl);
  return (
    <PRForm
      url={url}
      setUrl={setUrl}
      loading={loading}
      paused={paused}
      error={error}
      onAnalyze={onAnalyze}
    />
  );
}

const input = () => screen.getByRole("textbox", { name: "GitHub pull request URL" });
const button = () => screen.getByRole("button");

describe("PRForm", () => {
  it("disables submit while the URL is empty", () => {
    render(<Harness />);

    expect(button()).toBeDisabled();
    expect(button()).toHaveTextContent("Analyze PR");
  });

  it("keeps submit disabled for whitespace-only input", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(input(), "   ");

    expect(button()).toBeDisabled();
  });

  it("enables submit once a URL is typed", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(input(), PR_URL);

    expect(input()).toHaveValue(PR_URL);
    expect(button()).toBeEnabled();
  });

  it("calls onAnalyze with the trimmed URL on click", async () => {
    const user = userEvent.setup();
    const onAnalyze = vi.fn();
    render(<Harness initialUrl={`  ${PR_URL}  `} onAnalyze={onAnalyze} />);

    await user.click(button());

    expect(onAnalyze).toHaveBeenCalledExactlyOnceWith(PR_URL);
  });

  it("submits on Enter", async () => {
    const user = userEvent.setup();
    const onAnalyze = vi.fn();
    render(<Harness onAnalyze={onAnalyze} />);

    await user.type(input(), `${PR_URL}{Enter}`);

    expect(onAnalyze).toHaveBeenCalledExactlyOnceWith(PR_URL);
  });

  it("does not submit on Enter when the URL is empty", async () => {
    const user = userEvent.setup();
    const onAnalyze = vi.fn();
    render(<Harness onAnalyze={onAnalyze} />);

    await user.type(input(), "{Enter}");

    expect(onAnalyze).not.toHaveBeenCalled();
  });

  // S6-T2b: the loading layer says "Analyzing PR", so the button keeps its label.
  it("blocks input while analyzing, and keeps the button's label", async () => {
    const user = userEvent.setup();
    const onAnalyze = vi.fn();
    render(<Harness initialUrl={PR_URL} loading onAnalyze={onAnalyze} />);

    expect(button().textContent).toBe("Analyze PR");
    expect(button()).toBeDisabled();
    expect(input()).toBeDisabled();

    await user.click(button());
    expect(onAnalyze).not.toHaveBeenCalled();
  });

  // S6-T8: a wrong URL can be fixed during the pause after an error.
  it("blocks submitting during the pause, but not editing", async () => {
    const user = userEvent.setup();
    const onAnalyze = vi.fn();
    render(<Harness initialUrl={PR_URL} paused onAnalyze={onAnalyze} />);

    await user.type(input(), "4{Enter}");
    await user.click(button());

    expect(input()).toHaveValue(`${PR_URL}4`);
    expect(button()).toBeDisabled();
    expect(onAnalyze).not.toHaveBeenCalled();
  });

  it("shows the error as an alert and marks the input invalid", () => {
    render(<Harness error="PR not found" />);

    expect(screen.getByRole("alert")).toHaveTextContent("PR not found");
    expect(input()).toHaveAttribute("aria-invalid", "true");
  });

  // S6-T18: the old example URL looked like a URL already entered, on phones.
  it("shows 'Enter your PR URL' as the placeholder", () => {
    render(<Harness />);

    expect(input()).toHaveAttribute("placeholder", "Enter your PR URL");
  });

  it("renders no alert when there is no error", () => {
    render(<Harness />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(input()).toHaveAttribute("aria-invalid", "false");
  });
});
