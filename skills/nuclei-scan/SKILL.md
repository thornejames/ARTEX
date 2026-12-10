---
name: nuclei-scan
description: "Run reviewed Nuclei HTTP templates against registered ARTEX targets to validate configuration and inventory controls. Use the task recording route, ingest minimized JSONL, and verify matches against captured traffic."
---

# Scoped Nuclei HTTP checks

## Select the pass

Confirm that the program permits automated checks and that the URL, operation, template behavior and request budget fit registered Task Scope. If the program prohibits scanning or the available controls cannot meet its limits, record the limitation. Ordinary permitted HTTP checks can run under existing task authorization. Obtain explicit approval before state-changing, privileged, disruptive or externally visible side effects.

Select individual local templates from the baked set. Read the requests, expanded URLs, methods, matchers, extractors, redirects, dependencies and maximum request count. Severity describes a possible finding. Neither severity nor tags establish the safety of running a template. Use reviewed HTTP configuration checks with known effects. Stop on additional destinations, unexpected effects, authentication material, capture failure or service degradation.

Record the worker and scanner version, template ID and SHA-256, exact approved URL, expected result and rate budget. Use the third-party code review skill for separately justified tooling. Keep cloud uploads and external callbacks off. External processing of client material requires explicit authorization for the exact destination, tenant, purpose, permitted fields and retention. Minimize the submitted data, exclude secrets and record the approved input digest.

## Run one HTTP control check

The bundled header check requests the supplied URL and reports absent headers. Use it only on a designated non-mutating page. Confirm the task-provided HTTP proxy is the authorized recording/egress route and its trust configuration is active. Proxy environment variables alone do not prove capture. Use a credential-free URL and a fresh output directory under the intent working directory. Adjust the example budget downward when required.

```sh
set -eu
umask 077
template=/opt/nuclei-templates/http/misconfiguration/http-missing-security-headers.yaml
target='https://app.example.invalid/approved-fixture'
: "${HTTP_PROXY:?task recording proxy required}"
mkdir nuclei-header-pass
sha256sum "$template"
nuclei -u "$target" -t "$template" -dut -duc -ni -dr -no-stdin -nh \
  -proxy "$HTTP_PROXY" -c 1 -bs 1 -rl 1 -retries 0 -timeout 10 \
  -jsonl -or -ot -nc -o nuclei-header-pass/results.jsonl > /dev/null
```

Replace the URL with the exact registered fixture URL. The example permits at most one request per second. For a smaller per-minute budget use an appropriate rate-limit duration or omit the pass if its budget cannot be enforced. Keep stderr available for scanner errors. Confirm the template actually loaded and completed. Inspect the capture for the expected destination, method, path and response before interpreting any result.

## Ingest and validate

Use `ingest_scan_output` with format `nuclei-jsonl` and the intent-relative result path. Inspect the returned counts, errors, skips and truncation. Preserve raw output inside the task workspace with restrictive permissions. See [the reference](reference.md) for result handling.

A match is a lead. Confirm the relevant header or configuration from the recorded server response and evaluate it against the endpoint's documented control. Use an approved comparison fixture or existing regression test for the expected behavior. Record negative results and coverage limits. A scanner label, missing header or version match alone does not demonstrate exploitation. Follow the finding-evidence skill to bind exact task traffic before claiming observed server impact.
