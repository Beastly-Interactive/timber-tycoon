# Timber Tycoon: notes for coding assistants

Two friends build this together, one with Codex and one with Claude Code; both read this file
(Claude Code through CLAUDE.md). Read README.md first.

- Mouse-and-keyboard desktop game. Don't add touch/mobile controls unless asked.
- No build step, no npm packages, no frameworks. Plain `<script>` files in the order
  index.html lists; they share one global scope (see README). A new file goes in that list,
  in the right place.
- No branches or pull requests: commit straight to `main` and push (Jack's choice, 2026-12-20).
  Run `git pull` before starting and again before pushing, so you build on the other person's
  latest work. If a pull reports a conflict, sort it out and play-test before pushing.
  Keep each commit to one change, with a message that says what changed and why.
- **Never `git push --force`** (or `--force-with-lease`), never rewrite pushed history: it can
  wipe out the other person's pushed work. When git refuses a push, `git pull` and retry.
- When a pull stops on a conflict, keep BOTH people's changes unless the person you're working
  with decides otherwise; show them what each side had. Never just take one side to make it go away.
- **Saves must keep loading.** Players have saves under `timberTycoon.fp1`. New save fields
  need a default in `fresh()` so older saves still load. Milestones (`GOALS`) are saved by
  position: only ever add new ones at the end. `timberTycoon.v1` (the old clicker save) is
  only read, for "Bring over my old company"; never write to it.
- No `alert`/`confirm`/`prompt`. Pointer lock is requested only from a click; if it's refused
  the game falls back to the free mouse; keep that.
- Keep it fast: trees are InstancedMesh; don't add per-tree meshes. `tests/pace-and-events.mjs`
  prints frame time (about 4.5 ms on an M1 Mac).
- After a change, play it and run the tests in `tests/` (see README). Report what you ran and
  what you didn't.
