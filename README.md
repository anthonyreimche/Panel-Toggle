# Panel Toggle

Hold-to-preview visibility buttons for every Safelight Develop panel.

## What it does

Installs a small eye button in the header of every Develop panel that has an
effect the renderer can switch off:

- the built-in adjustment panels — White Balance, Basic, Tone Curve, Colour
  Grading, Detail, Lens Correction, Effects, HSL, Masking, Heal
- Crop & Straighten and Transform (preview the un-cropped / un-transformed
  frame, so you can see exactly what the framing is doing)
- any installed extension panel whose extension contributes a GPU stage

Panels with nothing to preview — Histogram, Edit, Presets — don't get a button.

## How to use it

**Press and hold** the eye to preview the image with that panel switched off.
**Release** to see the current image again.

It is deliberately *hold*, not click:

- It is **view-only and momentary**. It never edits the photo, never adds an
  undo step, and never persists — so the moment you let go, you're back to your
  real edit.
- Because nothing is stored, there's no way for the Develop view to disagree
  with your thumbnails or your exports. What you export is always your full edit.

## Notes

- Holding the eye on **Crop** or **Transform** temporarily hides that panel's
  interactive overlay handles so they don't float over the re-framed preview.
- Preview-off for an **extension** panel resets that extension's GPU stage(s) to
  their neutral defaults. If one extension owns several panels, holding any one
  of them previews all of that extension's stages off (the panel↔stage link
  isn't exposed to do anything finer).
- On a **tone mapper's** panel, such as 3D Colorimetric Film, holding the eye
  shows the photo with the Built-in tone mapper in its place. That isn't the
  photo before your edit, and on a RAW it can look brighter and harder than
  the film look, so the eye's tooltip says which tone mapper you're seeing
  (Safelight 3.2.11 or later).

## Languages

From 1.3.0, on Safelight 3.2.11 or newer, the eye's tooltip follows
Safelight's language: English, French, German, Simplified Chinese and
Traditional Chinese. The translations are in `locales/`, keyed by the English
text.

## Requirements

Safelight 3.2.11 or later (panel header accessories, per-panel preview-off,
the kit's header icon button and the extension's translations).

## Licence

MIT — see [LICENSE](LICENSE).
