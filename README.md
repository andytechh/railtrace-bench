# RailTrace V3

[Open the app](https://railtrace-v3.vercel.app)

RailTrace is a browser-based laptop troubleshooting workspace. Open a compatible boardview to inspect pins and electrical connections, or mark verified points on a photo or blank grid. Each repair case has its own notes, measurements and backup.

## Walk through a repair

1. Start a case for one laptop and record the symptom you are investigating.
2. Open a supported boardview, or use a board photo or blank grid if you have no board file.
3. Select a pin to inspect its connections. On a photo or grid, mark only points you have verified. A shared net describes electrical connectivity, not the physical route of a copper trace.
4. Save measurements and notes with the case. Export a backup before moving to another device or clearing browser data.

## Run locally

Open `dist/index.html` directly in a modern browser, or serve it from localhost.

```sh
python3 build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost](http://127.0.0.1:8000). The build script uses the Python standard library. Run `node --test tests/*.test.cjs` with Node.js 22 or newer to check the importers, diagnostics, references and search. Commit the regenerated HTML with source changes.

## Board data

- Supports compatible unencrypted two-stream FZ files, matching plain text exports, KiCad text boards with named pads, and CSV or TSV pin tables. The Supported formats dialog includes a sample table.
- The ASUS X442UQ Rev 2.0 profile activates for a matching file fingerprint. Supply your own boardview. No vendor board files are bundled.
- Dashed lines show shared nets or manually verified connections. Physical copper routing is unknown.
- Repair cases use browser storage. Export a private case backup before clearing site data or switching devices. Backups can contain board files and photos.

## Measurements

The app records readings from a separate multimeter. Disconnect all power and verify zero volts before resistance testing. A low in-circuit reading alone cannot identify a failed component.

## V3 workflow

1. Search by PCB code and revision. Compare results with the physical board. The local catalog links to a few external listings and open projects. Online lookup is optional. The Vercel function in `api/boards.js` sends the search text to Enginerys and returns listing metadata. Availability, compatibility, licenses and download conditions vary. A local static server provides only the built-in index and external links.
2. Import a supported file or mark verified points in a manual case. The probe illustration follows the selected supply and a labeled GND point. Check physical accessibility and alignment before using a meter.
3. Open Analyze to review repeated readings and compare against working-board samples matching board ID, revision and point. The library starts empty. Use the case notes dialog to edit identification for older manual cases.
4. Optional local AI summaries and photo observations require a compatible browser Prompt API and device model. The browser may offer a model download. Verify all observations independently. The measurement review works without AI.
5. Save a solution or reference in Repair library. Review the fields before sharing. A link encodes a single entry in its URL fragment. Anyone with the link can read it. A JSON file carries the same entry. Neither includes the original case, board file or photos. Recipients review entries before saving locally. There is no central public database.

## Deployment

Vercel project `railtrace-v3` is connected to `andytechh/railtrace-bench`. Pushes to `main` build production from source using `vercel.json`. Use separate branches for previews. Run the tests and regenerate the offline build before pushing.

Cases are local to each browser and site. To move a case, open the [original site](https://railtrace-bench.vercel.app) in the browser that saved it, export the private backup, and use **Restore case** on the V3 site. Keep your backup until you check the restored case. Transfer individual library entries separately via JSON.
