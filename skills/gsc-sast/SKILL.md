---
name: gsc-sast
description: "Run scoped SAST, dependency and secret scans on approved code with the GSC MCP. Review a repository or diff, validate candidate findings against the scanned revision, and record reproducible evidence."
---

# GSC source scanning

Use GSC on operator-supplied source, dependency manifests or build artifacts covered by registered Task Scope. Discovery of a public repository, exposed source or a source map does not authorize its acquisition or disclosure to a scanner. Apply the third-party code review skill when acquiring tooling.

## Prepare the scanner and input

Use the operator-configured GSC MCP endpoint (Streamable HTTP, normally `/mcp`). Check that the project permits this processing location and its retention policy. Keep the bearer token in the configured credential store. Use the approved ARTEX egress route for remote access and authenticated TLS for network transport. The scanner has its own filesystem and network policy. Confirm its access is limited to the designated input, state store and approved destinations.

For operator deployment, use a verified image pinned by digest, a read-only mount of the approved source, explicit `GSC_ALLOWED_ROOTS`, and project-isolated writable state at `/app/.hermes/state`. A path in the ARTEX worker can have a different name in the scanner. Confirm the mapping. Never mount the host Docker socket, enable host PoC execution or relax sandbox controls to complete a task. Deployment and changes to privileges or external services require explicit operator approval.

## Run a scoped scan

1. Identify the approved snapshot and path as seen by the scanner. For Git input, record the revision and inspect worktree status. A dirty tree needs a snapshot identifier that accounts for uncommitted input. For a supplied archive, record its digest.
2. Read the installed MCP tool schemas. For a whole authorized repository, call `mcp__gsc__scan_repo` with its scanner-side `repo_path`. For a change review, use `mcp__gsc__scan_diff` and verify the base revision and changed paths. If the available tool cannot represent the approved boundary, stop before submitting source.
3. Run the scoped scan under existing authorization when the registered technique, source, processing destination and persistence of scan results are covered. Apply the task rate budget. Stop on unexpected paths, network destinations, scope denials or resource impact.
4. Use `mcp__gsc__list_detectors` for detector coverage and `mcp__gsc__get_finding` for details tied to this scan. Use `mcp__gsc__list_findings` only where the store or query isolates authorized records. A cached result may refer to a different revision.

For a clean Git checkout, these worker commands identify the input and show the paths changed since the review base. Run them from the approved repository root and replace the base placeholder with the approved commit. Compare these paths with the scanner's reported coverage.

```sh
git rev-parse --verify HEAD
git status --porcelain=v1 --untracked-files=all
git diff --no-ext-diff --name-status '<approved-base-commit>...HEAD' --
```

## Validate and report

- Inspect the cited source at the recorded revision. Check whether the path is reachable, whether a guard already applies, and whether a flagged dependency is actually used. For a secret detector, record a redacted location and notify the operator. Leave the credential unused.
- For a plausible control gap, run the smallest applicable existing regression test with synthetic inputs in an isolated worker. Record the expected behavior, actual result and a negative or fixed control. Review any third-party test code before execution. Obtain explicit approval before state-changing, privileged, disruptive or externally visible effects. Verify cleanup after approved changes.
- Static scans can write findings to SQLite. GSC verification tools can execute code. Treat a failed or unavailable verifier as untested. A sandbox result describes that fixture and revision. Keep scanner alerts, code-confirmed defects and observed deployed impact distinct.
- Record the authorized path, snapshot or revision, diff base when applicable, scanner version and detector ID when available, location, test evidence and coverage limits. Report zero hits with the scanned scope and detector coverage. Follow the [ARTEX evidence guide](../../docs/vulnerability-traffic-evidence.md) for traffic-backed claims.
