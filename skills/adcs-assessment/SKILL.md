---
name: adcs-assessment
description: "Use for authorized Microsoft Active Directory Certificate Services assessment involving enterprise CAs, certificate templates, enrollment services, PKI permissions and ESC1 through ESC16 exposure. Uses Certipy for evidence-backed discovery and controlled validation while preserving ARTEX scope, approval and cleanup requirements."
---

# Active Directory Certificate Services Assessment

Assess Microsoft Active Directory Certificate Services using read-only discovery first. Validate certificate escalation paths only where explicitly authorized and where the affected CA, domain, template and account are in scope.

Use Certipy from the ARTEX worker. Treat Certipy's vulnerability classifications as leads requiring independent review of template settings, permissions, issuance requirements and effective enrollment rights.

## Authorization requirements

Before testing, establish:

- In-scope AD domain and forest.
- In-scope enterprise certificate authorities.
- Approved domain controllers and enrollment endpoints.
- Supplied test credentials.
- Whether certificate requests are permitted.
- Whether authentication using a requested certificate is permitted.
- Whether NTLM relay testing against enrollment services is permitted.
- Whether template or CA modification is prohibited.
- Whether privileged account impersonation may be validated.
- Certificate cleanup and revocation expectations.

Do not test a CA, template, trusted forest or enrollment endpoint solely because Certipy discovers it.

## Safety classifications

| Activity | Default treatment |
|---|---|
| CA and template discovery | Low impact |
| Read-only permission and configuration review | Low impact |
| Vulnerable-template classification | Low impact |
| Requesting a certificate as the supplied account | Moderate; approval required |
| Requesting a certificate for another identity | High; explicit approval required |
| Authenticating with an issued certificate | High; explicit approval required |
| NTLM relay to AD CS web enrollment | High; separate approved workflow |
| Template, CA or directory modification | Prohibited unless specifically approved |
| CA private-key backup or Golden Certificate testing | Prohibited unless specifically approved |

A vulnerable template may affect the entire domain. Use the least privileged test identity and demonstrate the minimum impact required.

## Workflow

### 1. Confirm prerequisites

Record:

- Domain DNS name.
- Domain-controller hostname and IP address.
- DNS server.
- Supplied username and permitted role.
- Reachability of LDAP, LDAPS, Kerberos and RPC.
- Reachability of HTTP or HTTPS enrollment services.
- Time synchronization.

Useful preliminary checks:

    nmap -Pn -n -sV \
      -p 53,88,135,389,445,464,636,3268,3269,80,443 \
      <dc-or-ca>

Confirm that the domain controller and CA are registered in ARTEX Task Scope.

### 2. Perform read-only Certipy discovery

Preferred initial discovery:

    certipy find \
      -u '<user>@<domain>' \
      -p '<password>' \
      -dc-ip <dc-ip> \
      -enabled \
      -stdout

For focused vulnerable-template analysis:

    certipy find \
      -u '<user>@<domain>' \
      -p '<password>' \
      -dc-ip <dc-ip> \
      -enabled \
      -vulnerable \
      -stdout

Save structured output:

    mkdir -p /workspace/evidence/adcs
    cd /workspace/evidence/adcs

    certipy find \
      -u '<user>@<domain>' \
      -p '<password>' \
      -dc-ip <dc-ip> \
      -enabled \
      -json \
      -output certipy-discovery

Redact plaintext credentials from retained commands and reports.

### 3. Inventory the PKI

Record:

- Enterprise CA names.
- CA hostnames.
- Certificate templates.
- Enabled templates.
- Enrollment services.
- Web enrollment endpoints.
- Certificate Enrollment Web Service endpoints.
- Certificate Enrollment Policy Web Service endpoints.
- NTLM authentication exposure.
- CA and template ownership.
- Enrollment and auto-enrollment permissions.
- Issuance requirements.
- Manager approval requirements.
- Authorized signatures.
- Extended Key Usage values.
- Subject and subject-alternative-name controls.
- Template schema version.
- Validity and renewal periods.

Do not equate template visibility with enrollment permission.

### 4. Review escalation classes

Assess applicable ESC conditions, including:

| Class | Review focus |
|---|---|
| ESC1 | Enrollee-supplied subject or SAN, authentication EKU and low-privileged enrollment |
| ESC2 | Any Purpose EKU or no EKU combined with usable enrollment rights |
| ESC3 | Enrollment Agent capability and templates accepting agent signatures |
| ESC4 | Dangerous template ownership or modification permissions |
| ESC5 | Dangerous PKI object permissions outside certificate templates |
| ESC6 | CA-wide subject alternative name controls |
| ESC7 | Dangerous CA management or officer permissions |
| ESC8 | NTLM relay exposure through HTTP web enrollment |
| ESC9 | Missing security extension combined with weak account mapping |
| ESC10 | Weak certificate mapping configuration |
| ESC11 | NTLM relay exposure through RPC enrollment |
| ESC12 | CA configuration or private-key protection weaknesses |
| ESC13 | Issuance-policy group-linking abuse |
| ESC14 | Explicit certificate mapping weaknesses |
| ESC15 | Schema version 1 template application-policy abuse |
| ESC16 | Security-extension behaviour that permits unsafe identity mapping |

