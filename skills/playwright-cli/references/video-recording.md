# Controlled Video Recording

Video is optional evidence. It can expose credentials, personal information, notifications, unrelated tabs and client branding. Prefer a focused screenshot or snapshot when it proves the condition.

## Approval gate

Record only when:

- the operator approved video capture;
- the exact workflow and affected account are in scope;
- no credential, token, recovery code or payment value will be entered;
- the output path is inside the protected task workspace;
- redaction and retention are planned.

Do not attach to a personal browser or record a persistent profile.

## Minimal recording

```bash
install -d -m 0700 <workspace>/video
umask 077

playwright-cli -s=<task-session> video-start <workspace>/video/reproduction.webm
# Perform only the approved minimal workflow.
playwright-cli -s=<task-session> video-stop
chmod 0600 <workspace>/video/reproduction.webm
```

Use synthetic test data. Pause or stop recording before authentication or any unrelated navigation.

## Annotations

Annotations must not cover evidence or introduce claims that the underlying behavior does not support. Keep labels factual, for example:

- action performed;
- observed response;
- affected test account role;
- expected versus observed behavior.

Do not include secrets, internal-only hostnames outside the report scope or personal information in chapter titles or overlays.

## Review and evidence

Review the complete video before retention. Confirm it does not contain:

- passwords or typed secrets;
- session tokens or authorization headers;
- personal or safeguarding information;
- unrelated records, tabs or notifications;
- out-of-scope origins.

Record the UTC timestamp, target, session, filename, hash, redactions and cleanup status. A video demonstrates the visible workflow only; correlate it with request/response evidence before claiming server-side impact.

## Cleanup

Close the browser session. Retain only the approved, reviewed artifact and remove temporary recordings according to the engagement retention policy.
