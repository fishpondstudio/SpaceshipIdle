## Instructions

- If something is ambiguous or unclear, ask for clarifications - do not silently make assumptions.
- Do not add tests unless explicitly asked to.
- Do not implement changes unless explicitly asked to.
- Game is by default running on http://localhost:5173/ - do not use browser (including headless tools) to verify your changes unless explicitly asked to. Running test suites (`pnpm test run`) is always allowed.
- Do not stage your changes unless explicitly asked to.
- Do not add comments unless necessary or explicitly asked to. Comment why (non-obvious things), not what or how.
- Don't worry about formatting when writing code - the project's formatter (`pnpm run check` in root folder) will handle formatting. If unrelated files change after running the formatter, leave those changes be.
- When adding HTML, keep your markup minimal. Don't add aria-* attributes unless explicitly asked to.

## Project Setup

- Run `pnpm install` in the **root** folder
- Run `npm install` in the **packages/electron** folder. It is not part of the pnpm workspace, but type checking from the root folder needs its dependencies

## Project Command

- Run `pnpm run build` in the **root** folder to compile TypeScript and build the client
- Run `pnpm run check` in the **root** folder to check for format and linter. This rewrites files
- Run `pnpm run lint` in the **root** folder to do the same checks without changing files
- Run `pnpm test run` in the **packages/shared** folder to run unit test
- Do not run `pnpm run translate`: it currently deletes translations that are still needed

When running `pnpm` command, prefer approved elevated execution (Codex), especially if you get Corepack `EPERM` error.
