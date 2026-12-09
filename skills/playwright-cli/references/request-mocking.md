# Controlled Request Mocking

Use request interception to reduce traffic, reproduce client-side states and test error handling without changing the target.

## Safety gate

- Register the base origin and every separately approved origin.
- Prefer local `fulfill` or `abort`; do not forward requests by default.
- Never forward POST, PUT, PATCH, DELETE or other mutation methods.
- Do not remove authentication headers and then forward a request as evidence of an authorization weakness.
- Do not inject a privileged role, success response or feature flag and report it as server-side impact.
- Keep mock data synthetic and free of credentials or personal information.
- Remove routes when the check is complete.

## CLI routes

Local responses do not leave the browser:

```bash
# Suppress unneeded image traffic.
playwright-cli -s=<task-session> route "**/*.{png,jpg,jpeg,gif,webp}" --status=404

# Supply synthetic API data for client-side rendering checks.
playwright-cli -s=<task-session> route "**/api/example" \
  --body='{"items":[],"source":"local-mock"}' \
  --content-type=application/json

playwright-cli -s=<task-session> route-list
playwright-cli -s=<task-session> unroute "**/api/example"
```

Use exact or narrow patterns. A broad `**/*` route can hide real behavior or intercept third-party traffic.

## Reviewed custom routes

Use `run-code` only after reviewing the complete script under the custom-code safety gate.

Safe local failure simulation:

```javascript
async page => {
  await page.route('**/api/approved-read', async route => {
    const request = route.request();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method())) {
      await route.abort('blockedbyclient');
      return;
    }
    await route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'local-test-response' })
    });
  });
}
```

## Real-response reads

`route.fetch()` sends a real request. Use it only when all of the following are true:

1. ARTEX egress has been confirmed.
2. The request origin is explicitly approved.
3. The method is GET or HEAD.
4. The request contains no unintended credentials.
5. Response retention is approved.
6. The result will not be represented as a server-side authorization finding unless independently validated.

Do not call `route.fetch()` for mutation methods.

## Evidence

Record:

- the local route pattern;
- whether the response was mocked, aborted or passed through;
- the reviewed source file;
- the approved origin and method;
- the difference between client-side behavior and confirmed server behavior.

Always remove the route and close the session after testing.
