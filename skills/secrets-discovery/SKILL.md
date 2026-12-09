---
name: secrets-discovery
description: "Use for authorized discovery and assessment of exposed credentials, API keys, tokens, private keys, connection strings and other secrets in repositories, source code, configuration files, deployment artifacts, network shares and task workspaces. Uses Gitleaks, TruffleHog, ripgrep and Git history with strict redaction, verification and credential-use controls."
---

# Secrets Discovery

Identify exposed authentication material and sensitive configuration without unnecessarily displaying, transmitting or using discovered secrets.

Finding a possible secret does not authorize authentication with it. Secret validation, credential use and access to another service require separate scope confirmation and approval.

## Authorization requirements

Before scanning, establish:

- Approved repositories and directories.
- Approved branches and Git history.
- Approved network shares or deployment artifacts.
- Whether deleted files and historical commits may be examined.
- Whether secret verification is permitted.
- Whether outbound verification requests are permitted.
- Whether discovered credentials may be tested.
- Approved storage and destruction requirements.
- Required notification process for active secrets.
- Excluded files, users, tenants and third-party systems.

Do not scan unrelated repositories, home directories or mounted data merely because the worker can access them.

## Secret categories

Assess exposure of:

- Usernames and passwords.
- API keys and access tokens.
- OAuth client secrets.
- Cloud access keys.
- Database connection strings.
- LDAP bind credentials.
- SMTP credentials.
- SSH private keys.
- TLS private keys.
- PFX or PKCS#12 files.
- Kerberos keytabs.
- NTLM hashes.
- Session tokens and cookies.
- JWT signing secrets.
- Encryption keys.
- Webhook secrets.
- CI/CD credentials.
- Deployment and service-account credentials.
- Backup credentials.
- Vendor and integration credentials.

Treat private keys, hashes and tokens as credentials even if their current validity is unknown.

## Safety classifications

| Activity | Default treatment |
|---|---|
| Scan approved working tree with redacted output | Low impact |
| Scan approved Git history | Low operational impact but may expose deleted secrets |
| Scan approved local artifacts | Low impact |
| TruffleHog verification | Requires outbound access and explicit approval |
| Authenticate using a discovered secret | Separate approval required |
| Rotate, revoke or modify a discovered secret | Client action unless explicitly approved |
| Upload files or secrets to third-party services | Prohibited |
| Scan unrelated host files or repositories | Prohibited |

## Workflow

### 1. Establish the scan boundary

Record:

- Source path or repository URL.
- Scope authorization.
- Included branches.
- Whether Git history is included.
- Excluded directories.
- Expected languages and configuration formats.
- Whether generated, vendored and binary content is included.
- Output directory.
- Redaction requirements.

Create a dedicated evidence directory:

    mkdir -p /workspace/evidence/secrets
    chmod 0700 /workspace/evidence/secrets

Never write raw secret values to general logs.

### 2. Inventory the approved source

For a local repository:

    git -C <repository> status --short
    git -C <repository> remote -v
    git -C <repository> branch --all
    git -C <repository> log -1 --format='%H %cI %s'

Record the repository path, current commit and branches assessed.

Do not modify the working tree. Do not run untrusted build scripts, hooks or repository-provided executables.

### 3. Scan the current working tree with Gitleaks

Use redacted output:

    gitleaks dir <approved-path> \
      --redact \
      --report-format json \
      --report-path /workspace/evidence/secrets/gitleaks-directory.json \
      --exit-code 0

Review:

- Rule identifier.
- File path.
- Line number.
- Secret type.
- Commit context where applicable.
- Entropy and matching pattern.
- Whether the value appears to be placeholder or test data.

Do not copy the unredacted secret into notes or findings.

### 4. Scan approved Git history

Where Git-history review is authorized:

    gitleaks git <approved-repository> \
      --redact \
      --report-format json \
      --report-path /workspace/evidence/secrets/gitleaks-history.json \
      --exit-code 0

Historical deletion does not remove a secret from repository history. Determine whether the secret was also rotated or revoked.

Record the relevant commit hash, path and timestamp without unnecessarily reproducing the value.

### 5. Scan with TruffleHog

Use non-verifying mode by default:

    trufflehog filesystem <approved-path> \
      --no-verification \
      --json \
      > /workspace/evidence/secrets/trufflehog-filesystem.jsonl

For an approved local Git repository:

    trufflehog git file://<absolute-repository-path> \
      --no-verification \
      --json \
      > /workspace/evidence/secrets/trufflehog-git.jsonl

TruffleHog verification may make outbound requests to credential providers. Do not remove `--no-verification` unless the operator explicitly approves the verification destinations and ARTEX scope permits them.

### 6. Perform targeted pattern review

Use `rg` for context-specific formats that generic scanners may miss.

Useful file types and names include:

- `.env`
- `.env.*`
- `web.config`
- `appsettings*.json`
- `application*.yml`
- `application*.properties`
- `settings.py`
- `config.php`
- `wp-config.php`
- `docker-compose*.yml`
- Kubernetes secrets and manifests.
- Terraform variables and state.
- Ansible vault and inventory files.
- PowerShell scripts.
- Batch files.
- Deployment scripts.
- Backup configuration.
- Database dumps.
- CI workflow files.
- Package registry configuration.
- Cloud credential files.

