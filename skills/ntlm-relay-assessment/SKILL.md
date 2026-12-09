---
name: ntlm-relay-assessment
description: "Use for authorized assessment of NTLM relay exposure involving SMB signing, LDAP signing and channel binding, HTTP NTLM authentication, AD CS web enrollment, coercion prerequisites and controlled relay validation. Uses NetExec and Impacket while distinguishing relay preconditions from demonstrated exploitation."
---

# NTLM Relay Assessment

Assess whether approved Windows services can participate in an NTLM relay attack chain.

A host with SMB signing disabled is a relay target candidate, not proof that relay exploitation occurred. Report demonstrated behaviour separately from attack prerequisites.

## Authorization requirements

Before testing, establish:

- Approved source and destination hosts.
- Approved domains and CIDR ranges.
- Whether listener services are permitted.
- Whether authentication coercion is permitted.
- Whether LLMNR, NBT-NS or DHCPv6 interception is permitted.
- Whether LDAP or LDAPS relay validation is permitted.
- Whether AD CS web-enrollment relay is permitted.
- Whether remote command execution may be validated.
- Whether directory or certificate requests may be performed.
- Testing window and disruption limits.

Do not coerce authentication from, or relay authentication to, an out-of-scope system.

## Architecture limitations

The standard fenlow worker:

- Runs inside an isolated container.
- Uses a per-task egress proxy.
- Has no direct Layer-2 presence on a client network.
- Cannot normally receive LLMNR, NBT-NS or DHCPv6 broadcasts over Tailscale.
- Cannot assume that an internal host can connect back to its listener.
- Must not bypass ARTEX network or target controls.

Use an approved on-site testing host for broadcast interception or LAN-local IPv6 testing.

## Workflow

### 1. Build the target inventory

Record:

- Hostname and IP address.
- Domain.
- Exposed protocols.
- SMB dialect.
- SMB signing requirement.
- LDAP and LDAPS exposure.
- HTTP NTLM endpoints.
- AD CS enrollment endpoints.
- Listener reachability.
- Scope basis.

Store output under `/workspace/evidence/relay/`.

### 2. Assess SMB signing

Use approved targets:

    nxc smb <targets>

Where supported, generate a candidate relay list:

    nxc smb <targets> \
      --gen-relay-list /workspace/evidence/relay/smb-relay-candidates.txt

Validate results using targeted Nmap checks where appropriate:

    nmap -Pn -n -p445 \
      --script smb2-security-mode \
      -oA /workspace/evidence/relay/smb-signing \
      <targets>

Classify hosts as:

- SMB signing required.
- SMB signing enabled but not required.
- SMB signing unsupported or SMBv1-only.
- Unable to determine.

Only hosts that accept unsigned sessions are potential SMB relay destinations.

### 3. Review LDAP protections

Assess domain-controller configuration relevant to relay:

- LDAP signing requirements.
- LDAPS availability.
- LDAP channel binding.
- Extended Protection for Authentication.
- Simple-bind exposure.
- NTLM acceptance.
- Whether the tested account can perform a meaningful LDAP action.

Do not claim LDAP relay exploitation solely because port 389 or 636 is reachable.

### 4. Review HTTP NTLM endpoints

Identify approved services offering NTLM authentication, including:

- AD CS Web Enrollment.
- IIS applications.
- Windows Remote Management.
- Exchange-related endpoints.
- SCCM management points.
- Internal administrative applications.

Record:

- URL.
- HTTP or HTTPS.
- Authentication schemes.
- Extended Protection status where determinable.
- TLS channel-binding implications.
- Redirect behaviour.
- Whether the endpoint is in scope.

### 5. Assess AD CS relay exposure

For `/certsrv/` or other enrollment services, determine:

- Whether NTLM authentication is accepted.
- Whether Extended Protection is enforced.
- Whether HTTPS is used.
- Whether vulnerable templates are enabled.
- Whether the relayed identity can enroll.
- Whether certificate issuance requires approval.
- Whether the resulting certificate supports authentication.

The presence of Web Enrollment alone does not confirm ESC8.

Use the `adcs-assessment` skill for template and CA analysis.

### 6. Establish an authentication source

Potential sources include:

- Operator-approved manual authentication.
- Approved application behaviour.
- Explicitly authorized coercion testing.
- Approved broadcast interception from an on-site worker.
- Existing captured authentication evidence.

Do not run coercion techniques merely because a target appears technically susceptible.

For every proposed source, document:

- Source host.
- Trigger mechanism.
- Expected account context.
- Callback destination.
- Ports required.
- Potential operational impact.
- Approval status.

### 7. Validate callback reachability

Before starting a relay listener, confirm that the approved source can reach the listener.

Check:

- Routing.
- Firewall rules.
- Tailscale policy.
- Container port exposure.
- Proxy limitations.
- DNS resolution.
- Listener binding.
- Return path.

If callback reachability cannot be established, record relay as unvalidated rather than repeatedly triggering authentication.

### 8. Prepare a controlled relay test

Relay execution requires explicit approval.

Use one source, one destination and one objective. Avoid broad relay target lists during validation.

General Impacket structure:

    ntlmrelayx.py \
      -t <approved-target> \
      --no-multirelay \
      <objective-specific-options>

Before execution, record:

- Approved source.
- Approved target.
- Expected protocol.
- Listener address.
- Permitted action.
- Stop condition.
- Cleanup plan.

Do not add command-execution, credential-dumping or directory-modification options unless those actions are explicitly approved.

### 9. Validate minimal impact

Prefer the least invasive proof:

- Authentication accepted.
- Relay session established.
- Read-only share listing.
- Read-only LDAP query.
- Certificate request using an approved test identity.
- Evidence that signing or channel-binding protection rejected the relay.

Stop after proving or disproving the hypothesis.

### 10. Interpret negative results

No relay may occur because:

- No authentication reached the listener.
- Callback routing failed.
- SMB signing was required.
- LDAP signing was required.
- Channel binding or Extended Protection blocked relay.
- NTLM was disabled.
- The account lacked required permissions.
- Endpoint authentication differed from expectations.
- Endpoint security blocked the trigger.
- The source never attempted authentication.

A negative result does not prove the environment is universally protected. State exactly what was tested.

## Evidence requirements

Preserve:

- Approved source and destination.
- Target scope basis.
- Tool versions.
- Signing and authentication results.
- Listener configuration.
- Callback reachability evidence.
- Redacted relay logs.
- Account context.
- Exact validated action.
- Rejection or protection evidence.
- Cleanup performed.
- Testing limitations.

Do not retain unnecessary NTLM challenge-response material.

## Finding standards

Clearly distinguish:

- SMB signing not required.
- HTTP NTLM exposure.
- LDAP signing or channel-binding weakness.
- AD CS relay exposure.
- Authentication coercion exposure.
- Confirmed relay exploitation.
- Relay prerequisites without a complete chain.
- Tests blocked by routing, scope or approval.

Do not state that relay occurred when no authentication reached the listener.

## Stop conditions

Stop and consult the operator when:

- A source or destination is outside scope.
- Callback routing requires bypassing ARTEX controls.
- Authentication volume becomes unexpected.
- A privileged account reaches the listener unexpectedly.
- Validation would modify directory objects or execute commands.
- A certificate or credential would persist after testing.
- Endpoint stability is affected.
- The target gate or egress proxy blocks the request.
