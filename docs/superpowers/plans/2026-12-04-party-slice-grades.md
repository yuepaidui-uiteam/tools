# Party Slice Grade Switching Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a grade selector to the existing Party slice previewer and switch upload validation and decoration alignment for legacy, low, medium, and high profiles.

**Architecture:** Keep the existing single-page previewer. Put pure grade rules, validation, SVGA metadata checks, and layout positioning in a small classic-script helper that exposes a browser global and can also be tested under Node; have the existing inline UI consume that helper.

**Tech Stack:** Standalone HTML, classic browser JavaScript, Node.js built-in test runner, PowerShell source regression tests, Playwright/Edge for rendered-flow verification.

**Spec:** `docs/superpowers/specs/2026-12-04-party-slice-grades-design.md`

## Global Constraints

- Preserve the existing “旧规范” behavior and its current 110px/80px previews.
- Background for new profiles: PNG, exactly 210×120 pixels, no larger than 50 KiB.
- Low: static PNG only; left 100×80, right 70×80 pixels; each no larger than 50 KiB.
- Medium: left/right may each be static PNG or animated SVGA; PNG sizes are 100×80 and 70×80, each no larger than 50 KiB; SVGA sizes are 100×80 and 70×80, each no larger than 3 MiB, estimated memory no larger than 5 MiB, duration no longer than 3 seconds, and no more than 45 frames.
- High: left/right may each be static PNG or animated SVGA; both sizes are 100×80 pixels; PNG sizes are no larger than 50 KiB; SVGA limits match medium.
- New-profile decorations align to the background slice’s internal left/right edges; legacy alignment remains unchanged.
- Text margins use 80px design-height coordinates: low/medium 70px left and 40px right; high 70px on each side; legacy retains 42px on each side. Scale these margins for the 110px preview.
- Do not install dependencies or add export behavior.

## Review Focus

- Switching grades after assets are loaded must revalidate them and remove/hide any asset that is invalid for the new profile, without silently showing stale state; test both stricter and looser profile changes.
- Replacing an asset with an invalid file must not leave the previous asset appearing to represent the newly selected file; test rejection feedback and retained/cleared state explicitly.
- SVGA metadata may omit or encode FPS/frame information differently; reject only when required metadata is unavailable or a stated limit is exceeded, and test missing values.
- A decoration can be wider than the stretched background; new-profile edge alignment must remain correct without negative or half-decoration offsets.
- The legacy option must preserve its prior accepted formats, two preview heights, and current left/right offsets; lock these into regression tests.

---

### Task 1: Define and test grade rules, validators, and preview offsets

**Files:**
- Create: `assets/tools/party-slice-spec.js`
- Create: `tests/party-slice-spec.test.mjs`

**Interfaces:**
- Produce browser global `PartySliceSpec` and CommonJS export of the same API.
- `getProfile(grade)` returns the immutable profile for `legacy`, `low`, `medium`, or `high`.
- `validateBackground(file, dimensions)` and `validateDecoration(file, dimensions, grade, side, metadata?)` return `{ ok, reason }`.
- `validateSvga(file, metadata, grade, side)` checks exact canvas size, file bytes, frame count, duration, and estimated memory.
- `getDecorationLayout(grade, backgroundX, backgroundWidth, leftWidth, rightWidth)` returns `{ leftX, rightX, canvasWidth }`; legacy keeps left x at 0 and its current composite canvas width, new grades anchor left/right to the background bounds.
- Unit conversion uses binary byte limits: `50 * 1024`, `3 * 1024 * 1024`, and `5 * 1024 * 1024`.

- [x] **Step 1: Write failing tests**
  - Test all profile labels, accepted types, and per-side dimensions.
  - Test exact-size background acceptance and rejection for wrong type, dimensions, and the 50 KiB boundary.
  - Test low rejecting SVGA; medium/high accepting PNG and SVGA within limits and rejecting each over-limit field independently.
  - Test SVGA duration from frame count/FPS and estimated memory from canvas frame buffers plus embedded assets; missing metadata returns a clear rejection.
  - Test legacy and new-profile edge offsets, including a background narrower than one decoration.
- [x] **Step 2: Run `node --test tests/party-slice-spec.test.mjs` and confirm expected failures**
- [x] **Step 3: Implement the profile table and pure helper functions in `assets/tools/party-slice-spec.js`**
- [x] **Step 4: Run the focused Node test and confirm all assertions pass**

### Task 2: Add the selector and wire profile-aware upload validation and previews

**Files:**
- Modify: `靓号秀-Party-切片预览器.html`
- Modify: `tests/靓号秀-Party-切片预览器.test.ps1` (create if absent)

**Interfaces:**
- Consume `window.PartySliceSpec` from the helper script loaded before the page’s inline application script.
- Add a selector with values `legacy`, `low`, `medium`, and `high`; labels are “旧规范 / 低 / 中 / 高”.
- Keep existing background, left, and right inputs and existing two preview stages.
- Show concise per-field validation status beside each input; valid assets are previewed only after passing the active profile.

- [x] **Step 1: Write failing regression assertions** for helper script inclusion order, selector values, status elements, and legacy option.
- [x] **Step 2: Run the PowerShell regression test and confirm it fails for the missing selector/wiring**
- [x] **Step 3: Add the selector, per-field status, and accept filters; revalidate already-loaded assets on grade changes**
- [x] **Step 4: Parse each SVGA once, validate its file and metadata, retain the parsed video item for both previews, and surface parser/validation errors**
- [x] **Step 5: Route dimensions and SVGA memory/frame/time checks through `PartySliceSpec`; prevent invalid assets from reaching preview players**
- [x] **Step 6: Route new-profile canvas sizing and decoration offsets through `getDecorationLayout`; keep the existing legacy formula unchanged**
- [x] **Step 7: Run the focused PowerShell and Node tests and confirm they pass**

### Task 3: Verify full browser behavior and project regressions

**Files:**
- No product files unless verification reveals a defect.

- [x] **Step 1: Open the local Party slice previewer in Edge/Playwright**
- [x] **Step 2: Verify selector switching, file accept filters, valid/invalid PNG dimensions and byte limits, and SVGA metadata limits**
- [x] **Step 3: Verify medium/high accept both PNG and SVGA, low rejects SVGA, and new profiles align both decorations to the background’s internal edges**
- [x] **Step 4: Verify the legacy profile preserves prior preview heights, accepted formats, and offsets**
- [x] **Step 5: Run every `tests/*.test.ps1` and every root `test-*.mjs`; report any failure by filename**
