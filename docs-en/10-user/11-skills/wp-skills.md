# wp-skills

`wp-skills` is an AI skill pack for WarpParse. Before using skills, you need basic familiarity with AI agents and an AI tool that supports skills (for example Claude or Codex). `wp-skills` currently includes:

### `wp-deploy`

Guidance for WarpParse deploy and configuration, mainly covering:

- `connectors/source.d` / `connectors/sink.d`
- `topology/sources` / `topology/sinks`
- `conf/wparse.toml`
- `conf/wpgen.toml`
- `wp-monitor/config/app.toml`
- Wiring for integration tests, deploy notes, and checking that the pipeline runs

Good for questions like:

- Add a `file source` for me
- Wire `source` and `sink` together
- Add a `wpgen` for replay
- Attach `wp-monitor` for metrics and MISS

### `wpl-rule-check`

Author and validate `WPL` / `OML` from log samples, mainly covering:

- Analyze raw log samples
- Write `parse.wpl`
- Write `.oml`
- Validate with `wpadm rule parse` (same engine as current wparse; do not use legacy `wpl-check`)
- Diagnose why a rule does not match

Good for questions like:

- Write a rule for this log
- How do I extract this field
- Write `OML` for me
- Why does this rule fail to match

## Install

Install `wp-skills alpha`:

```bash
curl -sSf https://get.warpparse.ai/inst-x.sh | bash -s -- wp-skills alpha
```

The command prompts you to pick skills, then installs into:

- `~/.claude/skills`
- `~/.codex/skills`

## How to use

After install, describe your goal in a skills-capable AI tool (Codex, Claude, OpenCode).

Examples:

- Configure a `file source` and run a sample through WarpParse
- Add a `file sink` that writes JSON
- Attach `wpgen` to send test data into a `tcp source`
- Attach `wp-monitor` to the pipeline
- Write `WPL` and `OML` for this log and validate them

Tips:

- Prefer `wp-deploy` for configuration and deploy questions
- Prefer `wpl-rule-check` for rule authoring and validation
