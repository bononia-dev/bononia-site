---
title: "Always-on agent"
---

Bononia can install one project-bound **Herdr + OMP** runtime on a machine. Herdr keeps the
terminal and OMP processes alive when a client disconnects; OMP may use a cloud provider or a
local model server. The runtime runs as the dedicated, non-root `herdr-agent` account.

## Install

The host must already be assigned to an active project, and only admins can install it. In
the machine panel, use **Install Herdr + OMP** in the *Always-on agent* card, install
`community/herdr-omp` like any other app, or run:

```sh
bononia machine agent enable <machine>
```

Bononia installs pinned official Herdr and OMP release binaries, verifies their SHA-256
checksums, enrolls the installation once and starts the headless Herdr server. At most one
active installation exists on a machine.

## Connect from another device

Herdr opens no additional network port. Every authorized project tester connects to the
installation host through its existing Bononia SSH interface and personal project certificate:

```sh
bononia connect <project>
herdr --remote ssh://herdr-agent@<project>-<machine> --session bononia-agent
```

An SSH-only desktop or mobile terminal can attach without a local Herdr client:

```sh
ssh -t -l herdr-agent <project>-<machine> herdr --session bononia-agent
```

The tester principal is accepted for `herdr-agent` only on the installation host. Other project
machines accept only the installation's own principal for that account.

### Devices without the bononia client (attach keys)

A phone or tablet SSH app cannot fetch Bononia certificates. An admin can register its public
key on the installation instead (panel: *Always-on agent → Attach public keys*, or CLI). Generate
the key on the device and submit only its public `.pub` file or the SSH app's public key; the
private key must never leave the device. Saving in the panel replaces the entire list:

```sh
bononia machine agent keys <machine> --key-file phone.pub   # replaces the list
bononia machine agent keys <machine> --clear                 # removes every key
```

The device then connects directly to the machine's connect address and bononia SSH port
(the machine's *SSH port*, default 2222; no extra port is opened):

```sh
ssh -t -p 2222 herdr-agent@<connect-host> herdr --session bononia-agent
```

Accepted are single-line Ed25519 and ECDSA keys (including `sk-` security keys) without
options, at most 32. They work only for `herdr-agent` on the installation host, are rendered
with `restrict,pty` (no port, agent or X11 forwarding), stop working when the project is no
longer active or the installation is revoked, and are still subject to the project's
`sshAllow` source addresses. Reaching the port from outside your network needs a VPN or a
port forward that you set up yourself. Only key fingerprints are written to the audit log.

## Project access

The installation receives one long-lived `bona_` token. It is generated during enrollment,
kept on that host in a root-only directory (`/var/lib/bononia-agent-installation`, hidden from
the Herdr service). The server stores its hash and temporarily keeps an encrypted recovery
copy for enrollment retries until the bootstrap expires. The token cannot access normal user,
admin or machine-agent APIs.

Every ten minutes a hardened root service uses that token to request a 15-minute SSH
certificate for a **newly generated** Ed25519 key and hands key, certificate and SSH
configuration to `herdr-agent`. A key copied out of the session therefore stops working when
its certificate expires.

Whoever attaches to Herdr works as the agent: Herdr panes are shells of `herdr-agent` with its
current project-wide SSH access and the OMP provider credentials. Only grant attach access
(project tester role or attach keys) to people you would let run the agent yourself.

The certificate itself is issued as follows. The server derives the project from the installation record; the runtime cannot
choose another project. Its generated SSH configuration contains every active machine currently
assigned to that project and uses the `herdr-agent` account. Effective commands and additional
privileges still come from the server-managed project policy.

## Upgrade precautions

The SSH certificate principal prefix remains `bononia-agent:`; the binary, service, state paths
and Herdr session name are unchanged. Upgrade the machine agent and template together: older
agents do not render attach keys for `herdr-agent`. A machine with the old managed account blocks
the new desired state until an operator plans and performs the transition; removing the old account
can terminate existing sessions. There is no automated safe migration or coordinated rolling upgrade;
an already installed template may require deliberate reinstallation. Back up and inspect old homes and workspace ownership before
any manual migration; no credentials or workspace data are migrated automatically. An unrelated
existing `herdr-agent` account blocks desired-state application, and an existing workspace owned
by another user blocks template installation. Resolve collisions deliberately before rollout.
While application is blocked, previously applied access and policy changes, including key
revocation, may remain in effect; isolate affected machines if immediate revocation is required.

## Revoke

Use the panel or:

```sh
bononia machine agent disable <machine>
```

Revocation immediately prevents new certificates and removes the managed app from desired
state. An already issued certificate remains usable until its remaining lifetime ends, at most
15 minutes, and an existing SSH connection is not forcibly terminated. Unassigning, moving or
removing the host, or archiving its project, performs the same revocation automatically. A later
installation receives a new identity and token.

Provider credentials belong to OMP and remain separate from the Bononia installation token.
Using a cloud model may still send prompts and command output to that provider.
