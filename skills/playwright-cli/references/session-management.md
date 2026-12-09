# Isolated Browser Session Management

Use one uniquely named, in-memory browser session per task workflow.

## Default session model

```bash
playwright-cli -s=<task-session> open <approved-url> --browser=chromium
playwright-cli -s=<task-session> snapshot --depth=4
playwright-cli -s=<task-session> close
```

Named sessions separate cookies, storage, cache, history and tabs. They do not expand scope and do not make concurrent mutations safe.

## Naming

Use a task-local, non-sensitive name such as:

```text
engagement-purpose-random
```

Do not put client credentials, usernames, tokens or finding details in the session name.

## Concurrency

Default to one browser session at a time. Multiple sessions can increase traffic, create race conditions and mix evidence.

Use concurrency only when:

- the operator approved it;
- each session has a distinct purpose;
- rate and account limits are known;
- sessions cannot modify shared records;
- evidence paths are separate.

Do not run authenticated or state-changing scenarios concurrently unless explicitly designed and approved.

## Persistent profiles

Persistent profiles retain cookies, tokens, history, cache and application data. They are blocked by default.

Do not use `--persistent` or `--profile` for routine assessment. If explicitly approved:

- create a new task-local directory with mode 0700;
- never point to a person's existing browser profile;
- keep it inside the task workspace;
- record the account and approved origin;
- remove it according to the retention plan.

## Browser attachment and CDP

`attach`, `--cdp` and browser extensions can expose every open tab, cookie and authenticated application in an existing browser.

Do not attach to a personal, operator or client browser by default. Attachment requires explicit approval, confirmation that the browser is dedicated to the engagement and verification of the CDP endpoint.

Never expose a CDP endpoint beyond the intended local or protected management boundary.

## Session commands

List sessions before cleanup:

```bash
playwright-cli list
```

Close only the exact task session:

```bash
playwright-cli -s=<task-session> close
```

Avoid `close-all`, `kill-all` and broad `delete-data` commands because other workflows may be active.

## State and artifacts

A browser session may create snapshots, screenshots, downloads, traces, videos and storage files. Store approved artifacts in the task workspace, restrict access and redact before reporting.

Read [storage-state.md](storage-state.md), [tracing.md](tracing.md) and [video-recording.md](video-recording.md) before retaining sensitive state.

## Stop conditions

Stop the affected session when:

- navigation leaves an approved origin;
- an unexpected account or tenant appears;
- a popup, download or permission prompt occurs;
- a state-changing action was not approved;
- the target becomes unstable;
- sessions or evidence can no longer be reliably distinguished.

Record the final URL, close the exact session and report the blocker.
