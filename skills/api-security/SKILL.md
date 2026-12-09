---
name: api-security
description: "Review REST, GraphQL, WebSocket, and SOAP API security using supplied contracts, source, approved evidence, and ordinary regression tests. Use to verify expected access rules, identify control gaps, and document fixes."
---

# Defensive API security review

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

## Validate controls

- Prefer existing contract and unit tests. Use synthetic roles, identities and records in isolated fixtures. Assert ordinary expected allow and deny decisions and verify the denied case leaves data unchanged. For example, an owner can read its fixture while a role with no read permission receives the documented denial.
- Check that the relevant authorization and tenant constraints are reached through the normal application entry point. Unit tests that stub out the control under review provide incomplete coverage.
- Keep validation offline where possible. Before any permitted interaction with a deployed service, verify the exact operation and environment against approved task scope and egress, and confirm the identity, records, expected effects and approval requirements. Stop when authority, side effects or evidence handling are unclear.

## Report with provenance

Record the reviewed revision, operation, expected rule, observed result, test or capture reference, and any untested paths. Keep credentials and unrelated tenant data out of summaries and exports. Describe a source-level concern as such and state the evidence needed to confirm its impact. Follow the [ARTEX evidence guide](../../docs/vulnerability-traffic-evidence.md) for claims based on captured traffic.

Attribution: adapted from the original API security playbook in [reverse-skill](https://github.com/zhaoxuya520/reverse-skill) (MIT License).
