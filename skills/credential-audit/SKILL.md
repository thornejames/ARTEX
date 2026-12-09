---
name: credential-audit
description: "Use for authorized credential-security assessment involving password policy, account lockout controls, password spraying, default credentials, exposed hashes, offline password auditing, credential reuse and cracked-password analysis. Uses NetExec, Kerberos, Hashcat and John with strict authorization, rate, evidence and sensitive-data handling controls."
---

# Credential Audit

Assess password and credential controls without causing unnecessary account lockouts, authentication noise or exposure of sensitive passwords.

Credential testing is a separate high-risk activity. Do not infer authorization from general network or Active Directory testing scope.

## Authorization requirements

Before testing, establish:

- Approved domains, applications and authentication services.
- Approved account population.
- Excluded accounts and groups.
- Whether staff, student, service and privileged accounts are included.
- Whether password spraying is authorized.
- Whether default-password testing is authorized.
- Whether offline password cracking is authorized.
- Whether breach-corpus comparison is authorized.
- Permitted source addresses and testing windows.
- Maximum attempts per account.
- Account lockout and monitoring requirements.
- Notification and emergency-stop contacts.
- Password retention and destruction requirements.

Never test personal accounts, unrelated tenants or third-party services unless they are explicitly included.

## Safety classifications

| Activity | Default treatment |
|---|---|
| Password-policy review | Low impact |
| Review of supplied hashes | Low operational impact but highly sensitive |
| Offline cracking | Requires authorization and handling controls |
| One-password controlled spray | High impact; separate approval required |
| Multiple-password spray | High impact; require lockout model and operator approval |
| Default-password testing | Requires explicit target and credential approval |
| Credential stuffing using breach data | Prohibited unless specifically authorized |
| Testing privileged or service accounts | Exclude by default |
| Changing passwords or account settings | Prohibited unless specifically approved |

## Workflow

### 1. Establish credential-test boundaries

Create an approved test matrix:

| Field | Required information |
|---|---|
| Authentication service | AD, VPN, M365, web application or other service |
| Targets | Exact hosts, URLs or tenant |
| Accounts | Approved users or account groups |
| Exclusions | Privileged, service, break-glass and sensitive accounts |
| Password candidates | Operator-approved values only |
| Attempt limit | Maximum attempts per account |
| Timing | Interval, observation window and test window |
| Stop condition | Lockout, alert, latency or operator instruction |

Do not begin authentication attempts until this matrix is complete.

### 2. Review password and lockout policy

For an approved AD environment:

    nxc smb <dc-ip> \
      -u '<user>' \
      -p '<password>' \
      --pass-pol

Where LDAP access permits, review:

- Minimum password length.
- Password history.
- Complexity.
- Minimum and maximum password age.
- Reversible encryption.
- Lockout threshold.
- Lockout duration.
- Lockout observation window.
- Fine-grained password policies.
- Password-not-required flags.
- Password-never-expires flags.
- Kerberos preauthentication settings.

The default domain policy may not apply to every user. Identify fine-grained policies before calculating safe attempts.

### 3. Prepare the account list

Use only approved accounts.

Normalize:

- User principal name.
- SAM account name.
- Account type.
- Enabled or disabled status.
- Privilege classification.
- Applicable password policy.
- Last password change where available.
- Exclusion reason.

Remove:

- Disabled accounts.
- Service accounts unless specifically approved.
- Domain Admin and equivalent privileged accounts.
- Break-glass accounts.
- Shared emergency accounts.
- Honeypot or monitoring accounts where identified.
- Accounts near lockout.

Store the approved list under:

- `/workspace/credential-audit/approved-users.txt`
- `/workspace/credential-audit/excluded-users.txt`

Do not infer email usernames from public data and spray them unless that population is explicitly approved.

### 4. Model lockout risk

Calculate the maximum safe attempt count using:

- Lockout threshold.
- Existing bad-password count.
- Observation window.
- Replication delays.
- Authentication protocol.
- Multiple domain controllers.
- Other concurrent authentication activity.

Never use all available attempts. Maintain a safety margin.

If lockout information is unavailable or inconsistent, stop and request operator guidance.

### 5. Conduct a controlled password spray

Password spraying requires explicit approval.

Prefer one password against a limited approved population, followed by an observation interval.

General NetExec structure:

    nxc smb <approved-target> \
      -u /workspace/credential-audit/approved-users.txt \
      -p '<approved-password>' \
      --continue-on-success

Do not use `--no-bruteforce` or paired username/password behaviour without confirming the intended mapping.

For every spray:

1. Confirm the exact target.
2. Confirm the approved user file.
3. Confirm the single approved password.
4. Record the start time.
5. Apply the approved concurrency and interval.
6. Stop on lockout, unexpected alerts or service instability.
7. Record successes without exposing plaintext unnecessarily.
8. Notify the operator according to the engagement plan.

