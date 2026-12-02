# Changelog

## 0.8.0

- Find a placement on the map from its search result, including after a staged move.
- Go directly to a surface tile by entering X and Z.
- Discover installed game data on Windows Steam and import footprints directly from a local `Core.zip`.
- Reuse confirmed footprints per map version and flag archives that have changed.

## 0.7.0

- Inspect overlapping placements in the Tile tab and select any object that covers the tile.
- Import local game object definitions to display multi-tile footprints and interaction cells.
- Toggle surface roads, rivers, terrain, standing water and object traversal markers in the map preview.
- Dock the Inspector in the active layout or float it at its previous size and position. Both modes keep the active tab and selection.
- Move objects using their footprints and stage multiple edits before saving a copy. Editing is supported for map formats 0.80.47 and 0.82.08.
- Keep objects visible at the edges of wide and tall map previews.

The traversal overlay uses object definitions. It does not calculate hero paths, and asymmetric mirrored footprints still need validation.

## 0.6.5

First public release with map preview, searchable placements, comparison, bulk removal and staged placement editing.
