# TouchDesigner

Lets Claude build and edit [TouchDesigner](https://derivative.ca) projects
with you: create operators, wire them, set parameters, write shaders, and see
what they output. TouchDesigner is a visual programming environment for
real-time graphics, interactive installations and live visuals, made by
[Derivative](https://derivative.ca).

This plugin is half of the connection. The other half is a small component,
`tdmcp.tox`, that runs inside TouchDesigner. TouchDesigner must be installed:
the plugin does nothing without it.

Claude writes Python and runs it inside TouchDesigner on your computer. That
Python is not sandboxed. See [Safety](#safety) for what it can reach.

## Get started

1. **Install TouchDesigner** 2025.33230 or later from
   [derivative.ca/download](https://derivative.ca/download). The
   Non-Commercial licence is free with a Derivative account.
2. **Install Node.js** from [nodejs.org](https://nodejs.org): download the
   LTS installer and accept its defaults. Claude Desktop uses it to run this
   plugin's connection. Skip this step if you already have Node.js 18 or
   later.
3. **Add the component.** Download `tdmcp.tox` from the latest release at
   [github.com/TouchDesigner/TDMCP/releases](https://github.com/TouchDesigner/TDMCP/releases).
   Open TouchDesigner and drag the file from your Downloads folder into the
   network, the large grid area. Click the new `tdmcp` node, press **P** if
   no parameter window is showing, and on its **MCP** page switch **Active**
   on.
4. **Restart Claude Desktop** with TouchDesigner still open. Quit it fully
   (File → Exit on Windows, Claude → Quit on macOS) and open it again. A
   browser tab opens, and TouchDesigner shows a panel asking whether to let
   Claude in. Press **Allow full control** and leave the tab open until it
   finishes.
5. **Use Cowork.** Start a conversation in **Cowork** mode, under the prompt
   box, and ask: *What TouchDesigner project am I connected to?* Then try:
   *Create a noise TOP, blur it, and end the chain in a null.* On a project
   of your own: *Which operators in this project take longest to cook?*
   Plain Chat does not load this plugin. Cowork needs a paid Claude plan.

Keep TouchDesigner open with **Active** on while you work.

## What's included

- The connection to the `tdmcp.tox` component, on this computer only: one
  script, `server/bridge.js`, that passes messages between Claude and
  TouchDesigner. It is plain source and uses nothing but Node.js.
- 19 skills that teach Claude how TouchDesigner networks are built (TDMCP
  Skills 1.4.4). They need no install of their own.

Use the `tdmcp.tox` from the same release as this plugin. To update, upload the
newer plugin over this one and restart Claude Desktop.

## Tools

The tools are provided by the `tdmcp.tox` component, not by this plugin. This
is the full list for the release this plugin belongs to.

| Tool | What it does | Runs code |
|---|---|---|
| `project_info` | Project, panes and server details: the first call in any session. | No |
| `list_operators` | List the operators inside a component. | No |
| `search_operators` | Find operators by type, family or name across the project. | No |
| `get_operator_info` | Type, position, size, non-default parameters and connections of one operator. | No |
| `get_connections` | Wiring of an operator, or the whole signal flow of a component. | No |
| `get_help` | Parameter names, types and menu values for operator types. | No |
| `get_docs` | TouchDesigner documentation: the Python API and operator articles. Can look a page up on docs.derivative.ca. | No |
| `get_parameters` | Read parameter values from one or more operators. | No |
| `set_parameters` | Set parameter values on one or more operators, as values or as Python expressions. | Yes: an expression is Python that TouchDesigner evaluates |
| `pulse_parameter` | Pulse a pulse-type parameter. | No, but it can start a script already in the project |
| `edit_custom_parameters` | Add, edit, sort, rename or delete custom parameters on a COMP. | No |
| `create_operator` | Create an operator with its position and parameters, which may be Python expressions. | Yes: parameters may be expressions |
| `build_network` | Create and wire several operators in one call, with parameters that may be Python expressions. | Yes: parameters may be expressions |
| `wiring` | Connect or disconnect operators. | No |
| `edit_operator` | Rename, copy, move, retype, reposition, flag or color an operator. | No |
| `reposition_operators` | Move several operators in one call. | No |
| `delete_operator` | Delete an operator. | No |
| `annotation` | Create or edit network box annotations. | No |
| `get_dat_content` | Read a DAT's text or table. | No |
| `set_dat_content` | Write or edit a DAT, including Python script DATs, optionally synced to a file in the project folder. | Yes: script DATs are Python that TouchDesigner runs |
| `get_errors` | Cooking errors and warnings for an operator and its children. | No |
| `inspect_values` | Runtime values of an operator: channels, pixels, points or cells. Can pulse parameters first. | No, but it can start a script already in the project |
| `view_operator` | Capture an operator's output as an image. Can pulse parameters first. | No, but it can start a script already in the project |
| `get_cook_performance` | Cook times, to find what is slowing a network down. | No |
| `execute_code` | Run Python that Claude writes, inside TouchDesigner. | Yes: runs the Python Claude sends |
| `save_project` | Save the project file. | No |

A tool marked **Yes** runs Python that Claude writes. The component marks
those five as destructive in what it tells Claude, and each one's own
description states what the Python can reach. Every tool that changes the
project is one undo step in TouchDesigner.

## Safety

Claude gets full control of the TouchDesigner project you allow. It writes
Python and runs it inside TouchDesigner, on your computer, under your user
account. That Python is not sandboxed. It can reach whatever TouchDesigner
can:

- files your account can read, write or delete, in the project folder and
  outside it;
- the network, including the internet and devices on your local network;
- other programs, which it can start;
- hardware TouchDesigner uses, such as cameras, microphones and serial or
  MIDI devices.

Treat the connection like a terminal on your computer.

Neither the plugin nor the component approves a tool call for you. The plugin
ships no permission settings, hooks or allow-lists, and no skill grants
itself a tool. Claude asks before it uses a tool, and what you allow, once or
always, is your choice in Claude. One setting in the component skips a
confirmation: **Auto-accept deletion**, on by default, lets `delete_operator`
delete without TouchDesigner's own dialog. It is described in
[Security and privacy](https://github.com/TouchDesigner/TDMCP/blob/2025.30000/docs/security.md).

The plugin connects only to TouchDesigner on this machine (`127.0.0.1`). It
keeps its sign-in token in the TDMCP folder described below.
The `tdmcp.tox` component connects to two outside sites, and nothing at
startup:

- GitHub (`github.com`, `api.github.com`), when you press **Install Skills**
  or **Update** on the component.
- `docs.derivative.ca`, when Claude looks up documentation that the local
  copy installed with TouchDesigner does not have.

The documentation lookup sends only the page name or search term. No project
content, code or conversation is sent, and there is no telemetry.

The component keeps an event log on this computer, in the TDMCP folder beside
TouchDesigner's preferences: server starts and stops, sign-ins, refused
requests and errors. It is not a record of tool calls or conversations, it
holds no tokens, it is not sent anywhere, and the component's **Storage** page
opens and clears it.
Details: [Security and privacy](https://github.com/TouchDesigner/TDMCP/blob/2025.30000/docs/security.md).
Privacy policy: <https://derivative.ca/privacy>.

More help: [Claude Desktop guide](https://github.com/TouchDesigner/TDMCP/blob/2025.30000/docs/claude-desktop.md).
