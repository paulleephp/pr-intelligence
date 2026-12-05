/**
 * The form on the page (S6-T10): the line under the input, where focus goes after an analysis, and
 * leaving the page and coming back.
 */
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockPRMetadataSuccess } from "@/app/__tests__/fixtures";
import type { PRMetadata } from "@/types/pr/metdata";
import type { ApiResult } from "@/types/ui/api";
import { PRAnalyzer } from "../PRAnalyzer";
import { buildAnalysis, FILES } from "./fixtures";

const { mockFetchPrMetadata, mockFetchPrAnalysis } = vi.hoisted(() => ({
  mockFetchPrMetadata: vi.fn(),
  mockFetchPrAnalysis: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  fetchPrMetadata: mockFetchPrMetadata,
  fetchPrAnalysis: mockFetchPrAnalysis,
}));

const LINE = "Paste the link to a public GitHub pull request, then press Analyze PR.";
const SUCCESS: ApiResult<PRMetadata> = { ok: true, error: null, data: mockPRMetadataSuccess };
const FAILURE: ApiResult<PRMetadata> = { ok: false, error: "PR not found", data: null };

const input = () => screen.getByRole("textbox", { name: "GitHub pull request URL" });
const button = () => screen.getByRole("button", { name: "Analyze PR" });
const report = () => screen.queryByRole("heading", { name: "Test PR" });

/** Submits with the button. The request waits until the returned function gives its result. */
const submit = async () => {
  let resolve!: (result: ApiResult<PRMetadata>) => void;
  mockFetchPrMetadata.mockReturnValueOnce(
    new Promise<ApiResult<PRMetadata>>((r) => {
      resolve = r;
    }),
  );
  const user = userEvent.setup();
  await user.clear(input());
  await user.type(input(), "https://github.com/owner/repo/pull/123");
  await user.click(button());
  expect(input()).toBeDisabled();
  return (result: ApiResult<PRMetadata>) => act(async () => resolve(result));
};

beforeEach(() => {
  mockFetchPrAnalysis.mockResolvedValue({
    ok: true,
    error: null,
    data: buildAnalysis([FILES.high]),
  });
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("line under the input", () => {
  it.each([
    ["a result", SUCCESS, LINE],
    ["an error, which is read after it", FAILURE, `${LINE} PR not found`],
  ])("shows before, during and after an analysis with %s", async (_, result, description) => {
    render(<PRAnalyzer />);
    expect(screen.getByText(LINE)).toBeInTheDocument();
    expect(input()).toHaveAccessibleDescription(LINE);

    const finish = await submit();
    expect(screen.getByText(LINE)).toBeInTheDocument();
    expect(input()).toHaveAccessibleDescription(LINE);

    await finish(result);
    expect(screen.getByText(LINE)).toBeInTheDocument();
    expect(input()).toHaveAccessibleDescription(description);
  });
});

/**
 * Browsers can drop the focus of a button or field that gets disabled. happy-dom keeps it there, and
 * ignores blur() on it, so focus goes to another button first.
 */
const dropFocus = () => {
  const other = document.body.appendChild(document.createElement("button"));
  act(() => {
    other.focus();
    other.blur();
  });
  other.remove();
  expect(document.body).toHaveFocus();
};

describe("focus after an analysis", () => {
  it("goes to the input after an error, so the URL can be fixed", async () => {
    render(<PRAnalyzer />);
    const finish = await submit();
    dropFocus();

    await finish(FAILURE);

    expect(input()).toHaveFocus();
  });

  it("goes to the input after an error when the browser left it on the button", async () => {
    render(<PRAnalyzer />);
    const finish = await submit();
    expect(button()).toHaveFocus();

    await finish(FAILURE);

    expect(input()).toHaveFocus();
  });

  it("stays where the visitor moved it outside the form", async () => {
    render(
      <>
        <a href="/elsewhere">Elsewhere</a>
        <PRAnalyzer />
      </>,
    );
    const finish = await submit();
    const link = screen.getByRole("link", { name: "Elsewhere" });
    act(() => link.focus());

    await finish(FAILURE);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(link).toHaveFocus();
  });

  it("doesn't move after a result", async () => {
    render(<PRAnalyzer />);
    const finish = await submit();
    dropFocus();

    await finish(SUCCESS);

    expect(report()).toBeInTheDocument();
    expect(document.body).toHaveFocus();
  });
});

// With cacheComponents (off since #109), Next.js hides a page instead of removing it when the visitor
// follows a link, and shows it again with its state. React's Activity does the same (banh-mi, #100).
describe("leaving the page and coming back", () => {
  const page = (mode: "visible" | "hidden") => (
    <Activity mode={mode}>
      <PRAnalyzer />
    </Activity>
  );

  it("can submit again after leaving during a request, whose late result is ignored", async () => {
    const { rerender } = render(page("visible"));
    const finishFirst = await submit();

    rerender(page("hidden"));
    rerender(page("visible"));
    expect(button()).toBeEnabled();
    await finishFirst(SUCCESS);
    expect(report()).not.toBeInTheDocument();

    const finishSecond = await submit();
    await finishSecond(SUCCESS);
    expect(report()).toBeInTheDocument();
  });

  it("can submit again after leaving during the pause, and focus stays put", async () => {
    const { rerender } = render(page("visible"));
    const finishFirst = await submit();
    await finishFirst(FAILURE);
    expect(button()).toBeDisabled();
    dropFocus();

    rerender(page("hidden"));
    rerender(page("visible"));
    expect(button()).toBeEnabled();
    expect(screen.getByRole("alert")).toHaveTextContent("PR not found");
    expect(document.body).toHaveFocus();

    const finishSecond = await submit();
    await finishSecond(SUCCESS);
    expect(report()).toBeInTheDocument();
  });
});
