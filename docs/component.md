# Component reference

Everything on the TDMCP component, page by page, plus the tools it serves and
where the skills land. The [README](../README.md) is the short version.

# Parameters

Six pages: **MCP**, **Skills**, **Tune**, **Docs**, **Storage**, **About**.

## MCP — server and agent setup

| Parameter | Notes |
| --- | --- |
| **Active** | Start and stop the server |
| **Port** | Default `13316`. Changing it restarts the server on the new port, ends every session on the old one, and loads the registrations and tokens kept for the new port; the Storage page follows |
| **Server Name** | The name clients register the server under. Default `touchdesigner` |
| **Server Address Scope** | `Localhost only (127.0.0.1)` (default) or `All interfaces (LAN/remote)`. See [Security](security.md#security) |
| **Use HTTPS** | Optional TLS. See [HTTPS](setup-advanced.md#https) |
| **Certs Folder** | Optional override for where the cert lives |
| **Ask for authentication** | On by default. OAuth 2.1 with a consent panel inside TouchDesigner. See [Security](security.md#security) |
| **Auto-accept deletion** | On by default: `delete_operator` deletes without asking. Turn it off to approve each deletion yourself. The confirmation is the only dialog a tool raises, and it is modal: the server answers nothing while it is open, so leave this on for unattended installs. See [Security](security.md#security) |
| **Install For** | Which agent to set up. Default Claude Code. Pick **Claude Desktop (Code tab)** for the Code tab inside Claude Desktop, which needs the bridge form of the command (see [Claude Desktop Code tab](claude-desktop.md#claude-desktop-code-tab)) |
| **Install Scope** | Rebuilt per agent to the scopes it supports. Default `Local — this folder, private to you`. Project and local scope install at the **project root**: the nearest folder above the `.toe` that holds `.git`, or the `.toe` folder when there is none. Override it with **Project Root** on the Skills page |
| **Add MCP** / **Remove MCP** | Read-only, generated for the current selection. Claude Code with the TDMCP plugin synced from your claude.ai account is already connected on port 13316 and needs neither; registering as well lists every tool twice (see [Claude Code and the plugin](claude-desktop.md#claude-code-and-the-plugin)) |
| **Install Skills** | Install for the current Install For × Install Scope. For a Claude client whose account plugin already provides the `td-*` skills it installs nothing, since a second copy lists every skill twice; set **Skills Source** or **Skills Version** to install a separate copy anyway |
| **Skills Status** | Read-only. What is installed for that selection, and for project or local scope the folder it resolved to; the tooltip lists resolved directories. Reads `Provided by the account plugin` with its skills version when the selected Claude client gets the skills from the plugin and nothing is installed on disk. Warns when the selected agent loads `td-*` skills from more than one place, such as a project copy over the user install or a claude.ai account plugin; see [Skills listed twice](troubleshooting.md#skills-listed-twice-or-the-agent-follows-old-instructions) |

**Running two TouchDesigner instances at once?** Give each component a different **Server Name**. Clients resolve one entry per name, so two servers both called `touchdesigner` means one silently shadows the other and your agent drives the wrong project.

## Skills — content, overrides and cleanup

| Parameter | Notes |
| --- | --- |
| **System prompt DAT** | The DAT served to clients as MCP `instructions`. Defaults to `./system_prompt` |
| **Skills Source (blank = latest release)** | Blank downloads the latest published release. A path is used only when it resolves to a TDMCPSkills checkout; a stale path falls back to the release with a note |
| **Skills Repo or Archive URL** / **Skills Version** | Override the repo (`owner/name`, a direct archive URL, or `file://`) and pin a release tag. Blank means `TouchDesigner/TDMCPSkills` at its latest release |
| **Project Root (blank = git root)** | Where project- and local-scope skills go: the folder your agent starts in. Blank finds the nearest `.git` above the `.toe`. A relative path resolves against the `.toe` folder |
| **Host Override DAT** | A DAT of JSON host records layered over the shipped registry. See [Adding an agent](setup-advanced.md#adding-an-agent) |
| **Installed Locations** | Read-only. Every registry destination currently holding skills. One directory serving two clients is listed once, with both named. An install beside the `.toe` when the project root is elsewhere (where releases before 1.1.57 put project skills) shows as `beside .toe, not loaded`; **Uninstall Scope: All agents — this project** removes it. Claude account plugins that ship `td-*` skills are listed as `account plugin, not managed`: shown so you know they load, never removed by the component |
| **Uninstall Scope** | `Current selection only (MCP page)` · `All agents — this project` · `All agents — global` · `All agents — everywhere` |
| **Uninstall Skills** | Remove the skills this component installed, per the manifests it wrote |

> **Every Uninstall Scope except the first ignores Install For** and sweeps every agent at that scope. Read **Installed Locations** before a wide uninstall.

## Tune — rate limiting and visual feedback

**Rate limiting** (`Enable` on, `Slow Threshold` 5.0s, `Cooldown` 1.0s) throttles after a slow tool call. **Inline Images (base64)** (off), **Image Cache Path** (blank) and **Request Log** (off) control image return and logging. Inline Images on sends every capture inline to every client. Off, a Claude Desktop Cowork session still gets images inline, and Claude Code and other clients get the path of a PNG; see [Images in Claude Desktop](claude-desktop.md#images). The path is under blank means the TDMCP state folder, `cache/<port>`, cleared when the server starts; a relative path is beside the project; an absolute path is used as given. **Node following** (`Follow Active`, `Follow Time`, `Highlight Nodes`, `Color Time`, `Color Delay`) drives the pan and highlight behaviour.

## Docs — documentation source

**Docs Source** selects where `get_docs` reads from: `Auto (local if installed)` (default), `Web (docs.derivative.ca)`, or `Local only`. **Local Docs Path** points at an offline copy. **Status** is read-only.

## Storage — what TDMCP writes, and where

Everything TDMCP keeps on your machine lives in one folder beside TouchDesigner's own preferences: `%LOCALAPPDATA%\Derivative\TDMCP` on Windows, `~/Library/Application Support/Derivative/TDMCP` on macOS. Nothing is written beside your project. This page shows the exact paths for the running port and lets you open or clear them.

| Parameter | Notes |
| --- | --- |
| **State Folder** / **Open Folder** | The folder itself. **Open Folder** reveals it in Explorer or Finder |
| **Connected Clients** | Read-only. Clients that sent a request in the last 10 minutes, most recent first, with the name and version each reports; the Claude plugin shows as `via plugin <version>`, on one line for Claude Desktop and Claude Code together, since they share the plugin's sign-in. Told apart by registration with **Ask for authentication** on, by User-Agent with it off. See [Several clients on one instance](setup-advanced.md#several-clients-on-one-instance) |
| **Revoke Access** | Ends every session on the port but keeps the registrations: drops the access tokens and `oauth_tokens_<port>.json`, and forgets which clients you allowed. Each client signs in again on its next request and the consent panel asks again. The everyday way to cut off access; clients that cache their id, like the Claude Desktop bridge, recover without help. See [Revoke Access or Clear Registrations](setup-advanced.md#ending-access-revoke-access-or-clear-registrations) |
| **Registrations** / **Clear Registrations** | `oauth_clients_<port>.json`: which clients have registered, as public ids and names, no secrets. Beside it, `oauth_tokens_<port>.json` holds their live access tokens. Clearing empties the registrations file, removes the token file and ends every session on the port; clients register and consent again. Claude Desktop's bridge also needs its own cache cleared, see [Claude Desktop problems](troubleshooting.md#claude-desktop-problems). To end sessions without forgetting the clients, use **Revoke Access**; the two are compared in [Revoke Access or Clear Registrations](setup-advanced.md#ending-access-revoke-access-or-clear-registrations) |
| **Logs** / **Clear Logs** | `logs/tdmcp_<port>.log`, plus one rotated `.1`: authentication and session events, never tool payloads. Clearing removes every log file |
| **Capture Cache** / **Clear Cache** | `cache/<port>/`: `view_operator` PNGs returned as a path rather than inline. Emptied automatically when the server starts |
| **Status** | Read-only. What the last action did |

Delete the whole folder to reset TDMCP. It is recreated on the next start.

## About

**Help** opens this repository. **Update** checks for a newer release and tells you whether you need it; if there is one it asks first, then replaces the component in place and keeps your settings. **Version** and **.tox Save Build** are what to quote in a bug report.

# Tools

26 tools, as the agent sees them.

| Tool | What it does |
| --- | --- |
| `project_info` | Project, panes and server details: the first call in any session. |
| `list_operators` | List the operators inside a component. |
| `search_operators` | Find operators by type, family or name across the project. |
| `get_operator_info` | Type, position, size, non-default parameters and connections of one operator. |
| `get_connections` | Wiring of an operator, or the whole signal flow of a component. |
| `get_help` | Parameter names, types and menu values for operator types. |
| `get_docs` | TouchDesigner documentation: the Python API and operator articles. |
| `get_parameters` | Read parameter values from one or more operators. |
| `set_parameters` | Set parameter values on one or more operators. |
| `pulse_parameter` | Pulse a pulse-type parameter. |
| `edit_custom_parameters` | Add, edit, sort, rename or delete custom parameters on a COMP. |
| `create_operator` | Create an operator with its position and parameters. |
| `build_network` | Create and wire several operators in one call. |
| `wiring` | Connect or disconnect operators. |
| `edit_operator` | Rename, copy, move, retype, reposition, flag or color an operator. |
| `reposition_operators` | Move several operators in one call. |
| `delete_operator` | Delete an operator. |
| `annotation` | Create or edit network box annotations. |
| `get_dat_content` | Read a DAT's text or table. |
| `set_dat_content` | Write or edit a DAT, optionally synced to a file in the project folder. Editing a synced DAT rewrites its file. |
| `get_errors` | Cooking errors and warnings for an operator and its children. |
| `inspect_values` | Runtime values of an operator: channels, pixels, points or cells. |
| `view_operator` | Capture an operator's output as an image. |
| `get_cook_performance` | Cook times, to find what is slowing a network down. |
| `execute_code` | Run Python inside TouchDesigner. |
| `save_project` | Save the project file, in place or to any path your account can write; replaces a file there when told to overwrite. |

Read-only tools such as `project_info`, `get_help` and `get_parameters` are
marked as such in their MCP annotations, so clients that gate approvals on
annotations can wave them through. Everything else is wrapped in an undo block.

Five tools run Python that the agent writes: `execute_code` directly, and
`set_parameters`, `create_operator`, `build_network` and `set_dat_content`
through parameter expressions and script DATs, which TouchDesigner evaluates.
They are marked open-world, and each one's description says
what that Python can reach: files, the network and other programs, with your
user account's access. Editing a DAT that is synced to a file rewrites the
file, and TouchDesigner runs a script file again when it changes.

The other tools that change something carry no code but can start a script
already in the project: `pulse_parameter`, `edit_custom_parameters`, `wiring`,
`edit_operator`, `reposition_operators`, `delete_operator`, `annotation`,
`save_project`, and the `pre_pulses` of `inspect_values` and `view_operator`.
A project can hold scripts that run when a parameter, a connection, a flag, a
name, a position or the project file changes, or when an operator is created
or deleted. Each of these tools says so in its description.
`save_project` can write to any path your account can write and replace a
file there.

Every tool has a title. Every tool that is not read-only is marked
destructive, since it modifies or deletes something or can pulse a parameter.
`get_docs` is read-only and marked open-world, because it can ask
docs.derivative.ca for a page. `edit_custom_parameters` stores a default as a
constant and refuses anything but a string, a number or a boolean there.

# Skills

Skills teach the agent how TouchDesigner expects things to be done: builder guides per operator family, layout and performance conventions, and workflow skills for planning, reviewing and cleanup. Without them an agent will guess at parameter names and produce networks that look plausible and are wrong.

They live in the separate [TDMCPSkills](https://github.com/TouchDesigner/TDMCPSkills) repo, which is content only. Installation lives here, in the component, and needs no clone: **Skills Source** blank downloads the latest published release.

Where they land depends on the client, because there is no shared directory:

| Client | User scope | Project scope |
| --- | --- | --- |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| Codex | `~/.codex/skills/` | `.agents/skills/` |
| Antigravity (`agy`) | `~/.gemini/config/skills/` | `.agents/skills/` |
| OpenCode v2 (beta, `opencode2`) | `~/.config/opencode/skills/` | `.agents/skills/` |

Codex, Antigravity and OpenCode v2 share `<project>/.agents/skills/`, so one project install serves all three.

> **Antigravity, scripted:** its workspace skills mount in the interactive TUI but **not** under headless `agy --print`. If you drive `agy` from a script, install at **user** scope.

Cursor and OpenCode v1 have no skills mechanism we have been able to establish, so they are connection-only. OpenCode v2, in beta, reads skills and is the most practical way to try a local model: see [docs/opencode.md](opencode.md).

**The component owns the `td-` namespace.** Each install removes any `td-*` skill *it previously installed* that the current source no longer ships, so renames do not leave orphans. A `td-*` folder it did not install is left alone, as is anything without the prefix.
