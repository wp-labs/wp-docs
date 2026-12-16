# User Suggestions Q&A (Capabilities and Configuration UX)

> Typical user suggestions about “complex parse extensions” and “configuration management”, with official replies.

## Q1: For complex structures, do you support optional Python/JS script extensions?

**A:**
We understand and agree the suggestion has value. Python/JS are widely known and cheap to start with.

WarpParse’s primary path still centers on WPL/OML for three reasons:

1. **Focused semantics**: WPL/OML aim to describe “what to extract and transform” directly, not general-purpose control flow.
2. **Complex logs can stay concise**: In complex log scenarios we already support, WPL rules are usually shorter and easier to maintain than general scripts.
3. **Performance constraints**: Embedding a Python/JS runtime on the Rust hot path adds overhead that works against high-throughput, low-latency goals.

We keep lowering the WPL barrier:

- **WpEditor** visual IDE for authoring and debugging
- **AI + Skills** to generate/optimize WPL
- Official support for complex logs (rule advice, samples, diagnosis, tuning)

---

## Q2: Can connection info be managed centrally and referenced by a unique name?

**A:**
Yes — we support that direction. Prefer central management for MySQL, Kafka, and similar connection info, and have business config reference names such as `mysql_center` or `kafka_log_cluster` instead of repeating endpoint/account/password in every source/sink.

Benefits:

- Better security (secrets separated from business config)
- Lower change cost (update address/credentials once)
- Clearer governance (naming, audit, rotation)

---

## Q3: One pipeline currently needs edits across source/sink/wpl/oml. Can that be merged?

**A:**
The feedback is accurate: for simple scenarios, splitting config across several places is less convenient and easier to misconfigure.

The split exists for long-running, large-scale governance:

- Separate ownership
- Better reuse of rules and connectors
- Auditable change control that reduces production risk

Usability improvements:

1. Richer end-to-end configuration examples to lower first-time cost
2. Later, a visual UI for versioned management so fewer places need hand edits

We will keep balancing “easy for simple cases” and “governable for complex ones”.
