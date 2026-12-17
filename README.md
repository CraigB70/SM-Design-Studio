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


