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
npm run build   # → dist/ for Netlify
```

## License

MIT


## v1.3.0 – Fabrication check sheet

- Added a Fabrication Check action to the top toolbar for flashing profiles.
- Reviews profile dimensions against the application's existing practical bend/flange limits.
- Summarises blank width (girth), fold count, material thickness and run length.
- Estimates quantity-based mass and indicative material/process cost using the current material preset and default rates.
- Provides a printable check sheet for workshop review.

The check sheet is a planning aid only. Confirm machine capacity, material data, bend allowances, pricing and job-specific requirements before manufacture. The existing design calculations and presets have not been independently certified.


