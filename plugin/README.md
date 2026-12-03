# TouchDesigner

Lets Claude build and edit [TouchDesigner](https://derivative.ca) projects
with you: create operators, wire them, set parameters, write shaders, and see
what they output. TouchDesigner is a visual programming environment for
real-time graphics, interactive installations and live visuals, made by
[Derivative](https://derivative.ca).

This plugin is half of the connection. The other half is a small component,
`tdmcp.tox`, that runs inside TouchDesigner.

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

## Safety

Claude gets full control of the TouchDesigner project you allow, including
running Python inside it, so treat the connection like a terminal on your
computer.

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
