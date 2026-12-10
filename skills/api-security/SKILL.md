---
name: api-security
description: "Actively validate approved REST, GraphQL, WebSocket, and SOAP API security controls with contract conformance checks and designated test identities and fixtures. Use to verify expected access rules and document control gaps."
mcps: browser
---

# API security validation

Use the operator-supplied API inventory, schema, source and existing ARTEX evidence to review security controls. Identify the contract or source revision, environment, relevant roles and tenant boundaries before starting. Follow the ARTEX task scope, egress policy and approval gates. An operation found in code or a specification does not grant permission to call it.

## Build the expected access matrix

For each in-scope operation, record its route or operation name, identity requirements, allowed roles, object ownership rules, expected fields, and whether it changes state. Include older supported API versions, asynchronous work and alternate protocol bindings when supplied.

| Area | Review in source, configuration or existing evidence |
| --- | --- |
| Authentication | Token signature and algorithm policy, issuer and audience, lifetime, key selection, and credential handling across logs and errors |
| OAuth | Redirect allowlists, state and PKCE enforcement, token audience, and storage and logging policy |
| Authorization | Server-side checks of operation permission, ownership, tenant and field visibility. Trace the request through the handler to the data layer |
| Input and updates | Request schema checks, explicit writable fields, and defined handling of missing, null or unexpected values |
| GraphQL | Resolver-level checks, consistent field visibility, query budgets, and matching controls on bulk operations |
| WebSocket | Authentication at connection time, authorization for subscriptions and messages, and session expiry |
| SOAP | Schema validation, safe XML parser configuration, and consistent authorization across operations |
| Rate limits and state | Trusted client identity, quotas by principal, idempotency and transaction boundaries. Inspect configuration and tests for these guarantees |

## Classify the activity

| Activity | Boundary |
| --- | --- |
| Reconnaissance | Use the registered target and technique scope to establish the contract and inventory. |
| Controlled validation | Run ordinary, non-privileged, non-mutating requests within registered Task Scope under the existing ARTEX gates and rate budget. |
| Exploitation or post-exploitation | Record any observed control failure and stop escalation. This workflow covers control validation and evidence collection. |

Require explicit operator approval before state-changing, privileged, disruptive or externally visible actions. Approval does not replace target validation or ARTEX egress enforcement. Stop at a scope, egress or approval block. Do not perform denial-of-service, destructive actions, uncontrolled credential attacks, persistence or lateral movement as part of control validation.

## Validate controls with active conformance checks

- Prefer existing contract and unit tests. Use synthetic roles, identities and records in isolated fixtures. Assert ordinary expected allow and deny decisions and verify the denied case leaves data unchanged. For example, an owner can read its fixture while a role with no read permission receives the documented denial.
- Check that the relevant authorization and tenant constraints are reached through the normal application entry point. Unit tests that stub out the control under review provide incomplete coverage.
- For deployed checks, verify the registered target and technique, and identify the exact operation, designated account, synthetic record, expected status, side effects and rate budget. Use ARTEX task egress for every request. Record the expected outcome before sending the request.
- Send an ordinary contract request for each approved case. For example, read the designated fixture with the approved owner account and check the expected status and documented response fields. Check that requiring authentication works with a single ordinary request without credentials when that case is approved. Capture the actual status and a minimal response excerpt through ARTEX.
- Obtain explicit approval before state-changing actions. Use designated disposable fixtures and record the expected cleanup. Stop on an unexpected success, redirect, scope denial, side effect, exposure of sensitive data, or service degradation. Preserve the initial observation and ask the operator before taking further action.
- For an approved deny case involving an operation that could change state, capture the synthetic record's relevant fields or version before the request. After the expected denial, use a separately authorized read or an isolated fixture assertion to capture the same fields. Record both observations and the denial together. If the comparison is unavailable, report the denial and mark the unchanged-state check unverified.

### Select the controls applicable to the contract

| Control | Conformance case |
| --- | --- |
| Authentication | Compare a valid designated identity with a documented unauthenticated denial. |
| Object, function and role authorization | Run the approved operation for the synthetic object with its designated allowed and denied identities. Compare status and permitted fields against the matrix. Require explicit approval for privileged cases. |
| Method and content type | Check the documented method and media type. Use ordinary unsupported-method and media-type cases in isolated contract tests and assert the documented rejection and unchanged state. |
| Input validation and mass assignment | Use generated fixtures to check schema boundaries and assert server-managed fields stay unchanged under the normal binding contract. Any write needs explicit approval. |
| Replay and idempotency | Use a disposable fixture and the documented idempotency contract in an approved isolated test. Check the resulting record count and clean up the fixture. |
| Rate limits | Check configuration and use a test harness with a controlled clock and synthetic quota counters to assert budget behavior. Keep deployed requests within the registered rate budget. |

Run one ordinary read through the worker after validating scope and confirming the configured ARTEX egress route. Replace the URL with the exact approved fixture URL. Supply credentials only through an operator-provisioned curl config with restrictive permissions containing the test identity's credentials. Check that the config does not override egress or follow redirects.

```bash
curl --disable --config '<approved-curl-auth-config>' \
  --request GET --max-time 10 --silent --show-error \
  --output /dev/null --write-out '%{http_code}\n' \
  'https://api.example.invalid/<approved-fixture-path>'
```

For a documented unauthenticated case use the same ordinary read without the credential config. Use the ARTEX capture for a minimal evidence excerpt where available. Keep negative and allowed outcomes together. After an approved mutation test, clean up designated records under the approved cleanup plan and verify the final state with an authorized read or fixture assertion. If cleanup cannot be verified, stop and report the outstanding state.

## Report with provenance

Record the reviewed revision, operation, expected rule, observed result, test or capture reference, and any untested paths. Keep credentials and unrelated tenant data out of summaries and exports. Describe scanner output, version matches, mocks and client-side observations according to their source. Use verified server-side evidence for claims of server impact. Follow the [ARTEX evidence guide](../../docs/vulnerability-traffic-evidence.md) for claims based on captured traffic.

Attribution: adapted from the original API security playbook in [reverse-skill](https://github.com/zhaoxuya520/reverse-skill) (MIT License).
