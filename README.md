# RailTrace

[Open the app](https://railtrace-bench.vercel.app)

RailTrace is a browser-based laptop troubleshooting workspace. Open a compatible boardview to inspect pins and electrical connections, or mark verified points on a photo or blank grid. Each repair case has its own notes, measurements and backup.

## Run locally

Open `dist/index.html` directly in a modern browser, or serve it from localhost.

```sh
python3 build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost](http://127.0.0.1:8000). The build script uses the Python standard library. Run `node --test tests/import.test.cjs` with Node.js 22 or newer to check the importer. Commit the regenerated HTML with source changes.

## Board data

- Supports compatible unencrypted two-stream FZ files, matching plain text exports, and CSV or TSV pin tables. The Supported formats dialog includes a sample table.
- The ASUS X442UQ Rev 2.0 profile activates for a matching file fingerprint. Supply your own boardview. No vendor board files are bundled.
- Dashed lines show shared nets or manually verified connections. Physical copper routing is unknown.
- Repair cases use browser storage. Export a private case backup before clearing site data or switching devices. Backups can contain board files and photos.

## Measurements

The app records readings from a separate multimeter. Disconnect all power and verify zero volts before resistance testing. A low in-circuit reading alone cannot identify a failed component.
