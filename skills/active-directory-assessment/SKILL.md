---
name: active-directory-assessment
description: "Use for authorized Microsoft Active Directory penetration testing involving domain discovery, LDAP, Kerberos, SMB, domain credentials, BloodHound collection, privilege relationships, delegation, password policy, Kerberoasting, AS-REP roasting and lateral-movement analysis. Uses NetExec, Impacket, BloodHound Python and native clients while preserving ARTEX scope, approvals and evidence controls."
---

# Active Directory Assessment

Assess an authorized Active Directory environment methodically, beginning with domain and identity discovery and progressing to credentialed enumeration and attack-path validation.

Use only credentials supplied by the operator or obtained within the explicitly authorized engagement. Do not expand testing to trusted domains, child domains, cloud tenants or adjacent networks unless they are separately confirmed in scope.

## Authorization requirements

Before testing, establish:

- Approved domain names and forests.
- Approved domain controllers and internal CIDR ranges.
- Supplied credentials and permitted account roles.
- Whether password-policy review is authorized.
- Whether Kerberoasting and AS-REP roasting are authorized.
- Whether password spraying is separately authorized.
- Whether BloodHound collection is permitted.
- Whether credential extraction is permitted.
- Whether lateral movement or privilege escalation may be validated.
- Prohibited systems, accounts and techniques.
- Testing windows and lockout safeguards.

Never infer authorization from domain trust, DNS relationships, shared credentials or network reachability.

## Operating constraints

| Activity | Default treatment |
|---|---|
| Root DSE and domain discovery | Low impact |
| Password-policy enumeration | Low impact |
| Authenticated LDAP and SMB enumeration | Low to moderate impact |
| BloodHound collection | Moderate; control collection methods and volume |
| Kerberoasting and AS-REP roasting | Requires explicit authorization |
| Password spraying | Requires separate approval and lockout analysis |
| SMB or NTLM relay testing | Requires a dedicated approved workflow |
| Credential dumping | Requires explicit authorization and a defined objective |
| Remote command execution | Requires explicit authorization and minimal validation |
| Persistence or domain-wide changes | Prohibited unless specifically approved |

Do not modify directory objects, group membership, delegation, certificate templates, GPOs or account settings merely to demonstrate possible impact.

## Workflow

### 1. Establish network prerequisites

Record:

- Domain DNS name.
- NetBIOS domain name.
- Domain-controller hostname and IP address.
- DNS server.
- Kerberos realm.
- Time difference between the worker and domain controller.
- Reachable AD protocols.

Useful checks include:

    dig _ldap._tcp.dc._msdcs.<domain> SRV
    dig _kerberos._tcp.<domain> SRV
    nmap -Pn -n -sV -p 53,88,135,139,389,445,464,636,3268,3269 <dc-ip>

Kerberos is time-sensitive. If authentication fails, distinguish clock skew, DNS failure, routing, invalid credentials and policy controls before drawing conclusions.

### 2. Confirm domain identity

Use controlled SMB and LDAP discovery:

    nxc smb <dc-ip>
    nxc ldap <dc-ip>

Record:

- Domain name.
- Hostname.
- Operating-system information.
- SMB dialect.
- SMB signing status.
- LDAP and LDAPS availability.
- Whether anonymous or guest access is possible.

Do not treat a banner alone as proof of a vulnerability.

### 3. Review password and lockout policy

With approved credentials:

    nxc smb <dc-ip> -u <user> -p <password> --pass-pol

Record:

- Minimum password length.
- Password history.
- Complexity requirements.
- Maximum and minimum password age.
- Lockout threshold.
- Lockout duration.
- Observation window.
- Fine-grained policy limitations.

Do not begin spraying based only on the default domain policy. Fine-grained password policies may apply to particular users.

### 4. Enumerate authenticated access

Validate the supplied account against approved services:

    nxc smb <targets> -u <user> -p <password>
    nxc ldap <dc-ip> -u <user> -p <password>

Where permitted, enumerate:

- Users and groups.
- Domain controllers.
- Computers and operating systems.
- Service principal names.
- Delegation settings.
- Local administrative access.
- Accessible shares.
- Sessions and logged-on users.
- Group Policy relationships.
- Protected Users and privileged groups.
- Accounts with password-not-required or no-preauthentication flags.

