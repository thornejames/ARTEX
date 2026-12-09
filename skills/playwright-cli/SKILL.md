---
name: playwright-cli
description: "Use for authorized browser-assisted assessment of approved web applications, including UI inspection, navigation, accessibility snapshots, client-side behavior, request review, controlled form validation, screenshots and reproducible evidence. Enforces ARTEX scope, egress, mutation approval, session isolation and sensitive-artifact controls."
allowed-tools: Bash(playwright-cli:*)
---

# Controlled Browser Assessment with playwright-cli

Use `playwright-cli` to inspect and validate an approved web application through an isolated browser session. Begin with observation-only actions and introduce state-changing interactions only when the operator has approved the exact workflow.

ARTEX scope, target, egress, evidence and approval controls remain authoritative. Browser navigation, redirects, frames, API calls, downloads and links do not expand scope.

## Required safety gate

Before opening a page, establish:

- the approved scheme, hostname, port and path boundary;
- any separately approved origins used by the application;
- the task-provided ARTEX egress proxy or controlled browser route;
- whether authentication is authorized and how credentials will be supplied;
- whether form submission, uploads, downloads or other mutations are approved;
- the evidence directory and retention requirements;
- production sensitivity, rate limits and stop conditions.

If a destination is blocked by ARTEX, record the blocker. Never bypass the target gate, egress proxy, TLS policy or browser isolation.

## Default operating mode

Use these defaults unless the task explicitly authorizes otherwise:

| Control | Default |
|---|---|
| Session | New named, in-memory session |
| Navigation | Approved origins only |
| Interaction | Observation and navigation only |
| Form submission | Blocked |
| Upload or download | Blocked |
| Persistent profile | Blocked |
| Browser attachment or CDP | Blocked |
| Cookie or storage export | Blocked |
| Arbitrary `eval` or `run-code` | Blocked |
| Tracing or video | Off |
| Screenshots | Capture only when needed and redact before reporting |
| Runtime installation | Prohibited inside a task |

Do not use `npm install`, `npx` downloads or browser downloads during an assessment. Use the versions baked into the ARTEX worker. If `playwright-cli` is unavailable, report the environment gap.

## Action classification

### Low-impact actions

Normally safe after scope and egress validation:

- open an approved URL;
- capture an accessibility snapshot;
- read visible text, titles and non-secret attributes;
- inspect console errors and request metadata;
- resize the viewport or use an approved device profile;
- follow clearly non-mutating navigation links;
- take a narrowly scoped screenshot.

### Actions requiring explicit approval

Obtain approval for the precise action and expected effect before:

- submitting any form;
- clicking Save, Delete, Purchase, Send, Invite, Publish, Approve or similar controls;
- accepting a confirmation dialog;
- changing account, tenant or administrative settings;
- uploading or downloading files;
- triggering exports, reports, emails, notifications or background jobs;
- granting browser permissions;
- loading or saving authentication state;
- using persistent profiles, attached browsers or CDP;
- recording traces or video;
- running custom JavaScript or Playwright code;
- testing workflows that create, update or delete server-side data.

Use designated test records and reversible actions. Record cleanup.

## Workflow

### 1. Validate the target

Resolve the supplied URL against registered Task Scope. Treat every new origin, redirect, frame and popup as a separate destination requiring approval.

Do not use public demonstration domains as live targets during an engagement. Commands below use `<approved-url>` and `<approved-origin>` placeholders.

### 2. Confirm the worker tool

```bash
command -v playwright-cli
playwright-cli --version
```

The ARTEX Dockerfile pins the bundled CLI to `@playwright/cli@0.1.25`. Do not install or upgrade the CLI during the task.

### 3. Start an isolated session

Use a unique task-local name and an in-memory profile:

```bash
playwright-cli -s=<task-session> open <approved-url> --browser=chromium
playwright-cli -s=<task-session> snapshot --depth=4
```

Do not use `--persistent`, `--profile`, `attach` or `--cdp` unless the operator explicitly authorizes the resulting access to stored browser data.

### 4. Inspect before interacting

Prefer snapshots and targeted searches:

```bash
playwright-cli -s=<task-session> snapshot --depth=4
playwright-cli -s=<task-session> find "Sign in"
playwright-cli -s=<task-session> find --regex "/error|warning|denied/i"
```

Before each click, identify whether the element navigates, mutates state, opens a third-party origin or triggers a download.

### 5. Use controlled navigation

For a non-mutating link on an approved origin:

