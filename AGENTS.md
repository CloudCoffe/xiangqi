# Project Rules

## Agent session recovery

- If an agent chat, worker, terminal, or Orca session becomes invalid or unreachable (for example after a `cc switch`, provider failure, expired context, or disconnected worker), immediately start a new chat/session/worker for that task. Do not keep sending work to a dead session.
- Before handing off, inspect the current worktree with `git status`, `git log`, and the branch name. Preserve all uncommitted and untracked task files; never reset, clean, or discard them to "start over".
- The new session must receive: the absolute workspace path, branch and HEAD, task/item id, acceptance criteria, known blockers, and the list of uncommitted task files.
- Continue from the existing worktree rather than duplicating completed work. Report the new chat/session/worker id and the resulting commits or evidence to the coordinator.
- A session change does not change task ownership, repository ownership, or verification requirements.

