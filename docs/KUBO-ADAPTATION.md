# KUBO adaptation assessment

## Current foundation

Pixel Office is a Node 20+ application with an Express and WebSocket server (`src/server/`) and a vanilla JavaScript pixel-office UI (`web/`). It persists employee profiles, Markdown memory, chats, tasks, events and runtime state to disk. Employees use Claude, Codex, Gemini or OpenRouter and resume provider sessions where those providers support it.

This makes it a strong local-first base for KUBO: the office view, employee/task model, board, status/activity UI and provider abstraction are already shared by every browser client through one local API.

## KUBO foundation delivered

- The package and command are named `kubo`.
- Project and global KUBO data locations are `.kubo/` and `~/.kubo/`, with `KUBO_HOME` for an alternate global data location.
- The browser UI is branded KUBO and includes an installable PWA manifest plus a same-origin offline shell cache.
- The existing server remains loopback-only by default. Remote network listening is intentionally not enabled until authentication and pairing are implemented.

## First employee onboarding

The onboarding flow reuses the existing employee directory, memory file, runtime, desk assignment, activity log and WebSocket roster. It does not maintain a second employee record.

Plain-English employee briefs are converted into a constrained configuration plan: a role, responsibilities, safe default instructions, personality, visual identity and the best currently connected model. The first version uses curated role templates and a custom-role fallback rather than spending a provider call during setup. It never adds integrations, credentials or elevated permissions. A saved onboarding request is idempotent, so retrying it returns the same employee.

The roster now distinguishes a quiet employee that has an available model (**Online**) from one whose configured provider is unavailable (**Offline**); the existing runtime states remain the source of truth for **Working** and **Needs attention**.

## Architecture for V1

```text
Built-in display / mobile PWA
              |  HTTPS or local HTTP during setup
              v
     KUBO local API + WebSocket server
              |
   local filesystem: config, employees, memory, tasks, history
              |
  provider adapters: Codex | Claude | Gemini | OpenRouter
```

The device and mobile views must use the same API, database/filesystem state and agent runtime. The PWA is a second responsive surface, not a separate agent system.

## Remaining V1 work

1. Add authenticated LAN access, one-time QR pairing and secure session cookies before setting the server host to the Raspberry Pi LAN interface.
2. Add a mobile-specific responsive navigation layer for employee, task, chat, results and settings views.
3. Add a startup service and kiosk browser configuration for Raspberry Pi OS; set `kubo.local` via mDNS.
4. Add restart-safe queued task recovery and an explicit offline/retry state for cloud-dependent work.
5. Restrict filesystem/shell permissions for production employees and encrypt provider secrets at rest.
6. Validate the complete flow on Raspberry Pi 5: display performance, thermal stability, reconnects and 1/3/5 concurrent agents.

## Raspberry Pi guidance

Use Raspberry Pi OS 64-bit with Node 20 or later. Run the server as an unprivileged `kubo` system user. Keep model inference external through configurable providers such as OpenRouter; local data and all KUBO control surfaces remain on the device.