Use hashes, Kerberos tickets and certificates only when their use is explicitly authorized.

### 5. Collect BloodHound data

Start with the minimum collection needed to answer the assessment objective:

    bloodhound-python \
      -d <domain> \
      -u <user> \
      -p <password> \
      -ns <dns-server> \
      -dc <dc-hostname> \
      -c Group,Trusts,Container,ACL \
      --zip

Expand collection only when justified. High-volume session or local-admin collection can affect endpoints and should be controlled.

Preserve the resulting archive in `/workspace/evidence/bloodhound/`.

BloodHound paths are hypotheses. Validate every edge used in a reported attack path.

### 6. Assess Kerberos exposure

#### Kerberoasting

Where explicitly authorized:

    GetUserSPNs.py \
      <domain>/<user>:<password> \
      -dc-ip <dc-ip> \
      -request \
      -outputfile /workspace/evidence/kerberoast.hashes

Confirm that returned tickets correspond to active, in-scope service accounts. Offline cracking results must be tied to an engagement objective and handled as sensitive evidence.

#### AS-REP roasting

Where explicitly authorized:

    GetNPUsers.py \
      <domain>/<user>:<password> \
      -dc-ip <dc-ip> \
      -request \
      -outputfile /workspace/evidence/asrep.hashes

A returned hash confirms that Kerberos preauthentication is disabled for the affected account. Do not claim account compromise unless the password is recovered or another demonstrated control failure establishes impact.

### 7. Review SMB exposure

Assess:

- SMB signing requirements.
- SMBv1 exposure.
- Guest or anonymous access.
- Accessible shares.
- Sensitive files and deployment artifacts.
- Excessive write permissions.
- Administrative access.
- Relay preconditions.

Use minimal file operations. Do not modify or delete client data. For write validation, use a uniquely named benign marker and remove it after confirmation.

SMB signing not required is a relay precondition, not proof that a relay attack succeeded.

### 8. Analyze delegation and privilege relationships

Review:

- Unconstrained delegation.
- Constrained delegation.
- Resource-based constrained delegation.
- Accounts trusted for delegation.
- Machine-account quota.
- Excessive ACLs.
- Group nesting.
- Local administrative relationships.
- GPO control.
- Trust relationships.
- DCSync-capable permissions.

Report only paths whose material edges have been validated. Explain any edge that remains inferred or untested.

### 9. Validate privilege escalation minimally

Before attempting privilege escalation:

1. Identify the exact control weakness.
2. Confirm that the affected object and destination are in scope.
3. Determine whether validation requires a directory change.
4. Prefer read-only validation or an operator-approved lab reproduction.
5. Obtain approval before modifying an object or executing remotely.
6. Record the original state.
7. Revert any permitted test change.
8. Verify cleanup.

Do not create persistence, new privileged accounts or lasting directory changes.

## Evidence requirements

For every confirmed AD finding, preserve:

- Domain and affected host.
- Account context used for testing.
- Exact command with secrets redacted.
- Relevant tool version.
- UTC timestamp.
- Output supporting the finding.
- BloodHound edge or LDAP attribute where relevant.
- Preconditions and required privileges.
- Negative or control tests.
- Cleanup performed.
- Testing limitations.

Store evidence under:

- `/workspace/evidence/ad/`
- `/workspace/evidence/ldap/`
- `/workspace/evidence/smb/`
- `/workspace/evidence/kerberos/`
- `/workspace/evidence/bloodhound/`

## Finding standards

Clearly distinguish:

- Confirmed exploitable conditions.
- Misconfigurations with demonstrated exposure.
- Attack preconditions.
- Unvalidated BloodHound paths.
- Password-policy weaknesses.
- Informational domain observations.
- Tests blocked by scope or approval controls.

Do not claim domain compromise merely because a theoretical path exists.

## Stop conditions

Stop the affected activity and consult the operator when:

- A trusted or child domain is outside documented scope.
- Testing risks account lockout.
- A privileged or service account may be disrupted.
- Directory modification is required.
- Credential dumping or remote execution becomes necessary.
- Sensitive records exceed what is required to prove impact.
- An endpoint security control indicates disruption.
- The target gate or egress proxy blocks the request.
