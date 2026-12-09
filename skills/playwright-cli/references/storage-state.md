# Protected Browser State

Browser state can contain live session cookies, refresh tokens, anti-CSRF values, account identifiers and tenant data. Handle it as credential material.

## Default rule

Do not list, print, pipe, export, modify or reuse cookies, localStorage, sessionStorage or IndexedDB during routine browser inspection.

Use an in-memory browser session. Obtain explicit authorization before saving or loading state.

## Approved state reuse

State reuse is acceptable only when:

- the operator supplied the account or state;
- the account and origin are in scope;
- the workflow requires authentication;
- the state is stored only in the task workspace;
- the file is never committed or copied into chat;
- cleanup is planned.

Prepare a protected location:

```bash
install -d -m 0700 <workspace>/browser-state
umask 077
```

Save only when approved:

```bash
playwright-cli -s=<task-session> state-save <workspace>/browser-state/state.json
chmod 0600 <workspace>/browser-state/state.json
```

Load only into the matching approved task and account:

```bash
playwright-cli -s=<task-session> state-load <workspace>/browser-state/state.json
playwright-cli -s=<task-session> open <approved-url> --browser=chromium
```

Confirm the resulting URL and account context before testing.

## Prohibited handling

Do not:

- run broad cookie or storage listings without a defined need;
- assign cookie or token values to shell variables;
- include credentials directly in CLI arguments or examples;
- persist a real user profile;
- reuse state across clients, tenants or engagements;
- copy a state file into evidence or a report;
- inject a forged privileged session and claim server-side compromise;
- delete browser databases or clear state on a real user profile.

If a specific storage key must be inspected, record only its name, origin and security relevance. Redact the value.

## Operator-supplied credentials

Use the approved secret-delivery mechanism. Avoid command history and generated test output. Never place a real password in a Playwright test, shell command, snapshot, trace or video.

## Cleanup

After approved evidence has been retained:

```bash
playwright-cli -s=<task-session> close
find <workspace>/browser-state -type f -maxdepth 1 -print
```

Resolve the exact task-local files before deletion. Do not use broad recursive cleanup paths. Record that state was removed according to the engagement retention policy.

## Evidence

For authentication-related findings, retain redacted evidence showing:

- the approved account role;
- the relevant origin;
- the observed behavior;
- whether state was supplied, saved or loaded;
- prerequisites and limitations.

Do not retain reusable session material.
