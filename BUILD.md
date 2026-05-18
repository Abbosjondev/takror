# Takror Build

## Windows (NSIS)
```powershell
npm run build:win
```
The installer will be produced under `release/`.

## Linux (AppImage + deb)
```bash
npm run build:linux
```
Artifacts will be produced under `release/`.

## Notes
- Run builds from a clean working tree.
- Ensure native module toolchains are installed for `better-sqlite3`.
