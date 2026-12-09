---
name: codeaudit
description: "Audit authorized first-party production source and security-relevant deployment configuration. Trace inputs and controls, validate suspected defects with scoped regression tests, and report findings with exact revision and evidence provenance."
---

# White-box code audit

## Identify the review input

Confirm the repository or supplied snapshot, revision, paths and techniques covered by registered Task Scope. Review first-party production code and relevant deployment configuration. Use tests to establish behavior and mark dependency boundaries where implementation is unavailable. Determine whether the configuration applies to the reviewed deployment before attributing deployed impact.

For Git input, run these commands at the approved repository root. Replace the path with a reviewed file relative to the root. The last command records the committed blob ID for the cited file.

```sh
git rev-parse --verify 'HEAD^{commit}'
git status --porcelain=v1 --untracked-files=all
git rev-parse --verify 'HEAD:<approved-source-path>'
```

If the reviewed bytes include local changes, untracked or ignored inputs, also record the digest of each such file used. For an archive, record the supplied artifact digest and paths inspected. Associate test output and file/line citations with that same snapshot.

## External processing

Work in the ARTEX worker by default. Before transferring any client material, obtain explicit operator authorization covering the exact processing service, tenant, permitted data, purpose and retention terms. Verify the configured destination and ARTEX egress route before submission. An approved tool installation or repository scope alone does not authorize transfer.

Prepare a separate allowlisted input containing only the necessary files or excerpts. Inspect the actual outbound bundle and exclude credentials, tokens, keys, environment files, Git history, logs and unrelated client data. Apply the same rules to prompts, diagnostics and scanner uploads. Record a manifest of relative paths, source revision, redactions and bundle digest in the task workspace. If the service needs broader data, or destination, authorization or secret exclusion cannot be verified, keep the review local.

## Review controls and record coverage

1. Inventory the in-scope entry points, including routes, queues, file inputs, callbacks and background jobs. Record the expected caller identity, tenant boundary and permitted effects for each.
2. Trace each input through the production handler, shared middleware, validators, storage and downstream consumers. Check that the control applies on each reachable path and that the identity and relevant constraints reach the final operation. Read the cited implementation and check other callers and writers.
3. For each candidate, record the reachable configuration, input origin, expected control, observed gap, and counterevidence. Check for upstream guards and downstream enforcement before assigning impact. Track each entry point as reviewed, partially reviewed or untested, with the reason.
4. Use approved worker tools. When additional tooling is justified, apply the third-party code review skill before acquisition or execution. Treat scanner rules and version matches as leads. Verify the cited location, dependency use, reachability and applicable controls in the exact snapshot.

## Actively validate the control

Run the smallest relevant test through the normal application entry point using designated test identities and synthetic records. Use the existing regression suite when it exercises the control. Record the ordinary allowed case and the expected denial. For a denied operation that could write data, compare the authorized before-and-after fixture state. Note any mocks that prevent server-side confirmation.

Before running project code, inspect test setup, dependency hooks and network or filesystem effects. For deployed checks, verify the destination, registered technique, ARTEX egress and rate budget. Obtain explicit approval before state-changing, privileged, disruptive or externally visible actions. Stop on unexpected access, sensitive output, side effects or an ARTEX block. Verify cleanup for every approved change.

## Report the result

Keep the inventory, citations, test command, expected and observed outcomes, controls, and coverage limits in the task workspace. Record negative results and untested paths. Label unexecuted source observations and scanner alerts with their proof basis. For a confirmed finding, document only the minimum demonstrated impact and follow the [ARTEX evidence guide](../../docs/vulnerability-traffic-evidence.md) for traffic-backed claims. Redact sensitive material in summaries.

Methodology adapted from VulnHunter (Capital One, Apache-2.0, maintained fork by Neal Bridges) and bug-bounty-hunting-prompts (MIT).
