---
name: network-service-assessment
description: "Use for authorized network and infrastructure penetration testing involving IP addresses, CIDR ranges, hosts, ports, operating-system fingerprinting, service enumeration, exposure analysis and vulnerability validation. Uses controlled Nmap and protocol-specific workflows while preserving ARTEX scope, egress, evidence and approval controls."
---

# Network Service Assessment

Assess approved hosts and network services systematically. Begin with low-impact discovery and progress to protocol-specific validation only when supported by evidence.

Use ARTEX's target gate, egress proxy, task workspace, evidence store and approval controls. A discovered host, DNS name, redirect, certificate name or adjacent address is not automatically in scope.

## Authorization and scope

Before sending traffic, establish:

- Approved IP addresses and CIDR ranges.
- Approved domains and hostnames.
- Excluded hosts and services.
- Permitted testing window.
- Rate and concurrency limits.
- Whether UDP scanning is permitted.
- Prohibited techniques.
- Production sensitivity and stop conditions.

Never scan beyond registered Task Scope.

If the egress proxy blocks a destination, record the blocker and ask the operator to resolve the scope. Never attempt to bypass the control.

## Safety classifications

| Activity | Default treatment |
|---|---|
| DNS resolution and limited TCP connection checks | Low impact |
| Targeted TCP port discovery | Low to moderate impact |
| Version detection and safe NSE scripts | Moderate impact |
| Full TCP scan | Confirm scope and time budget |
| UDP scan | Start with a limited targeted set |
| Authentication testing | Requires supplied credentials or explicit authorization |
| Password spraying or default-password testing | Requires separate approval and strict limits |
| Vulnerability exploitation | Requires a specific hypothesis and minimal PoC |
| Denial-of-service or stress testing | Prohibited unless explicitly authorized |

Do not indiscriminately use Nmap script categories such as `dos`, `intrusive`, `brute` or `exploit`.

## Workflow

### 1. Normalize targets

For every target, record:

- Original operator-supplied target.
- Resolved IP address.
- Scope basis.
- Known hostname or virtual host.
- Environment and owner where known.
- Testing restrictions.

Use `getent`, `dig`, `host` or `nslookup` for resolution. Preserve both the hostname and IP address where TLS SNI or virtual hosting may affect results.

### 2. Select a discovery strategy

Do not assume that failure to respond to ICMP means a host is offline.

For a small approved target set, use targeted discovery:

    nmap -Pn -n --top-ports 1000 --open -T3 -oA discovery <target>

For an approved internal subnet where host discovery is permitted:

    nmap -sn -n -PE -PS22,80,443,445,3389 -PA80,443 \
      -oA host-discovery <cidr>

Treat discovery results as leads requiring validation.

### 3. Perform TCP port discovery

Start with common ports:

    nmap -Pn -n --top-ports 1000 --open -T3 \
      -oA tcp-top <target>

Where full TCP scanning is permitted:

    nmap -Pn -n -p- --open -T3 --max-retries 2 \
      -oA tcp-full <target>

Avoid aggressive timing against fragile appliances, printers, AV equipment, industrial systems and legacy servers.

### 4. Enumerate identified services

Run service detection only against discovered ports:

    nmap -Pn -n -sV --version-light -p <ports> \
      -oA service-enum <target>

Use targeted safe scripts:

    nmap -Pn -n -sV \
      --script=banner,http-title,http-headers,ssl-cert,ssl-enum-ciphers \
      -p <ports> -oA targeted-enum <target>

Select further testing according to the identified protocol.

| Service | Useful validation |
|---|---|
| HTTP/HTTPS | HTTPX, Nuclei, curl, FFUF, Katana and Playwright |
| DNS | Recursion, version exposure and approved zone-transfer testing |
| SMB | Dialects, signing requirements, authentication and approved share enumeration |
| LDAP | Anonymous bind, root DSE and TLS configuration |
| SSH | Banner, algorithms, authentication exposure and `ssh-audit` |
| SNMP | Version exposure and explicitly authorized community testing |
| NFS | Exported paths and access restrictions |
| Database | Version, TLS and approved authentication checks |
| RDP | Protocol exposure, TLS and NLA configuration |
| Mail | Banner, relay configuration and TLS posture |

### 5. Perform limited UDP assessment

Begin with approved high-value ports:

    nmap -Pn -n -sU \
      -p 53,67,68,69,123,137,161,162,500,623,1434,1900,4500,5353 \
      --version-light --max-retries 2 -T3 \
      -oA udp-targeted <target>

Do not report `open|filtered` as a confirmed exposed service. Require a protocol response or other supporting evidence.

### 6. Validate suspected vulnerabilities

A product name or version match is not proof of vulnerability.

For every suspected issue:

1. Confirm the affected service and version where possible.
2. Identify the precise vulnerable condition.
3. Consider configuration and backported patches.
4. Use a safe, targeted validation method.
5. Capture a negative or control result where practical.
6. Demonstrate only the minimum impact necessary.
7. Record cleanup and testing limitations.

Treat Nuclei output as a lead until its request, response and claimed impact have been reviewed.

### 7. Preserve evidence

Record:

- Exact command and tool version.
- Target address, hostname and port.
- UTC timestamp.
- Raw output files.
- Relevant requests and responses.
- Authentication context.
- Evidence supporting the claimed impact.
- Discrepancies between different tools.
- Testing limitations.

Store output under:

- `/workspace/recon/`
- `/workspace/nmap/`
- `/workspace/http/`
- `/workspace/evidence/`

Do not unnecessarily place passwords, tokens or sensitive records in commands or evidence.

## Finding requirements

Report a vulnerability only when:

- The target is in scope.
- The service is reproducibly reachable.
- The insecure condition is demonstrated.
- Evidence supports the stated impact.
- Reasonable false-positive explanations were considered.
- Severity reflects actual prerequisites and exposure.

Clearly distinguish:

- Confirmed vulnerabilities.
- Security misconfigurations.
- Exposed but expected services.
- Informational observations.
- Unverified version-based leads.

## Stop conditions

Stop the affected activity and inform the operator when:

- A destination is outside registered scope.
- Scanning causes instability or abnormal latency.
- A fragile or safety-sensitive system is identified.
- Testing could alter or delete data.
- Exploitation requires persistence or lateral movement beyond scope.
- Rate limits or third-party infrastructure become involved.
- The target gate or egress proxy blocks the request.
