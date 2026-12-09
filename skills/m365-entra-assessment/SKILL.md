---
name: m365-entra-assessment
description: "Use for authorized security assessment of Microsoft Entra ID, Azure AD and Microsoft 365 tenants, including administrative roles, users, groups, guests, applications, service principals, OAuth consent, Conditional Access, authentication methods, devices, external collaboration and identity attack paths. Uses ROADrecon and AzureHound for controlled read-only collection while protecting tokens and preserving ARTEX scope, evidence and approval controls."
---

# Microsoft 365 and Entra ID Assessment

Assess an approved Microsoft tenant using read-only identity collection, configuration review and evidence-backed attack-path analysis.

ROADrecon and AzureHound primarily assess Entra identity relationships. They do not provide complete coverage of Exchange Online, SharePoint Online, Teams, Intune, Defender or every Microsoft 365 security control. Clearly record collection and licensing limitations.

## Authorization requirements

Before authenticating, establish:

- Approved tenant ID and primary tenant domain.
- Client name and tenant owner.
- Approved test account.
- Account privileges and assigned licenses.
- Permitted authentication methods.
- Approved collection tools.
- Approved assessment window.
- Whether guest tenants are excluded.
- Whether application or service-principal assessment is permitted.
- Whether MFA and authentication-method collection is permitted.
- Evidence-retention and token-destruction requirements.

A domain discovered through federation, guest membership, application configuration or cross-tenant access is not automatically in scope.

Never authenticate to another tenant without explicit authorization.

## Operating constraints

Default to read-only collection.

Do not:

- Create or modify users, groups, roles, applications or service principals.
- Add application credentials, secrets or certificates.
- Grant admin consent.
- Change Conditional Access policies.
- Register or join devices.
- Modify authentication methods.
- Create subscriptions or deploy Azure resources.
- Replay, export or retain tokens beyond the approved assessment.
- Use refresh tokens, PRTs, session cookies or SAML assertions obtained from another person or device without explicit authorization.
- Perform password spraying or credential stuffing under this skill.
- Use ROADrecon `--evade`.
- Attempt to bypass MFA, Conditional Access, tenant restrictions or egress controls.

Treat access tokens, refresh tokens, PRTs, cookies and ROADtools authentication files as credentials.

## Coverage model

| Area | Primary evidence |
|---|---|
| Tenant identity | Tenant ID, verified domains and federation configuration |
| Privileged access | Directory roles, eligible assignments and administrative units |
| Users and groups | Account state, membership, ownership and privilege relationships |
| Guest access | Guest population, sponsors, group membership and role assignment |
| Applications | App registrations, service principals, owners and credentials metadata |
| OAuth consent | Delegated and application permissions, consent grants and privilege |
| Conditional Access | Policy coverage, exclusions, report-only state and targeting |
| Authentication | MFA registration evidence, authentication methods and legacy exposure |
| Devices | Entra registration, ownership, trust type and management state |
| Workload identity | Managed identities, service principals and workload permissions |
| Attack paths | AzureHound relationship analysis |
| Microsoft 365 workloads | Separate native review may be required |

Absence of collected data does not prove that a control is absent or secure.

## Workflow

### 1. Establish tenant identity

Record:

- Approved tenant ID.
- Primary and verified domains.
- Expected cloud environment.
- Test-account user principal name.
- Account type: member, guest or service principal.
- Assigned roles.
- Expected licenses.
- Source of authorization.

Confirm that the authentication prompt displays the expected tenant before completing sign-in.

Stop if the displayed tenant differs from the approved tenant.

### 2. Prepare a protected workspace

Use a task-specific directory:

```bash
umask 077
mkdir -p /workspace/entra/{auth,roadrecon,azurehound,evidence,report}
chmod 700 /workspace/entra /workspace/entra/auth
```

Store authentication material only under `/workspace/entra/auth`.

Do not store tokens in screenshots, reports, terminal transcripts or general evidence folders.

### 3. Authenticate with ROADrecon

Prefer an approved test account and device-code authentication:

```bash
TENANT_ID="<approved-tenant-id>"

roadrecon auth \
  --device-code \
  --tenant "$TENANT_ID" \
  --tokenfile /workspace/entra/auth/roadtools-auth
```

Before completing device authentication, verify:

