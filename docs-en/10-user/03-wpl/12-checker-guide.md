# Rule Checker (Tools and Implementation)

This document explains how to implement a reusable `checker` in `wp-lang`, and why the current design uses a **library capability + CLI shell** split.

Use it when you want to:

- Add a new check entry point in `wp-lang`
- Expose reusable WPL checking to downstream crates
- Maintain WPL-based validation tools or CLI shells

## CLI for rule authors

For day-to-day rule checks, use **`wpadm rule parse`** (shipped with wparse, same wp-lang as production). Put rules and samples under `models/wpl/` in your working directory, then run:

```text
models/wpl/<rule-name>/parse.wpl
models/wpl/<rule-name>/sample.dat
```

```bash
# Run from the project root that contains models/ and wparse config
wpadm rule parse
```

This loads rules from the directory, offline-parses `sample.dat`, and prints fields. Use `-R` / `-i` when you need explicit paths (see `wpadm rule parse --help`).

Notes:

- The standalone `wpl-check` command offers `syntax` / `sample` checks; if it depends on wp-lang 0.3, it does not support some wparse syntax (for example `xml`, `kvarr_raw`)
- To align with product capabilities, use **wpadm / wparse 0.42+** on your machine; do not treat outdated `wpl-check` as the acceptance bar
- The library layer `wpl::check` (`run_syntax_request` / `run_sample_request`) and companion CLI design are described below; that material is for checker implementers, not something rule authors need to study

From section 1 onward, this is the implementation guide.
---

## 1. Design goals

A `checker` is not responsible for “parsing the command line”; it **accepts a request, loads input, validates the rule, runs the sample, and returns structured results**.

The current design has two layers:

- `src/check/`
  Reusable checking for in-tree and downstream callers
- Companion CLI (historically `wpl-check`)
  Separate repo for CLI, examples, and agent skills; must be released against the same `wp-lang` version, otherwise it only validates older syntax

Benefits of this boundary:

- Downstream can reuse the library API without binding to one CLI binary
- The CLI is presentation only; you can swap in HTTP, WASM, IDE plugins, etc.
- Core check logic is maintained in one place

For rule authors, **`wpadm rule parse`** is the ready-made entry; you do not need to wait for a companion CLI rebuild.
---

## 2. Recommended directory layout

Organize checker code like this:

```text
src/check/
  mod.rs
  model.rs
  source.rs
  sample.rs
  input.rs
  runner.rs
```

Where:

- `model.rs`
  Request and result types
- `source.rs`
  WPL source parsing
- `sample.rs`
  Sample execution and error formatting
- `input.rs`
  File input and default path conventions
- `runner.rs`
  High-level orchestration

Reference the current library implementation:

- `src/check/mod.rs`
- `src/check/model.rs`
- `src/check/source.rs`
- `src/check/sample.rs`
- `src/check/input.rs`
- `src/check/runner.rs`

---

## 3. Public API design

A reusable checker should expose at least three kinds of API:

1. Request types
2. Low-level primitives
3. High-level runners

### 3.1 Request types

Keep request types in `model.rs`.

Minimal set today:

```rust
pub enum Mode {
    Auto,
    Package,
    Rule,
    Expr,
}

pub struct SourceRequest {
    pub mode: Mode,
    pub input: Option<PathBuf>,
}

pub enum SampleInput {
    Inline(String),
    DefaultFile,
    File(PathBuf),
}

pub struct SampleRequest {
    pub source: SourceRequest,
    pub rule_name: Option<String>,
    pub sample: SampleInput,
}
```

See:

- `src/check/model.rs`

These types express **what the caller wants to do**, not **which CLI flags were passed**.

### 3.2 Low-level primitives

Expose low-level primitives separately for finer-grained reuse:

- `validate_source`
- `source_summary`
- `normalized_output`
- `validate_sample_target`
- `evaluate_sample`

See:

- `src/check/source.rs`
- `src/check/sample.rs`

### 3.3 High-level entry points

High-level entry points should take a request and run one full check.

Current API:

```rust
pub fn run_syntax_request(request: &SourceRequest) -> Result<ParseResult, String>;
pub fn run_sample_request(request: &SampleRequest) -> Result<SampleCheckResult, String>;
```

See:

- `src/check/runner.rs`

CLI, integration tests, and downstream services should prefer this layer.

---

## 4. Module responsibilities

### 4.1 `model.rs`

Data structures only—no business logic.

Should include:

- Default file name constants
- Mode enum
- Request / result types

Should not include:

- File I/O
- Command-line parsing
- Printing

### 4.2 `source.rs`

Turn WPL source into an executable semantic object.

Typical duties:

- Build `WplCode`
- Parse package / rule / expr based on `Mode`
- `Auto` mode inference
- Human-readable source summary
- Return normalized WPL

Recommended API:

- `validate_source`
- `source_summary`
- `normalized_output`

### 4.3 `sample.rs`

Run sample data through the parse plan.

Typical duties:

- Build evaluator from `ParseResult`
- Select a rule in a package
- Run preprocess
- Run `parse_groups`
- Produce friendly errors

Recommended API:

- `validate_sample_target`
- `evaluate_sample`

`validate_sample_target` is important: validate rule selection before I/O and execution.

### 4.4 `input.rs`

Checker input conventions—not CLI-specific logic.

Typical duties:

- `-` means stdin
- Directory input resolves to `rule.wpl`
- Default sample path resolves to `sample.txt`
- Read source and sample files

Constants:

- `DEFAULT_RULE_FILE`
- `DEFAULT_SAMPLE_FILE`

### 4.5 `runner.rs`

Wire layers into stable entry points.

Suggested order:

1. Resolve source input
2. Load source
3. Parse WPL
4. Validate sample target
5. Resolve / load sample
6. Execute sample

Order matters: configuration errors should beat unrelated I/O errors.

---

## 5. Correct execution order

The point of `run_sample_request` is not merely “it runs”; it is **correct error priority**.

Recommended sequence:

```rust
let source_input = resolve_source_path(...);
let sample_input = resolve_sample_input(...);
let (source, origin) = load_input(...)?;
let parsed = validate_source(...)?;
validate_rule_name_usage(&parsed, ...)?;
validate_sample_target(&parsed, ...)?;
let sample = load_sample_data(&sample_input)?;
let evaluation = evaluate_sample(&parsed, ..., &sample)?;
```

Key points:

- `validate_rule_name_usage`
  Ensures `--rule-name` is only used with a package
- `validate_sample_target`
  Ensures a rule name is provided when a package has multiple rules, or that the rule name exists
- `load_sample_data`
  Must run after the checks above

Otherwise you get misleading behavior such as:

- Package has multiple rules but sample file is missing → reports “file not found” first
- User passes a wrong rule name → reports sample read failure first

That hides the real configuration problem.

---

## 6. Library vs CLI placement

Simple rule:

If logic does not depend on any of the following, it probably belongs in `src/check/`:

- `env::args`
- `println!` / `eprintln!`
- Help text
- Subcommand name strings

### Belongs in `src/check/`

- Default `rule.wpl` / `sample.txt` path rules
- stdin / directory input resolution
- WPL source validation
- Sample execution
- Rule selection validation
- Structured result return

### Belongs in the companion `wpl-check` project

- `syntax` / `sample` subcommand parsing
- `--help` text
- `--print` toggling normalized source output
- Final stdout/stderr presentation

Reference implementation:

- <https://github.com/wp-labs/wpl-check/blob/main/src/main.rs>
- <https://github.com/wp-labs/wpl-check/blob/main/src/app.rs>
- <https://github.com/wp-labs/wpl-check/blob/main/src/cli.rs>

---