Never automatically reuse a successful password against another service.

### 6. Test default credentials

Default-credential testing must be targeted to an identified product and explicitly approved.

Validate:

- Exact product and model.
- Firmware or software version.
- Management interface.
- Whether the account is local or directory-backed.
- Vendor-documented default credentials.
- Lockout or throttling behaviour.

Use one targeted attempt rather than a generic credential list.

A successful default credential should be demonstrated with minimal read-only access. Do not alter configuration.

### 7. Prepare hashes for offline auditing

Treat all hashes as sensitive authentication material.

Record:

- Source and authorization basis.
- Hash type.
- Account association.
- Collection timestamp.
- Whether the hash is salted.
- Whether cracking may be performed.
- Approved rules and wordlists.
- Maximum runtime.
- Storage and destruction requirements.

Store hashes with restrictive permissions:

    mkdir -p /workspace/credential-audit/hashes
    chmod 0700 /workspace/credential-audit/hashes
    chmod 0600 /workspace/credential-audit/hashes/*

Do not place hashes in reports, chat messages or source control.

### 8. Identify hash types correctly

Common Hashcat modes include:

| Material | Hashcat mode |
|---|---:|
| NTLM | 1000 |
| NetNTLMv1 | 5500 |
| NetNTLMv2 | 5600 |
| Kerberos 5 TGS etype 23 | 13100 |
| Kerberos 5 AS-REP etype 23 | 18200 |
| Kerberos 5 TGS AES128 | 19600 |
| Kerberos 5 TGS AES256 | 19700 |

Confirm the format before running an audit. Incorrect modes waste time and can produce misleading results.

### 9. Perform controlled offline auditing

Example structure:

    hashcat \
      -m <mode> \
      /workspace/credential-audit/hashes/approved.hashes \
      <approved-wordlist> \
      --session artex-credential-audit \
      --potfile-path /workspace/credential-audit/hashcat.pot

For an approved rules-based audit:

    hashcat \
      -m <mode> \
      /workspace/credential-audit/hashes/approved.hashes \
      <approved-wordlist> \
      -r <approved-rule-file> \
      --session artex-credential-audit \
      --potfile-path /workspace/credential-audit/hashcat.pot

Use fenlow only for small CPU-suitable validations. Transfer approved hashes securely to a controlled GPU workstation for substantial auditing.

Do not use unapproved personal breach collections or upload client hashes to online cracking services.

### 10. Analyze results without overexposing passwords

Report aggregate results such as:

- Total hashes assessed.
- Total recovered.
- Recovery percentage.
- Staff, student and service-account breakdown.
- Password-length distribution.
- Common patterns.
- Organization-name usage.
- Seasonal patterns.
- Keyboard sequences.
- Repeated or shared passwords.
- Passwords matching usernames.
- Password-policy bypass patterns.

Avoid listing plaintext passwords in the report.

Where examples are necessary, redact them:

- `SchoolName2026!` becomes `[school-name][year][symbol]`.
- `Firstname123` becomes `[first-name][digits]`.
- Reused passwords become `same password used by N accounts`.

Provide exact plaintext only through an separately approved secure channel.

### 11. Validate credential impact minimally

A recovered password demonstrates password weakness. Do not automatically authenticate with it.

If credential validation is approved:

1. Confirm the account remains in scope.
2. Use one authentication attempt.
3. Use the least invasive service.
4. Do not access mail, documents or sensitive records.
5. Record only the minimum evidence.
6. Stop after confirming validity.
7. Notify the operator if the account is privileged.

## Evidence requirements

Preserve:

- Authorization for credential testing.
- Approved account and target populations.
- Exclusion list.
- Password and lockout policy.
- Attempt count and timing.
- Tool and version.
- Redacted command.
- Authentication result.
- Hash type and source.
- Offline audit duration and rule set.
- Aggregate password-analysis results.
- Lockouts or alerts encountered.
- Cleanup and destruction status.
- Testing limitations.

Store working material under:

- `/workspace/credential-audit/`
- `/workspace/evidence/credential-audit/`

Apply restrictive permissions to hashes, potfiles and plaintext output.

## Finding standards

Clearly distinguish:

- Weak password policy.
- Successful controlled password spray.
- Default credentials.
- Recovered weak passwords.
- Password reuse.
- Exposed but uncracked hashes.
- Authentication exposure without successful access.
- Tests not performed because authorization was absent.

Do not claim account compromise solely because a hash was obtained.

## Stop conditions

Stop immediately when:

- An account lockout occurs.
- Lockout policy is unknown.
- Monitoring reports unexpected impact.
- Authentication latency or errors increase.
- An excluded or privileged account appears in the test set.
- A password succeeds for an account outside the approved population.
- Plaintext credentials are exposed beyond the required evidence.
- The target gate or egress proxy blocks the request.
- The operator withdraws approval.