- The Microsoft sign-in URL is legitimate.
- The displayed device code matches the current task.
- The tenant and account are approved.
- The requested client and permissions are consistent with the engagement.

Do not place passwords, access tokens or refresh tokens directly in shell history.

Do not use PRT, derived-key, session-key, SAML-token, cookie or refresh-token flows unless the operator has explicitly authorized that specific authentication material and method.

### 4. Collect ROADrecon data

Perform normal read-only collection:

```bash
roadrecon gather \
  --tokenfile /workspace/entra/auth/roadtools-auth \
  --database /workspace/entra/roadrecon/roadrecon.db \
  --tenant "$TENANT_ID" \
  --autotoken
```

If Azure PIM collection is unavailable, excessively slow or outside scope, document the limitation and use `--skip-azure`.

Use `--mfa` only when:

- Authentication-method collection is explicitly in scope.
- The account has the required privilege.
- The increased sensitivity of the resulting data is approved.
- The output can be protected appropriately.

Never use `--evade`.

Record warnings, permission failures and unavailable endpoints. Do not interpret incomplete collection as a secure result.

### 5. Review tenant identity and domains

Assess:

- Tenant ID and tenant type.
- Verified and federated domains.
- Default domain.
- Federation configuration.
- Unrecognized or stale domains.
- Cross-tenant access relationships.
- Tenant restrictions where evidence is available.

Confirm whether federated domains use expected identity providers and current signing configuration.

Do not attempt to modify or exploit federation settings.

### 6. Review privileged access

Identify:

- Global Administrators.
- Privileged Role Administrators.
- Conditional Access Administrators.
- Authentication Administrators.
- Application and Cloud Application Administrators.
- Exchange, SharePoint and Intune administrators.
- Privileged group owners.
- Permanent versus eligible assignments.
- Guest users with privileged roles.
- Service principals with privileged directory roles.
- Administrative-unit scoped roles.

Assess whether privilege is excessive, permanent, stale or poorly separated.

An eligible PIM assignment is not equivalent to an active assignment. Record activation requirements and evidence precisely.

### 7. Review users, groups and guests

Assess:

- Enabled and disabled accounts.
- Stale accounts.
- Accounts without expected ownership.
- Privileged group membership.
- Dynamic groups and sensitive membership rules.
- Nested privilege relationships.
- Group owners.
- Guest accounts.
- Guests in privileged or sensitive groups.
- Guests without an identifiable sponsor.
- External accounts with stale access.
- Accounts excluded from security policies.

Do not infer account compromise from account age, naming or guest status alone.

### 8. Review applications and service principals

Inventory:

- App registrations.
- Enterprise applications.
- Service principals.
- Application owners.
- Publisher verification.
- Credential metadata and expiry.
- Federated identity credentials.
- Managed identities.
- Multi-tenant applications.
- Disabled or abandoned applications.
- Applications with no accountable owner.

Review delegated and application permissions separately.

High-risk permissions include those permitting broad directory reads or writes, role management, application management, mail access, file access, group modification or impersonation.

A permission listed in an application manifest is not necessarily granted. Confirm:

1. The requested permission.
2. Whether tenant consent was granted.
3. Whether it is delegated or application permission.
4. The consenting principal.
5. The effective scope.
6. Whether the service principal is enabled.
7. Whether Conditional Access or other controls affect use.

Never grant consent to validate a finding.

### 9. Review Conditional Access

Where permissions allow, assess:

- Enabled policies.
- Report-only policies.
- Disabled policies.
- Included users, groups, roles and workloads.
- Excluded users, groups and emergency accounts.
- Guest and external-user coverage.
- Administrative portal coverage.
- Legacy authentication blocking.
- MFA requirements.
- Authentication strength.
- Device compliance requirements.
- Sign-in risk and user risk controls.
- Session controls.
- Geographic or named-location conditions.

Do not claim that MFA is absent solely because Conditional Access data could not be collected.

Distinguish:

- Policy configured.
- Policy enabled.
- Principal targeted.
- Principal excluded.
- Policy actually evaluated.
- Control successfully satisfied.

### 10. Review authentication posture

Where authorized evidence is available, assess:

- MFA registration coverage.
- Authentication methods.
- Phishing-resistant method adoption.
- Temporary Access Pass configuration.
- Self-service password reset.
- Combined registration.
- Legacy authentication exposure.
- Emergency-access account controls.
- Privileged-account authentication strength.
- Service accounts exempted from interactive controls.