Confirm the exact Certipy version and applicable Microsoft mapping behaviour. ESC classification can change as Windows hardening and Certipy logic evolve.

### 5. Validate effective permissions

For every suspected vulnerable template, determine:

- Who can enroll.
- Whether enrollment rights are direct or inherited.
- Whether the supplied account is an effective member.
- Whether the template is currently enabled on an in-scope CA.
- Whether manager approval is required.
- Whether authorized signatures are required.
- Whether the resulting certificate supports authentication.
- Whether the requester controls the subject or SAN.
- Whether strong certificate mapping prevents the expected escalation.
- Whether issuance would create a persistent credential.

A dangerous configuration without effective enrollment access may be an exposure or attack precondition rather than an immediately exploitable vulnerability.

### 6. Controlled certificate request

Only after explicit approval, request a certificate using a low-impact test identity.

General structure:

    certipy req \
      -u '<user>@<domain>' \
      -p '<password>' \
      -dc-ip <dc-ip> \
      -ca '<ca-name>' \
      -template '<template-name>'

For an ESC1-style validation involving another identity, obtain explicit approval before supplying an alternate UPN or SAN.

Preserve:

- Template name.
- CA name.
- Request ID.
- Issued certificate subject.
- SAN values.
- EKUs.
- Output PFX path.
- Timestamp.
- Certipy output.

Protect PFX files as sensitive credentials. Do not include their passwords or private keys in the final report.

### 7. Controlled certificate authentication

Authenticating with an issued certificate demonstrates credential impact and must be explicitly authorized.

General structure:

    certipy auth \
      -pfx <certificate.pfx> \
      -dc-ip <dc-ip>

Do not proceed automatically to remote execution, directory modification, replication, credential dumping or persistence.

A successful TGT or recovered NTLM hash is sufficient evidence of authentication impact. Stop and report unless additional actions are specifically approved.

### 8. Review enrollment endpoints

For HTTP enrollment services, record:

- HTTP versus HTTPS.
- NTLM authentication availability.
- Extended Protection for Authentication.
- Channel binding.
- Required signing.
- Web Enrollment role exposure.
- Certificate Enrollment Web Service exposure.
- Redirects and virtual-host requirements.

The presence of `/certsrv/` alone does not prove ESC8. Validate authentication method, relay feasibility, CA behaviour and available templates.

### 9. Cleanup

After an approved certificate request:

- Preserve necessary evidence.
- Remove working PFX files when no longer required.
- Record certificate serial number and request ID.
- Follow the operator's revocation requirements.
- Remove temporary files containing private keys.
- Confirm no directory or CA configuration was changed.
- Document anything that could not be revoked or removed.

Never retain a privileged authentication certificate longer than necessary.

## Evidence requirements

For every confirmed finding, preserve:

- In-scope domain and CA.
- Affected template or enrollment service.
- Effective enrollment principal.
- Relevant template flags and EKUs.
- Permissions establishing exploitability.
- Issuance requirements.
- Certipy version.
- Redacted discovery output.
- Certificate request result where approved.
- Authentication result where approved.
- Request ID and certificate serial number.
- Strong-mapping considerations.
- Cleanup or revocation status.
- Testing limitations.

Store evidence under:

- `/workspace/evidence/adcs/discovery/`
- `/workspace/evidence/adcs/requests/`
- `/workspace/evidence/adcs/authentication/`
- `/workspace/evidence/adcs/screenshots/`

## Finding standards

Clearly distinguish:

- Confirmed exploitable certificate escalation.
- Vulnerable configuration with effective enrollment rights.
- Dangerous permissions requiring another prerequisite.
- Relay exposure without a validated coercion path.
- Disabled or unpublished vulnerable templates.
- Informational PKI observations.
- Tests blocked by approval or scope controls.

Do not claim domain compromise solely from Certipy's `[!] Vulnerabilities` output.

## Stop conditions

Stop and consult the operator when:

- The CA or template is outside documented scope.
- Validation requires impersonating a privileged identity.
- A certificate request would create a persistent credential.
- Template or CA configuration must be modified.
- Relay testing, coercion or credential access becomes necessary.
- Strong certificate mapping produces unexpected behaviour.
- A production CA shows instability.
- Cleanup or revocation cannot be assured.
- The target gate or egress proxy blocks the request.
