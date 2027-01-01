# How this game was built with AI agents

A case study of one person leading three AI coding agents: **Codex**, **Gemini** and **Claude Code**. I took the role of the product owner. The agents planned, wrote, tested and reviewed code inside limits that were written down first.

The project notes are in German and stay private because the game is a personal gift. This page sums them up. All numbers come from the tickets and the Git history.

[Principle](#the-principle) · [Who does what](#who-does-what) · [Path of a ticket](#the-path-of-a-ticket) · [Context](#context-as-files) · [Three examples](#three-examples) · [Scope](#scope-and-priorities) · [Did it help?](#did-the-structure-help) · [What I would change](#what-i-would-change)

## The principle

**One agent owns a task. More agents join only when that has a clear use.**

The workflow combines two ideas. SAFO inspired the roles that are assigned per task. ICM inspired the project memory made of plain files. It is a set of rules in Markdown, not a framework and not an orchestrator that runs on its own.

- **Roles are contracts, not personas.** Lead, planner, researcher, implementer, reviewer, adversarial reviewer, tester, documenter and transcriber each have a short file: when it is used, what goes in, what it may do, what must come out.
- **A role change is not a review.** An agent that checks its own work in the same chat is not independent. A real review needs a separate context with the ticket, the diff and the test results, and without a ready-made positive verdict.
- **Missing proof stays visible.** A test that did not run is listed as open, never as passed.
- **The repository is the memory.** Decisions, board and tickets live in Git, so an agent can start without any chat history.

## Who does what

| | Responsibility |
| --- | --- |
| **Me, product owner** | Goal, scope, priorities, look and feel, play tests, decisions on engine, cost, privacy and every merge |
| **Codex** | Technical integration, first prototype, world, companion logic, browser checks |
| **Gemini** | Art direction, asset specifications, independent review |
| **Claude Code** | Self-contained tickets such as the new look, character editor, food and interface, joined a week in |

Every agent reads the same `AGENTS.md`, works on its own branch and hands over through a ticket or pull request that names the exact commit to check.

**An agent decides alone** on implementation details, small fixes, limited refactoring and tests.

**An agent has to ask me** about scope, engine and architecture, important design choices, cost, privacy, publishing, anything destructive and changes to its own rules.

## The path of a ticket

```mermaid
flowchart TD
    A["Idea or play test"] --> B["Ticket<br/>goal, scope, non-goals, criteria"]
    B --> C{"How risky is it?"}
    C -->|Fast| D["Build and self-check"]
    C -->|Standard| E["Short plan, build, tests<br/>review for core mechanics"]
    C -->|Critical| F["Plan with alternatives<br/>independent and adversarial review"]
    D --> G["Quality gate"]
    E --> G
    F --> G
    G -->|Findings| B
    G -->|Passed| H["I play it and decide"]
    H -->|Change it| B
    H -->|Accepted| I["Merge, then update board and decisions"]
```

The effort follows the risk. The level depends on impact, uncertainty, privacy and how easily a change can be undone.

| | Fast | Standard | Critical |
| --- | --- | --- | --- |
| Example | Colour of a button | The dog follows the player | Online save games, access control |
| Plan | Optional | Short | With risks and alternatives |
| Independent review | No | For core mechanics | Yes |
| Adversarial review | No | Optional | Yes |
| Tests | Where relevant | Automated and by hand | Also failure, limit and security cases |

A ticket describes something you can observe. This is the planned one for the dog, shortened:

```yaml
id: DOG-02
objective: George follows the player on his own.
scope: [target tracking and distance, obstacle detection, walk animation]
out_of_scope: [tricks, feeding, petting]
acceptance_criteria:
  - George follows a moving player.
  - George stops at the minimum distance.
  - Obstacles and standing still are tested in a repeatable way.
risk: standard
```

Gameplay tickets also describe how it should feel. For George that was a route with a curve, a door and a stop, where he follows without hectic turns, keeps the view clear and comes to rest beside the player.

## Context as files

Agents work better with the right context than with all of it. The project is split into four levels, and an agent loads only what the task needs.

| Level | Content | Loaded |
| --- | --- | --- |
| L0 | Short rules, identity of the project, limits | Always |
| L1 | Requirements, architecture, decisions, workflow | Relevant sections |
| L2 | Role contracts and domains such as art direction | Per task |
| L3 | Current ticket, code, diff, tests | For this task |

A small command-line helper gave all agents the same start. It showed the state of the repository, looked up code in a syntax graph before a broad search, and shortened known success lines in test output. Error output and exit codes stayed untouched, and the full logs were kept.

## Three examples

### Choosing the engine with a scorecard

Five engines were compared on nine weighted criteria. Deadline and browser start weighed the most.

| Babylon.js | PlayCanvas | Godot 4 | Three.js | Unity 6 |
| ---: | ---: | ---: | ---: | ---: |
| **89.6** | 86.4 | 86.0 | 80.8 | 79.0 |

A review in a separate context recalculated the table and found the weak spot: the whole lead over PlayCanvas came from a single grade. So the score only decided what to try first. Babylon.js had to prove itself in a small prototype with a door, a room and a change of light before the world was built on it.

### A review that asked for changes

Codex built the first walkable world. Gemini reviewed that exact commit and asked for changes, sorted by severity. Codex checked the findings and fixed the most serious ones:

- The camera could move too far back at the climbing wall. At the tested spot the limit went from 4.10 m to 1.40 m, so the player stays visible.
- The dog's path search was slow around obstacles. It now searches nearby first and widens only if needed. On two test routes the first search went from 30.32 to 0.93 ms and from 21.05 to 0.55 ms. These are single local measurements.

Findings that were not fixed right away stayed in the ticket as open points.

### Measuring before rebuilding

In a play test the game ran at 7 to 8 frames per second on my laptop. Before anyone touched the graphics code, the cause was measured.

| Place | Hardware acceleration, capped at 60 | Software rendering |
| --- | ---: | ---: |
| Home | 60 fps | 2.8 fps |
| Paris | 60 fps | 7.8 fps |
| Hội An | 60 fps | 5.6 fps |

Hardware acceleration was switched off in my browser. With it, the same build ran smoothly, and no code had to change.

## Scope and priorities

The game had a fixed date, so scope was the variable. Tickets were sorted into must, should, could and later, with one main ticket at a time. New ideas went to the backlog first.

**Results**

- 15 days from the first commit to the gift version, with commits on 8 of them
- 22 of 23 pull requests merged
- 91 logic tests and 9 scripted browser runs in this repository

**Some of my decisions**

- **Cut:** throwing a ball and a photo mode. Both were built as drafts, did not add enough and were removed from the code.
- **Not built:** online save games. They stayed in the backlog, progress is kept in the browser.
- **Switched off by default:** the sound. I did not like the first version, and other things mattered more.
- **Revised:** the world map. The first one was too cramped, the second too spread out.

## Did the structure help?

Yes, at several points that can be shown. It is not a controlled experiment: the game was built once, so there is no second version made by many agents or by loose prompting to compare it with.

### Evidence from this project

| What happened | What it shows |
| --- | --- |
| The first walkable world passed its 20 logic tests, the build and 3 browser runs. The independent review of the same commit still found **13 points, 2 of them serious**. One let the climbing wall cover the whole screen. | Green tests were not enough. A second agent with a fresh view found what the first had missed. |
| Both serious findings were fixed **before the merge**, together with several smaller ones, and 4 new tests came with the fixes. | Findings turned into lasting checks. They still run on every push, for example for the [camera and the dog](../tests/world.test.mjs). |
| Later, two sessions worked on the same follow-up problems at the same time. Several fixes were **written twice**, and one set was thrown away. | More agents without one clear owner created extra work. It is one case, not a statistic. |
| A frame rate of 7 to 8 was **measured before anything was rebuilt**. The cause was a browser setting. | Looking for the cause first avoided work on the wrong problem. |

### What research says

| Source | Finding |
| --- | --- |
| [Parallel subagents for coding](https://arxiv.org/abs/2611.33893), preprint 2026 | Parallel subagents passed about 1 to 5 percentage points more hidden tests, at up to 3.8 times the cost. At equal cost a single agent matched or beat them. Hard tasks gained more. |
| [Scaling agent systems](https://arxiv.org/abs/2512.08296), preprint 2025, revised 2026 | On step-by-step planning, every multi-agent setup did worse than one agent, by 39 to 70 %. On work that splits well, such as financial analysis, teams did much better. |
| [Anthropic on its research system](https://www.anthropic.com/engineering/multi-agent-research-system), 2025 | Multi-agent systems use about 15 times as many tokens as a chat, single agents about 4 times. Most coding tasks have fewer parts that can really run in parallel than research has. |

This supports the basic choice: one agent owns a task, and a second one joins for a reason.

**Research also sets limits.** A [study of 88,052 pull requests](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.ESEM.2026.84) found no fewer defects when a written specification existed. Another found that [context files for agents](https://arxiv.org/abs/2602.11988) raise the cost by over 20 % without a clear gain in success. So documents alone are not the point. They should stay short and lead to checks, decisions and tests.

## What I would change

- **Agree on a direction before drafting.** I chose the layout of Paris and the food truck from versions I could play, and that worked well. For the interface there were three drafts and none of them fit. Next time I would settle the direction first.
- **Share the state earlier.** In the first days the analysis was on the main branch while the prototype and the design were in separate copies. Different animation names went unnoticed until they were compared. Since then every handoff names branch and commit.
- **Get the target device early.** The game was made for a MacBook I could not test on. That check is still open.

## Further reading

- Anthropic: [Building effective agents](https://www.anthropic.com/research/building-effective-agents)
- Anthropic: [Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)
- OpenAI: [A practical guide to building agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/)

The workflow is our own mix of these ideas, not a copy of one of them.

[Architecture of the game](ARCHITECTURE.md) · [Back to the overview](../README.md)
