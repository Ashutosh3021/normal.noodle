---
name: awesome-design-md
description: >-
  Reference library of 134 DESIGN.md files extracted from real brand design systems
  (Notion, Spotify, Apple, Airbnb, Figma and more). Use it to pick a visual direction,
  borrow a brand's design language, or hand a DESIGN.md to another design skill.
  Not a standalone generator. This skill holds the reference files; use web-design or
  design-taste-frontend to produce the spec and the code.
---

# Awesome DESIGN.md

A bundle of ready-made `DESIGN.md` design system documents, one folder per brand.
Source: https://github.com/voltagent/awesome-design-md (MIT).

## How to use

1. List the available brands: see `design-md/` (one folder per brand, each with `DESIGN.md`).
2. Pick the closest reference for the user's brief. Common picks for the travel diary app:
   - `notion` — warm minimalism, serif headings, soft surfaces
   - `basecamp` — document-like pages, yellow marker highlights, paper feel
   - `arc` — handwritten signature, soft serif
   - `stitch`-style warm paper looks: `claude`, `anthropic`, `oura`, `stripe`, `svelte`, `linear.app`
   - Retro / zine: `dell-1996`, `nintendo-2001`
3. Read `design-md/<brand>/DESIGN.md`. It has 9 sections: theme, colors, typography, components, layout, depth, do's and don'ts, responsive behavior, agent prompt guide.
4. Do not copy a brand identity one-to-one. Take the tokens (palette roles, type pairing, spacing, component rules) and adapt them to the user's product and name.
5. When a `DESIGN.md` needs to be written for this project, follow the `web-design` skill (spec first, then code). Keep the project's `DESIGN.md` in the project root.

## Notes

- Every `DESIGN.md` is plain markdown. Read it directly with a file read.
- The `README.md` in this folder lists every brand with a one-line description.
- The license (MIT) is in `LICENSE`. Credit the source collection when a large part is copied.