Example filename discovery:

    find <approved-path> -type f \
      \( -iname '.env*' \
         -o -iname 'web.config' \
         -o -iname 'appsettings*.json' \
         -o -iname 'application*.yml' \
         -o -iname 'application*.properties' \
         -o -iname 'settings.py' \
         -o -iname 'config.php' \
         -o -iname 'wp-config.php' \
         -o -iname 'docker-compose*.yml' \
         -o -iname '*.tfstate' \
         -o -iname '*.key' \
         -o -iname '*.pem' \
         -o -iname '*.pfx' \
         -o -iname '*.kdbx' \
         -o -iname '*.kdb' \) \
      -print

Do not print the full contents of every matching file. Inspect only the context required to classify the exposure.

### 7. Review network shares and deployment artifacts

For an approved accessible share, prioritize:

- Deployment scripts.
- Login scripts.
- Software-distribution folders.
- Backup files.
- Configuration exports.
- Database connection files.
- Unattended installation files.
- Group Policy preference artifacts.
- SCCM or application-source content.
- License files containing service credentials.
- Archived project directories.
- Old administrator scripts.

Use read-only access wherever possible.

Do not recursively download an entire share unless explicitly authorized and necessary. Prefer targeted file listing and selective retrieval.

### 8. Classify each candidate

Classify findings as:

| Classification | Meaning |
|---|---|
| Confirmed active | Independently verified as currently valid with approval |
| High-confidence exposed secret | Format and context strongly indicate genuine credential material |
| Historical secret | Present in history or backup but removed from current content |
| Revoked or expired | Confirmed no longer valid |
| Test or example value | Deliberately non-production placeholder |
| False positive | Pattern match is not authentication material |
| Unable to determine | Insufficient evidence without prohibited verification |

Do not call a secret active merely because it matches a known format.

### 9. Validate context without exposing the value

Review:

- Variable or configuration key name.
- Associated service.
- Environment such as development, test or production.
- Account or application identity.
- Permissions implied by surrounding configuration.
- Repository and commit.
- Whether the file is deployed or merely an example.
- Whether the same value appears elsewhere.
- Rotation or revocation evidence.

Prefer secret fingerprints, hashes or last-four-character references rather than full values.

### 10. Controlled verification

Secret verification requires explicit approval.

Before verification:

1. Confirm the destination is in scope.
2. Confirm that outbound verification is permitted.
3. Confirm the test will not alter data.
4. Use the least invasive endpoint.
5. Perform one request.
6. Avoid retrieving sensitive records.
7. Record the result.
8. Stop after establishing validity.

Do not reuse a discovered credential across multiple systems without separate approval.

### 11. Handle discovered secrets securely

Apply these controls:

- Redact scanner reports.
- Restrict evidence permissions.
- Do not commit evidence to Git.
- Do not place secrets in chat or task descriptions.
- Do not include full secrets in findings.
- Do not copy secrets into shell history.
- Avoid environment-variable leakage.
- Remove unnecessary working copies.
- Follow operator instructions for secure delivery.
- Record destruction or handover status.

Suggested permissions:

    chmod 0700 /workspace/evidence/secrets
    find /workspace/evidence/secrets -type f -exec chmod 0600 {} \;

## Evidence requirements

For every reported exposure, preserve:

- Repository, share or artifact source.
- File path.
- Relevant commit hash where applicable.
- Scanner and version.
- Rule or detector name.
- Redacted secret type.
- Environment and associated service.
- Evidence of deployment or use.
- Validity classification.
- Verification method where approved.
- Privileges or access implied.
- Rotation or revocation status.
- Testing limitations.

Do not retain the full secret unless necessary and explicitly approved.

## Finding standards

Clearly distinguish:

- Active exposed credentials.
- High-confidence but unverified secrets.
- Historical secrets that may not have been rotated.
- Private-key exposure.
- Sensitive configuration without credentials.
- Test values and false positives.
- Secret-management process weaknesses.

Severity should reflect:

- Current validity.
- Privilege level.
- Service exposure.
- Environment.
- Ease of discovery.
- Repository or share accessibility.
- Rotation status.
- Potential blast radius.

## Remediation guidance

Recommend:

1. Revoke or rotate exposed credentials.
2. Investigate logs for unauthorized use.
3. Remove secrets from the current source.
4. Rewrite repository history where appropriate.
5. Replace embedded credentials with a secret-management platform.
6. Apply least privilege.
7. Add pre-commit and CI secret scanning.
8. Prevent sensitive artifacts from entering backups or shares.
9. Document ownership and rotation schedules.
10. Retest using redacted scanning.

Removing a value from the latest commit does not invalidate it or remove it from history.

## Stop conditions

Stop and consult the operator when:

- The scan path includes unrelated repositories or personal files.
- A secret belongs to a third party or out-of-scope tenant.
- Verification would contact an unapproved provider.
- A privileged production credential is discovered.
- Sensitive records become accessible.
- Evidence cannot be stored securely.
- Authentication would alter data or trigger workflows.
- The target gate or egress proxy blocks verification.
