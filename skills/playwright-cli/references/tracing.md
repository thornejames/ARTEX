# Controlled Tracing

Playwright traces can contain DOM snapshots, screenshots, console output, request and response headers, bodies, cookies, tokens and every value typed into the page. Treat a trace as a sensitive evidence archive.

## Use only when necessary

Prefer targeted snapshots, request metadata or screenshots. Start tracing only when:

- the operator approved trace capture;
- the target and workflow are in scope;
- authentication and personal-data exposure are understood;
- the trace path is inside the protected task workspace;
- retention and cleanup are defined.

Never trace credential entry, payment information, private keys, recovery codes or unrelated user data.

## Protected workflow

```bash
install -d -m 0700 <workspace>/traces
umask 077

playwright-cli -s=<task-session> tracing-start
# Reproduce only the approved minimal workflow.
playwright-cli -s=<task-session> tracing-stop
```

Immediately identify the generated files and restrict access:

```bash
find <workspace>/traces -type f -maxdepth 2 -print
chmod -R go-rwx <workspace>/traces
```

If the CLI writes under its session directory, move only the exact trace artifacts into the protected workspace after resolving their paths.

## Review before retention

Assume the trace contains secrets until reviewed. Check for:

- authorization and cookie headers;
- tokens in URLs or storage;
- request and response bodies;
- usernames, email addresses and personal information;
- screenshots of unrelated records;
- console messages containing secrets.

Do not attach an unreviewed trace to a report or ticket. Prefer a redacted screenshot or textual extract for final evidence.

## Evidence limitations

A trace records browser-visible behavior. It does not by itself prove server-side authorization, privilege escalation or data access beyond what the captured requests and responses demonstrate.

Record:

- session and approved target;
- UTC timestamp;
- exact minimal reproduction;
- trace filename and hash;
- redactions or excluded content;
- retention and cleanup status.

## Cleanup

Close the session and remove unneeded exact trace files according to the engagement retention policy. Never use an unbounded `find ... -delete` against a shared workspace.
