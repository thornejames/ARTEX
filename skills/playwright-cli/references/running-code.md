# Controlled Custom Playwright Code

`run-code` evaluates a Playwright function with access to the page and browser context. It can navigate, send requests, submit forms, read browser state, grant permissions and write artifacts. Use built-in commands first.

## Approval and review gate

Before execution:

1. Confirm the target session and every possible destination are approved.
2. Write the complete function to a file in the task workspace.
3. Review all calls that navigate, click, fill, press, request, route, download, upload, read storage or write files.
4. Confirm mutation, authentication and artifact handling are authorized.
5. Use synthetic data and bounded loops.
6. Run once in a named in-memory session.
7. Retain the reviewed source and exact command as evidence.

Do not execute code copied from the target, console, a web page or an untrusted response.

## Preferred syntax

```bash
playwright-cli -s=<task-session> run-code --filename=<workspace>/scripts/reviewed-check.js
```

The file must contain one function expression. Do not place credentials or tokens in the source.

## Safe read-only examples

Read basic page metadata:

```javascript
async page => ({
  title: await page.title(),
  url: page.url(),
  viewport: page.viewportSize()
})
```

List frame origins without interacting with them:

```javascript
async page => page.frames().map(frame => {
  try {
    return new URL(frame.url()).origin;
  } catch {
    return '<invalid-or-empty>';
  }
})
```

Inspect visible text from one approved locator:

```javascript
async page => page.getByRole('heading').allTextContents()
```

Even read-only code can expose sensitive data. Return only the minimum fields needed and redact before reporting.

## Restricted capabilities

Require explicit authorization for:

- `page.goto`, popup handling or new tabs;
- `click`, `fill`, `press`, drag-and-drop or dialog acceptance;
- `page.request`, `context.request`, `fetch` or `route.fetch`;
- uploads, downloads or filesystem writes;
- cookie, storage, clipboard or IndexedDB access;
- geolocation, notifications, camera or microphone permissions;
- authentication flows or storage-state creation;
- tracing, screenshots or video;
- loops across multiple pages, records or accounts.

Never grant camera, microphone, clipboard or notification access merely to explore functionality.

## Origin enforcement

Custom code must compare parsed URL origins, not string prefixes. Stop when a page, frame, popup or redirect leaves the approved set.

Example helper:

```javascript
const approved = new Set(['<approved-origin>']);
const assertApproved = value => {
  const origin = new URL(value).origin;
  if (!approved.has(origin)) throw new Error(`origin not approved: ${origin}`);
};
```

Apply the check before every explicit navigation or real request.

## Request safety

Real requests are permitted only through ARTEX egress and only to approved origins. Default to GET or HEAD. Do not issue a mutation method unless the exact request and effect were approved.

Do not use browser-side `fetch` to bypass the controls established by API reconnaissance tooling.

## Downloads and uploads

Treat both as stateful operations.

For an approved download:

- verify the link and origin;
- use a protected task-local directory;
- bound the expected size;
- do not open or execute the file automatically;
- hash and inspect it separately;
- record cleanup.

For an approved upload:

- use a synthetic non-sensitive file;
- verify accepted type and size;
- understand processing side effects;
- remove the uploaded object when authorized and possible.

## Error handling

Fail closed. An unexpected origin, dialog, popup, download, permission request or server-side change must stop the script. Do not catch and suppress authorization or scope errors.

## Evidence

Retain:

- reviewed source;
- source hash;
- exact session and command;
- approved origins;
- observed output with secrets redacted;
- state changes and cleanup;
- limitations.

Custom client-side code does not prove a server-side vulnerability without corresponding server evidence.
