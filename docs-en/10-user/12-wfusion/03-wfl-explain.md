# `wfl explain`: resolve / severity

Aligned with current warp-fusion **0.20.1-alpha** (wp-reactor v2.17.1).

## Command

```bash
wfl explain rules/test.wfl
wfl explain rules/test.wfl --schemas "schemas/*.wfs"
wfl explain rules/test.wfl --schemas "schemas/*.wfs" --var TENANT=prod --var WORK_DIR=/srv/wf
```

Default schemas glob is `schemas/*.wfs`. `--schemas` may be repeated; `--var KEY=VALUE` may be repeated for config variable substitution. Unset variables fall back to environment variables; missing ones can use `${VAR:default}`. `WORK_DIR` defaults to the current working directory. Schema globs resolve against the current working directory.

> The `wfusion` binary only has `daemon` / `batch` / `version`. The old `wfusion rule explain` was removed earlier — do not use it.

## Extra rendering

When a rule declares `resolve` / `severity`, explain adds matching blocks; **without them, output matches prior behavior**.

**resolve example shape:**

```text
    resolve: after 5m (event) emit once
      hysteresis 10%
```

Or list `recovered when:` steps for explicit recovery conditions. Clock is `event` / `wall`; emit is `emit once` / `emit every`.

**severity example shape:**

```text
    severity:
      warning  (level 1) when cpu >= 80.0
      critical (level 2) when cpu >= 90.0
```

Integer thresholds display with a trailing `.0`. Includes tier name, global level, bound label, comparator, and threshold.

Colored TTY and piped (non-color) output use the same wording.
