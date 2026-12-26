# Part 2 rating guide (S7-T16)

How to rate each answer in Braintrust (the human "rating" score). Rate the **explanation**, not the verdict: whether the verdict matches your label is scored automatically as accuracy. Four levels since S7.2-T16 (user, 2026-12-24).

## Useful (1): it tells you something specific that changes or settles your decision
- Points to concrete evidence you didn't have: the file, function or line where the check now lives, or the call that still guards the path.
- Or names a concrete risk: which routes, mutations or users lost protection.
- Connects the snippet to the PR's title or description where that explains the change ("the description says auth moves into policies, and line 40 calls the policy").
- Separates cases correctly ("writes still check; only reads lost it").
- Its reasoning matches the evidence. With "unclear", it says exactly what's missing and where to look.
- Everything it states is correct, in at most 80 words.

## Partly useful (0.67): a real lead, but you still have to do the work, or one part is off
- Points in the right direction without the specific ("looks like checks moved into a policy layer", with no file or line).
- Useful except for one wrong or unsupported detail: a wrong line number, a guessed function name.
- Uses the PR description sensibly but doesn't tie it to the code.
- Says the snippet is too small and names roughly what to check, but not exactly where.
- Correct, but the one useful point is buried in generic text.

## Obvious (0.33): true, but adds nothing to the finding and the snippet
- Restates the rule: "a permission check was removed, which could weaken access control".
- Describes the diff and stops: "line 88 deleted the `hasAnyPermission` check".
- Generic advice: "make sure it's enforced elsewhere", "review carefully".
- Hedges with no reason: "may or may not be a problem depending on context".
- A verdict with no evidence: "likely harmless", with nothing to show why.
- You could have written it from the rule name and the snippet alone, without thinking.

## Wrong (0): it would mislead a reviewer
- States facts the snippet contradicts ("the check is still there" when it was removed).
- Invents code, files or calls that aren't in the snippet or description.
- Confidently reassuring about a real removal, or confidently alarming about a harmless one.
- Misreads the code: treats an added check as removed, misses a negation.
- Its reasoning contradicts its own verdict.
- Off-topic: explains something other than the finding.

## Borderline
- One useful point plus one wrong claim that would mislead → **wrong**.
- One useful point plus a minor slip that wouldn't change your decision → **partly useful**.
- Quick test for obvious: could you have written it from the rule name and the snippet alone? Then it's obvious.