```bash
playwright-cli -s=<task-session> click <element-ref>
playwright-cli -s=<task-session> snapshot --depth=4
```

After navigation, confirm the resulting URL remains approved. Stop on an unexpected redirect, popup or frame origin.

### 6. Review browser signals

Use metadata for triage:

```bash
playwright-cli -s=<task-session> console warning
playwright-cli -s=<task-session> requests
playwright-cli -s=<task-session> request <request-number>
```

Request details, console output and snapshots can contain tokens, personal data and application secrets. Do not copy raw secrets into chat, commands or reports. Record redacted evidence.

### 7. Validate an approved form workflow

Only after explicit approval:

1. Confirm the designated test account and test record.
2. Snapshot the page before interaction.
3. Fill non-secret values directly.
4. Supply credentials through the approved secret mechanism, not command history.
5. Verify the exact submit control and expected server-side effect.
6. Submit once.
7. Capture the minimum evidence needed.
8. Confirm and record cleanup.

Never place real passwords, tokens, cookies or API keys in example commands.

### 8. Capture evidence minimally

Prefer a focused snapshot or screenshot over a full trace.

```bash
playwright-cli -s=<task-session> snapshot <element-ref> --filename=<workspace>/evidence/component.yaml
playwright-cli -s=<task-session> screenshot <element-ref> --filename=<workspace>/evidence/component.png
```

Store artifacts only in the task workspace. Review and redact usernames, email addresses, tokens, personal information and unrelated tenant data before reporting.

Tracing and video are exceptional because they can retain DOM content, headers, bodies, credentials and every typed value. Read the relevant reference and obtain approval first.

### 9. Close and clean up

```bash
playwright-cli -s=<task-session> close
playwright-cli list
```

Delete task-local sensitive artifacts after evidence has been safely retained or redacted. Do not use `kill-all` or broad deletion commands when other task sessions may exist.

## Authentication and browser state

Use only operator-supplied credentials or state for an approved account. Do not enumerate, print, pipe or export cookies, tokens, localStorage, sessionStorage or IndexedDB merely because the CLI exposes those commands.

If state reuse is explicitly approved:

- keep it within the task workspace;
- set restrictive file permissions;
- never commit it;
- never place secret values in shell variables or command history;
- load it only into the matching approved origin and account;
- delete it after the task.

Read [references/storage-state.md](references/storage-state.md) before handling browser state.

## Request interception

Use local mocks to prevent unnecessary traffic or to reproduce a client-side state. Do not use interception to forge authorization evidence or claim server-side impact.

Never forward intercepted mutation requests. A real-response fetch is permitted only for an approved-origin GET or HEAD request after egress has been confirmed.

Read [references/request-mocking.md](references/request-mocking.md) before configuring routes.

## Custom code

Use built-in commands first. `eval` and `run-code` expand capability and can issue network requests, mutate the page, access browser storage or write artifacts.

Before using custom code:

1. Write the complete function to a task-local file.
2. Review every navigation, request, click, storage operation and file path.
3. Confirm all destinations are approved.
4. Confirm it cannot submit, upload, download or mutate without authorization.
5. Run it once in a named isolated session.
6. retain the reviewed source with the evidence.

Read [references/running-code.md](references/running-code.md).

## Finding standard

Browser behavior is evidence only when it is reproducible and supports the claimed condition. Distinguish:

- visible UI behavior;
- client-side controls;
- observed HTTP behavior;
- confirmed server-side authorization;
- potential impact that was not exercised;
- testing limitations.

A hidden control, modified local response or client-side feature flag does not prove server-side access.

## Stop conditions

Stop and inform the operator when:

- navigation leaves approved scope;
- ARTEX blocks the destination;
- an action may alter or delete production data;
- a control may send email, notify users, publish content or trigger billing;
- credentials or session material appear unexpectedly;
- third-party identity, payment or support systems become involved;
- the application becomes unstable or abnormal latency appears;
- evidence capture would collect excessive personal or tenant data;
- cleanup cannot be confirmed.

## References

Load only the reference needed for the task:

- [Playwright tests](references/playwright-tests.md)
- [Request mocking](references/request-mocking.md)
- [Controlled custom code](references/running-code.md)
- [Session management](references/session-management.md)
- [Storage state](references/storage-state.md)
- [Test generation](references/test-generation.md)
- [Tracing](references/tracing.md)
- [Video recording](references/video-recording.md)
- [Element attributes](references/element-attributes.md)
