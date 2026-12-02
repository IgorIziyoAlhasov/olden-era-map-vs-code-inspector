# Olden Era Map Inspector

A VS Code inspector and placement editor for Heroes of Might & Magic: Olden Era maps.
Inspect searchable placements, object details, scenario settings, and a 2D surface preview. This is an independent community tool. VS Code 1.100 or newer is required.

## Releases

[Download the first public release, v0.6.5](https://github.com/IgorIziyoAlhasov/olden-era-map-vs-code-inspector/raw/main/downloads/olden-era-map-inspector-0.6.5.vsix).

See the [changelog](CHANGELOG.md) for recent changes. The current source
supports staged placement edits for formats 0.80.47 and 0.82.08.
**Save edited copy** writes a new file.

## Install and open a map

1. In the VS Code Command Palette, choose **Extensions: Install from VSIX...**
   and select the included VSIX.
2. Right-click a map in Explorer and select **Open Olden Era Map**. You can
   also run that command from the Command Palette and choose a file.
3. To switch editors, use **Reopen Editor With... → Olden Era Map Inspector**.

## Layouts and selection

Use the **Layout** dropdown to switch between Adventure Atlas, Cartographer’s Table,
Guild Ledger, Arcane Workbench, and Wayfarer’s Archive. The extension remembers your
choice. In narrow editor groups, use **2D preview** to switch between the list and map.

Click a row to inspect it. Ctrl+click (Cmd+click on macOS) or use the checkboxes
to toggle individual selections. Compare two to four objects with the same type SID.
Category filtering and map glyphs use recognizable SIDs, with unmatched types under
Other. On dense or zoomed-out views the map uses compact markers.

## 2D preview

Open **Objects → 2D preview**. Drag or use the arrow keys to pan, use the
toolbar to zoom or fit, and click a tile to inspect its data and overlapping objects.
Use **Dock** and **Float** in the Inspector title bar to switch between the
classic position for your layout and a movable window. Search and type filters
apply to object markers. Use the compass in a result row to find the placement
on the map, including its staged position. Enter X and Z in **Go to Tile** to
inspect any surface tile. X increases rightward and Z upward.

Use the preview toolbar to toggle Terrain, Rivers, Roads and Object Traversal.
For additional footprints and traversal markers, choose **Use installed game data…**
when the extension detects a Windows Steam installation. Confirm the game data
version matches the map. The extension reads `Core.zip` directly and caches the
catalogue locally for that version. If Steam replaces the archive, reopen the
map and confirm the updated archive before using it.

**Import footprint catalogue…** also accepts a local `Core.zip`, the game
installation folder, or the extracted `DB/map/objects` folder. Use this option
for older map versions when you have matching local data. Footprint import
works offline. The VSIX contains the importer and built-in verified footprints.

## Development

Use Node.js 24 LTS. Open this project folder in VS Code, run `npm ci`, then
press F5 to launch the Extension Development Host. Run `npm run package`
to rebuild the VSIX.

```powershell
node .\src\inspect.js "C:\Maps\Dia.Rush.RS.map" 2688
$env:OLDEN_ERA_FIXTURES = 'C:\Maps'
npm test
```

The fixture tests use the exact Phase 0 files. They skip when the environment
variable is unset. Source documentation is in the docs folder.

Set `OLDEN_ERA_PREVIEW_FIXTURES` to the folder containing `empty.96x64(1).map` to run the editor-coordinate regression.

## Licensing and credits

The project source code is available under the [MIT License](LICENSE).
See [Licensing and credits](LICENSE-NOTICE.md) for upstream references and third-party materials.

Contributions are welcome. Open a [GitHub issue](https://github.com/IgorIziyoAlhasov/olden-era-map-vs-code-inspector/issues)
to report a problem or discuss a change, or send a pull request. See
[AGENTS.md](AGENTS.md) for development and test guidance.
