# Fidget Pet 🐾

A cute, funny, featherweight stress-relief companion for VS Code.

## Features
- **5 species** (blob, cat, bunny, ghost, frog), **9 accessories**, 12 colors + custom, 4 eye styles, 3 personalities (sweet / sassy / chaotic).
- **Gestures**: click = poke, double-click = spin, hold = pet (purr + hearts), drag = pick it up and drop it, right-click = tickle, spam-poke = dizzy. Eyes follow your mouse.
- **Buttons**: snack, dance, flip, tickle, sing, hug, nap.
- **Fidget toys**: bubble wrap, fidget spinner, big red BOOP button.
- **Reacts to your coding**: saves, typing streaks, errors appearing/fixed, task and debug results, failed terminal commands, coming back after a break.
- **Break reminders**: water / stretch / eye rest (default every 45 min, 0 disables).
- Customize from the ⚙ panel or in Settings (`fidgetPet.*`). Commands: *Fidget Pet: Show Companion / Open in Editor Tab / Poke / Give a Snack / Surprise Me*.

Tip: drag the "Companion" view into the bottom Panel to keep the pet visible while you code.

## Lightweight, and local over SSH
- `extensionKind: ["ui"]`: with Remote-SSH / WSL / Containers it is installed and runs on your **local** machine. Nothing is installed or executed on the server.
- No dependencies, no build step, no network, no polling. Animations are CSS/SVG transforms. All event handlers return immediately when the pet view isn't open; the webview is destroyed when hidden.
- Coding events come from VS Code's own events (the remote host already sends these to your local window).

## Develop
Open this folder in VS Code and press **F5**. Package with `npx @vscode/vsce package`.
