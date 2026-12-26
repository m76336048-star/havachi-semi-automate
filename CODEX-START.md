# From a product overview to a reviewed change

Use one local Codex chat as the coordinator. Start with a small end-to-end feature so you can evaluate the handoffs before expanding scope. The coordinator runs up to three specialists at once. The eight roles are reusable across phases.

## Set up VS Code

1. Start on a Git branch with a known baseline. Open the repository root in VS Code. Install or update the [OpenAI Codex extension](https://marketplace.visualstudio.com/items?itemName=openai.chatgpt), open the Codex sidebar and sign in.
2. Inspect this kit in a temporary directory. Copy its contents, including hidden directories, to the project root. If paths exist, merge guidance and settings manually. Keep just one [agents] table in the project configuration. Preserve existing permissions and stricter team policies. The optional .vscode/extensions.json recommends the extension.
3. Review repository hooks, commands and configuration before trusting the project. Codex loads project settings in trusted projects. Use the local workspace. Select a model supporting medium and high effort. The kit leaves the model unpinned. Confirm workspace-write and on-request approvals or stricter equivalent permissions.
4. Fill in docs/product-overview.md. Start a new Codex chat after changing project instructions or agent files. Run the smoke test below.
5. After the first design, review docs/plan.md with the proposed interfaces and test matrix. Correct assumptions before authorizing a slice. Keep the approved documents in version control.

Agent behavior belongs in .codex/config.toml and .codex/agents/*.toml. The sidebar gear opens Codex Settings. Search VS Code Settings for @ext:openai.chatgpt to adjust the editor UI. The optional chatgpt.openOnStartup setting focuses the sidebar. No custom VS Code task or external orchestrator is needed.

## Prompts for the coordinator

### Verify discovery without editing

> Use the custom product_analyst and security subagents in parallel. Ask each to return its role and one question about docs/product-overview.md. Do not edit files or start a delivery phase. Wait for both. Show the two results separately. Report if a named agent was unavailable.

Confirm the two activities in the subagent panel if available. If missing, update the extension, verify project trust and the repository root, check for conflicting settings or disabled agents, and start a fresh chat. If using the Codex CLI in the integrated terminal, run codex from the same folder and use /subagents to inspect threads.

### Design

> Run the design phase in AGENTS.md using the named subagents. Read docs/product-overview.md and the existing project. Identify what is known, assumed or blocked. Produce the design documents, test matrix, security controls and ordered slices. Show me the first slice, unresolved decisions and design trade-offs. Stop before coding.

### Build and verify

> I approve the design for S-01 only. Use the named subagents to run the build and verification phases for S-01. Give each writer exclusive paths. Wait for integration before starting fresh code review, QA and security agents. Fix defects in scope, rerun checks and give me the evidence and remaining blockers. Do not merge or deploy.

Replace S-01 with the actual approved ID. For a risky slice, increase the relevant role's model_reasoning_effort to "high" in its TOML file before starting a fresh chat. A file-level value takes precedence over a requested effort.

### Repeat verification after a change

> Run verification only for S-01 against the target branch and current candidate. Use fresh code_reviewer, qa and security subagents. Report the revision, changed scope, results per AC, missing evidence and blockers in chat. Leave tracked files untouched.

## Roles and handoffs

| Role | Effort | Responsible for |
| --- | --- | --- |
| Main chat | High | Decisions, docs/plan.md, path ownership, integration and reporting |
| product_analyst | Medium | docs/requirements.md with REQ and AC IDs |
| architect | High | docs/design.md and docs/contracts.md |
| ux_designer | Medium | docs/ux.md for user-facing work |
| security | High | docs/threat-model.md and later control and scan review |
| implementer | Medium | A bounded production change or fix |
| test_engineer | High | docs/test-plan.md, automated tests and results |
| code_reviewer | High | Correctness, changes to behavior and missing coverage |
| qa | High | Observed behavior against approved criteria |

Example trace for a hypothetical project

| Requirement | Criterion | Design | Slice | Test | QA evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-03 Private drafts | AC-07 A second user cannot read a draft | Check owner before returning content | S-02 | Two-user integration test | Expected denial and no draft content. Pending execution. |

## Make checks enforceable

AGENTS.md coordinates behavior. A parent session's permissions also apply to its subagents. A request to avoid edits is an instruction. Use a separate read-only session for hard read-only review and an isolated test runner for checks that need writes. Keep privileged credentials out of agent environments.

Configure your CI provider and merge rules separately. This kit includes no active CI jobs. Have the coordinator map the following to real commands in docs/plan.md. Use the repository's pinned tools and a disposable test environment.

| Required evidence | Suggested merge policy |
| --- | --- |
| Format, lint, type check and build where applicable | All required jobs executed and passed |
| Unit and integration or contract tests | No failures, missing test discovery or unexplained skips |
| End-to-end and acceptance checks | Critical journeys and relevant denial paths observed on the candidate |
| Secret scan, dependency audit and static security analysis | Block exposed secrets and unresolved high or critical findings. Record triage for others |
| Code, QA and security review | Blocking defects fixed and retested. Evidence linked to the candidate |

Require a final CI job that checks the actual outcomes of every required job and fails if one was skipped, cancelled, absent or failed. Make this job mandatory on the protected branch. Protect changes to CI and review policy. Keep a human reviewer responsible for exceptions and merging. For a new project without CI, include CI setup in the initial implementation plan and keep the recommendation pending until evidence exists.

## Reference documentation

- [Codex subagents and role configuration](https://developers.openai.com/codex/subagents/)
- [IDE extension](https://developers.openai.com/codex/ide/) and [settings](https://developers.openai.com/codex/ide/settings/)
- [Project configuration](https://developers.openai.com/codex/config-basic/) and [AGENTS.md](https://developers.openai.com/codex/guides/agents-md/)
- [OWASP DevSecOps guideline](https://owasp.org/projects/devsecops-guideline)
- [GitHub status checks and skipped jobs](https://docs.github.com/en/pull-requests/reference/status-checks)
