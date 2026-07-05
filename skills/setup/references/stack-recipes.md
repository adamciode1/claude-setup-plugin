# Stack recipes — gate commands per detected toolchain

Used by Phase 2 (curation) and Phase 4 (generation). Only emit entries whose tool is
actually detected (evidence required); `{file}` is substituted by the quality-gate at runtime.
`formatFile` MUST contain `{file}` or it will be ignored by design.

| Stack (signal) | commands.formatFile | gates.formatExtensions | commands.lint |
|---|---|---|---|
| Node + prettier (`prettier` in devDependencies or config file) | `npx prettier --write {file}` | [".js",".jsx",".ts",".tsx",".json",".css",".md"] | `npx eslint .` if eslint config present |
| Python + ruff (`ruff` in pyproject/requirements) | `ruff format {file}` | [".py"] | `ruff check .` |
| Python + black (black present, no ruff) | `black {file}` | [".py"] | — |
| Go (go.mod) | `gofmt -w {file}` | [".go"] | `go vet ./...` |
| Rust (Cargo.toml) | `rustfmt {file}` | [".rs"] | `cargo clippy --no-deps -q` if clippy installed |
| .NET (*.csproj/*.sln) | — (dotnet format is solution-wide; leave formatOnEdit false) | — | — |
| Generic / none detected | — (formatOnEdit false) | — | — |

Gate defaults by preset (Phase 2 Quality-gates bundle):
- `formatOnEdit`: true when a formatter row matched, else false.
- `doneGate`: true for `standard`/`max` presets WHEN the test baseline verified green in
  Phase 5; always false for `minimal` and for red baselines (spec §9.2).
- `testOnEdit`: stays false in M2 (reserved; the runtime ignores it).
