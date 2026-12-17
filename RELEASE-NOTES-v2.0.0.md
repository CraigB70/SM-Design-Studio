# SheetMetal CAD v2.0.0 — Professional Design Studio

## New in this release
- Added a Professional Design Studio entry in the main toolbar.
- Added searchable and category-filtered starter profile library using the application's existing preset definitions.
- Added quick load of selected profile presets into the active flashing editor.
- Added current profile summary and one-click launch of the existing 3D viewport.
- Added save-current-profile shortcut to the existing on-device profile library.
- Added editable project JSON export and validated JSON project import.
- Existing drawing, rainwater, fittings, flat pattern, nesting, undo/redo, 2D and 3D tools remain in place.

## Project file format
The `.smcad.json` export contains the current profile object, format identifier, version and export timestamp. Import validates core profile fields and regenerates segment IDs before loading.

## Important limitations
- 3D inspection uses the existing Three.js viewport and is not a new solid-model kernel.
- Starter profile dimensions are editable examples, not certified construction details.
- Project JSON is a single-profile interchange file; it is not a full job archive or cloud-sync package.
- Fabrication calculations and exported patterns must be checked against actual material, tooling, bend deductions, seams, reliefs and workshop test pieces before production.
- A production build must be run in an environment with dependencies installed before deployment.