## 7. Error handling

### 7.1 Prefer structured errors

Today the implementation uses `String`, which is an acceptable minimum; long term, use a dedicated error type, for example:

```rust
pub enum CheckError {
    ReadSource { path: PathBuf, message: String },
    ReadSample { path: PathBuf, message: String },
    InvalidTarget(String),
    ParseSource(String),
    EvaluateSample(String),
}
```

Benefits:

- CLI can format output
- Downstream services can classify errors
- Tests are stabler than full string matching

### 7.2 Do not panic

Treat all external input as untrusted:

- WPL source text
- Sample text
- File paths
- Rule names

Return `Result` instead of panicking.

### 7.3 Include context in errors

Good errors should include:

- Failure stage
- Target object
- Line/column or offset
- Nearby content
- Actionable hint

Sample error formatting:

- `src/check/sample.rs`

---

## 8. Testing strategy

Do not put all checker tests in the CLI layer.

Suggested split:

### 8.1 `source.rs`

Cover:

- `Auto` mode inference
- Annotation prefix skipping
- package / rule / expr parsing
- Error positions include line/column

### 8.2 `sample.rs`

Cover:

- Successful rule sample run
- Package multi-rule selection
- `rule_name` error when not a package
- Friendly sample error output
- Unicode columns and long-line trimming

### 8.3 `input.rs`

Cover:

- Directory input resolution
- Default sample file inference
- Relative sample paths not rewritten
- Newlines preserved

### 8.4 `runner.rs`

Focus on error priority:

- `rule_name` on non-package → configuration error first
- Multi-rule package missing `rule_name` → configuration error first
- Wrong `rule_name` → target error first

### 8.5 CLI

CLI tests only:

- Argument parsing
- Defaults
- Invalid options
- Subcommand boundaries

Do not re-test library business logic in the CLI.

---

## 9. Feature recommendations

If downstream will reuse the checker, use an explicit feature split.

`wp-lang` currently exposes:

- `check`
  Enables library checking

See `Cargo.toml`.

Recommended pattern:

```toml
[features]
default = []
check = []
```

Downstream can enable only:

```toml
wp-lang = { version = "...", default-features = false, features = ["check"] }
```

Then:

```rust
use wpl::check::{Mode, SampleInput, SampleRequest, SourceRequest, run_sample_request};
```

---

## 10. Minimal implementation checklist

To implement a checker from scratch, proceed in this order:

1. Define request / result types in `model.rs`
2. Implement `validate_source` in `source.rs`
3. Implement `evaluate_sample` in `sample.rs`
4. Implement default paths and file loading in `input.rs`
5. Implement `run_syntax_request` / `run_sample_request` in `runner.rs`
6. Re-export public API from `mod.rs`
7. Finally, add a CLI shell in the companion `wpl-check` project

Do not start from the CLI and pile logic there.

---

## 11. Minimal call example

Minimal downstream usage:

```rust
use std::path::PathBuf;

use wpl::check::{Mode, SampleInput, SampleRequest, SourceRequest, run_sample_request};

fn main() -> Result<(), String> {
    let result = run_sample_request(&SampleRequest {
        source: SourceRequest {
            mode: Mode::Auto,
            input: Some(PathBuf::from("examples/wpl-check/csv_demo/rule.wpl")),
        },
        rule_name: None,
        sample: SampleInput::File(PathBuf::from("examples/wpl-check/csv_demo/sample.txt")),
    })?;

    println!("{}", wpl::check::source_summary(&result.parsed));
    println!("{}", result.evaluation.record);
    Ok(())
}
```

---

## 12. Conclusion

Three principles for implementing a checker:

1. The checker is a library capability, not a command-line capability
2. Configuration errors come before unrelated I/O errors
3. The CLI only handles arguments and presentation—not business semantics

If new code still needs `println!`, `env::args`, or subcommand strings directly, the layering is probably not clean enough.