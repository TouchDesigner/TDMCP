# Security and privacy

# Security

The server exposes `execute_code`. Treat reaching it as equivalent to a shell on your machine.

## What a connection means

A client you allow has **full control of TouchDesigner**, and through it everything your user account can reach: your project, your files, the network. The security boundary is the connection itself, decided at the consent panel. There is no safe subset of tools behind it.

- **Every tool that changes something can carry code.** `execute_code` is the obvious one, but a parameter can be given a Python expression with `set_parameters`, a DAT can be filled with a script or a callback with `set_dat_content`, and operators can be created and wired into something that runs. TouchDesigner evaluates all of it.
- **Only the read-only tools are data only:** listing and inspecting operators, reading parameters and DATs, errors, cook times, docs and captures.
- **`save_project` writes where it is told.** It can save the project to any path your account can write, and replace a file there when asked to overwrite.
- **So a tool allowlist does not make a connection safe.** A proxy or policy that permits `set_parameters` as "values only" permits code. If you need to limit what an agent can do, limit which clients may connect, run TouchDesigner under an account with less access, or work on a copy of the project.
- **Whoever steers the agent steers TouchDesigner.** A prompt hidden in a file or a web page the agent reads can ask it to act. Allow only clients you started yourself, and watch what they do: the network editor follows and flashes every operator an agent touches, and every change is an undo step.

## Settings

**Server Address Scope** controls who can:

- **Localhost only** (default) — any address outside loopback (`127.0.0.0/8`, `::1`) is refused `403 Forbidden` before routing, authentication or any tool runs. On TD 2025.33060+ the socket is also bound to `127.0.0.1`, so a port scan from another host sees nothing.
- **All interfaces** — non-loopback clients are answered **only when Ask for authentication and Use HTTPS are both on**. Either one off and off-host requests are refused `403`. Unauthenticated LAN access would hand out `execute_code`; un-TLS'd LAN access would put bearer tokens on the wire in cleartext.

**Origin checking** is always on. A request carrying an `Origin` header that is neither loopback nor this server's own origin is refused `403`. This is what stops a web page you have open from reaching the server on your behalf.

**The component protects itself from its own tools.** Its parameters are the settings on this page, and its pulses install skills, clear registrations and update the server. Tools that change things (`set_parameters`, `pulse_parameter`, `edit_operator`, `delete_operator`, `create_operator`, `build_network`, `wiring`, `set_dat_content`, `edit_custom_parameters`, the layout tools, and the `pre_pulses` of `view_operator` and `inspect_values`) refuse any target that is the component or inside it, with a `self_path` error, however the path is written. A target of the wrong type, such as an integer where a path string belongs or a batch sent as a string, is refused the same way rather than passed on, since TouchDesigner's `op()` also takes integer ids. Read-only tools still see it, so an agent can inspect the server. This stops an agent, whether prompt-injected or just over-eager, from turning off authentication or pointing **Skills Repo** at another repository with an ordinary tool call. It does not cover `execute_code`, which runs Python inside TouchDesigner and can reach anything; that is why `execute_code` is treated as a shell above. Parameter expressions and Python DATs written outside the component are Python too, and sit with `execute_code` outside this fence.

**Auto-accept deletion** is on by default. With it off, `delete_operator` asks before it deletes, in TouchDesigner's modal message box: while that box is open the server answers no client at all, and nothing times it out, so an unattended agent stalls every connected client until someone clicks. The question also protects little: a client that can delete can already run `execute_code`, and a deletion is one undo step. Turn it off if you want to approve each deletion yourself while you watch an agent work. The consent panel does not have this limit; it is non-modal.

**Authentication** is on by default: OAuth 2.1 with PKCE and a consent panel inside TouchDesigner. Nothing on the machine gets control without a person clicking Allow in that panel. With **Ask for authentication** off, anything running on the computer can use the server without asking; the component says so in the textport when the server starts and when the setting is switched off, and `project_info` reports it. If you updated from 1.1.55 or earlier with the Update button, check this setting: it shipped off until 1.1.56, and Update keeps your settings. The panel is a small floating window, not a modal dialog: the server keeps answering other clients while it is open, a request nobody answers expires after five minutes, and when the same application asks twice at once, as Claude Desktop does on connect, one answer covers both. It appears once per client per TouchDesigner session: a client you have allowed gets its later authorizations without another dialog until TD restarts, you press **Revoke Access**, or you clear registrations. **Revoke Access** on the Storage page ends every session at once: tokens are dropped, every client must sign in and be allowed again, and registrations are kept. **Clear Registrations** does the same and also forgets the clients, which the Claude Desktop bridge cannot recover from on its own. Use Revoke Access to cut off access; the two are compared in [Revoke Access or Clear Registrations](setup-advanced.md#ending-access-revoke-access-or-clear-registrations). Access tokens last 24 hours and survive a TD restart; they live per port in the TDMCP state folder (`oauth_tokens_<port>.json`) beside the client registrations (`oauth_clients_<port>.json`), so every project served on that port shares them and a Save As changes nothing. Details in [OAuth](setup-advanced.md#oauth).

# Privacy

TDMCP collects nothing and sends nothing home. Everything below stays on your machine and is yours to delete.

- **No telemetry, no analytics, no account.** The component and the Claude Desktop bundle do not log or transmit tool calls, parameters, code, or any conversation content.
- **Outbound connections, two, and none at startup:** GitHub (`github.com`, `api.github.com`) when you pulse **Install Skills** with no local source, or **Update** on the About page; `docs.derivative.ca` when `get_docs` falls back to the live wiki for an article the local copy installed with TouchDesigner lacks. That lookup sends only the page name or search term.
- **Local state:** OAuth client registrations, a per-port event log and the capture cache live in one folder beside TouchDesigner's own preferences: `%LOCALAPPDATA%\Derivative\TDMCP` on Windows, `~/Library/Application Support/Derivative/TDMCP` on macOS. Nothing is written beside the project. Access tokens are kept in the same folder for their 24-hour lifetime, in a file only your user account can read. The component's **Storage** page shows these paths, opens the folder, and clears each one; deleting the folder resets TDMCP. The Desktop bundle's `mcp-remote` keeps its own OAuth state in `~/.mcp-auth`.
- **The bridge talks to TouchDesigner on `127.0.0.1` only** and cannot be pointed elsewhere.

Derivative's privacy policy covers the website and services: <https://derivative.ca/privacy>. Privacy questions: info@derivative.ca.