Do not expose telephone numbers, personal email addresses, secrets or full authentication-method details unnecessarily.

### 11. Collect AzureHound data

First inspect the installed command syntax:

```bash
azurehound list --help
azurehound configure --help
```

Use an approved JWT, refresh token or supported configuration method. Avoid placing tokens directly in command history or process arguments where practical.

Write collection output under:

```text
/workspace/entra/azurehound/
```

Confirm that the collection applies to the approved tenant before analysis.

AzureHound data is a relationship dataset. A graph path is an attack hypothesis until each edge, permission and prerequisite is verified.

### 12. Analyze identity attack paths

Review paths involving:

- Privileged role membership.
- Group ownership.
- Application ownership.
- Service-principal ownership.
- OAuth permissions.
- Directory-role assignments.
- Managed identities.
- Guest relationships.
- Cross-tenant access.
- Device ownership or administration.
- Escalation from low-privilege identities to privileged principals.

For every candidate path:

1. Confirm every relationship from source data.
2. Identify required authentication and privileges.
3. Determine whether the relationship is current.
4. Check whether the permission is effective.
5. Consider Conditional Access and PIM requirements.
6. Distinguish configuration risk from demonstrated exploitation.
7. Use the minimum validation needed.

Do not perform privilege escalation solely because a graph path exists.

### 13. Review workload coverage gaps

Record whether the assessment included separate review of:

- Exchange Online.
- SharePoint Online and OneDrive.
- Microsoft Teams.
- Intune.
- Defender products.
- Purview.
- Azure subscriptions and resource RBAC.
- Microsoft Graph security settings.
- Secure Score.
- Audit and sign-in logs.

ROADrecon and AzureHound results alone must not be described as a complete Microsoft 365 security assessment.

## Evidence requirements

Preserve:

- Approved tenant ID and domain.
- Collection date and UTC time.
- Tool and version.
- Test-account identifier and privilege level.
- Authentication method used.
- Exact collection commands with secrets removed.
- Database and export hashes.
- Permission and endpoint failures.
- Licensing limitations.
- Relevant object IDs and display names.
- Effective assignments and consent evidence.
- Screenshots with tokens and personal data redacted.
- Analysis supporting each claimed attack path.
- Cleanup confirmation.

Never include:

- Access tokens.
- Refresh tokens.
- PRTs.
- Session cookies.
- Client secrets.
- Private keys.
- Complete authentication-method data.
- Unnecessary personal information.

### Cleanup

At the end of the approved assessment:

1. Confirm required evidence has been exported and redacted.
2. Hash retained evidence.
3. Delete ROADtools authentication files.
4. Delete temporary AzureHound token or configuration files.
5. Remove transient shell variables.
6. Confirm that no application, consent, account or tenant configuration was changed.

Example:

```bash
unset TENANT_ID AZUREHOUND_JWT AZUREHOUND_REFRESH_TOKEN
rm -f /workspace/entra/auth/roadtools-auth
```

Do not delete retained assessment evidence unless required by the engagement evidence plan.

## Finding standards

Report a finding only when:

- The tenant and objects are in scope.
- The configuration is directly supported by evidence.
- Effective permissions were distinguished from requested permissions.
- Required roles, licenses and authentication conditions are known.
- Conditional Access and PIM effects were considered.
- The attack path is technically valid.
- Impact is not overstated.
- Sensitive evidence is appropriately redacted.

Clearly distinguish:

- Confirmed security weaknesses.
- Excessive but unexploited privilege.
- Attack-path hypotheses.
- Policy coverage gaps.
- Stale identities or applications.
- Collection limitations.
- Informational observations.

## Stop conditions

Stop and inform the operator when:

- Authentication opens an unapproved tenant.
- The test account has unexpected privilege.
- Authentication requires an unapproved method.
- Collection would require modifying tenant configuration.
- Additional Graph permissions or admin consent are required.
- A token, secret or private key is exposed unexpectedly.
- The operation would affect users, devices or workloads.
- Another tenant or customer environment becomes involved.
- The target gate or egress proxy blocks the request.
- Tenant instability or abnormal service behaviour is observed.
- The engagement scope does not cover the requested Microsoft 365 workload.
