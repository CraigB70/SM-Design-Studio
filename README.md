# SheetMetal CAD v1.4

Browser tool for **flashings / trims** (primary) and **tile / shingle panels**.

## Workflow

**Draw → Spec → Check → Output**

| Product | Focus |
|---------|--------|
| **Flashing** | Profiles, hems, BA/BD, girth, DXF, jobs, cost |
| **Tile** | Module size, steps, interlocks, layout coverage |

## Flashing notes

- Leg lengths: flange (to tangent) or outside dimensions  
- Squash fold = **2 folds** and adds its length to girth  
- Girth = legs + hems + bend allowance  
- 3D: Short sample (200 mm) or full run  

## Run

```bash
npm install
npm run dev
npm run build   # creates dist/ for deployment
```

## Deploy to GitHub Pages

In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. The workflow builds the Vite app and deploys `dist/` whenever `main` is updated.

## License

MIT


## v1.3.0 – Fabrication check sheet

- Added a Fabrication Check action to the top toolbar for flashing profiles.
- Reviews profile dimensions against the application's existing practical bend/flange limits.
- Summarises blank width (girth), fold count, material thickness and run length.
- Estimates quantity-based mass and indicative material/process cost using the current material preset and default rates.
- Provides a printable check sheet for workshop review.

The check sheet is a planning aid only. Confirm machine capacity, material data, bend allowances, pricing and job-specific requirements before manufacture. The existing design calculations and presets have not been independently certified.


## Version 1.4.0 — Rainwater Goods Designer

Adds a Rainwater Goods Designer panel for preliminary box-gutter, sump and rainhead sizing. Enter nominal dimensions, quantity and sheet thickness to produce an indicative developed-width, sheet-area and mass summary, with CSV export. The panel includes a conceptual section preview.

**Engineering limitation:** this tool is an early-stage estimating aid only. It does not validate hydraulic capacity, falls, structural support, bracket spacing, seam/corner/end details, bend allowances or fabrication tolerances. Verify all dimensions and design requirements before manufacture or installation.

## Version 1.5.0 — Tapered Sump & External Bracket Concepts

Extends the Rainwater Goods Designer with two additional product concepts:

- **Tapered sump:** top width, top depth, height and square-outlet input, with an indicative four-panel hopper development estimate.
- **External bracket:** support width, leg depth, fixing flange, fold allowance estimate, strip length and quantity inputs, with an indicative strip blank and material estimate.
- The CSV schedule now includes the calculation basis and product-specific limitations.

**Engineering limitation:** these additions are concept estimators, not validated fabrication patterns or structural designs. Tapered sump estimates assume a simplified four-sided hopper with equal outlet reduction in both directions. Bracket estimates do not assess load capacity, fixing design, stiffeners, hole placement, fold radii or support spacing. Verify geometry and engineering requirements before manufacture or installation.


## Version 1.6.0 — 2D Flat Pattern Studio

This release adds a toolbar-accessible Flat Pattern Studio for open box-gutter blanks and custom straight-leg profiles. Enter leg dimensions, material thickness, inside bend radius, K-factor, pattern length and quantity. The tool calculates an indicative developed width using a 90-degree bend allowance for each transition and exports a DXF (cut perimeter and fold guide lines) or SVG preview.

**Important:** Dimensions are interpreted as straight tangent lengths. This is a layout aid, not a validated fabrication pattern or press-brake program. Verify bend data, tooling, corner reliefs, seams, grain direction and final dimensions with the actual material and machine before production.

## Version 1.9.0 — Sheet Nesting Studio

Open the new stacked-sheets icon in the top toolbar to create a preliminary rectangular blank layout. Set stock sheet size, thickness, edge margin and part spacing; add blank sizes and quantities; allow 90° rotation where suitable; then export a DXF layout or CSV parts list. The nesting method is a shelf-packing estimate, not an optimisation engine. Review the release notes and validate every layout before cutting.
