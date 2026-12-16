// Populate the sidebar
//
// This is a script, and not included directly in the page, to control the total size of the book.
// The TOC contains an entry for each page, so if each page includes a copy of the TOC,
// the total size of the page becomes O(n**2).
class MDBookSidebarScrollbox extends HTMLElement {
    constructor() {
        super();
    }
    connectedCallback() {
        this.innerHTML = '<ol class="chapter"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="index.html">Home</a></span></li><li class="chapter-item expanded "><li class="part-title">Release Notes</li></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="00-release/index.html"><strong aria-hidden="true">1.</strong> Release Notes</a></span><ol class="section"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="00-release/0.24.html"><strong aria-hidden="true">1.1.</strong> 0.24 Release Notes</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="00-release/0.22.html"><strong aria-hidden="true">1.2.</strong> 0.22 Release Notes</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="00-release/0.20.html"><strong aria-hidden="true">1.3.</strong> 0.20 Release Notes</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="00-release/wp-monitor/release.html"><strong aria-hidden="true">1.4.</strong> Wp-Monitor Release Notes</a></span></li></ol><li class="chapter-item expanded "><li class="part-title">User Guide</li></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/index.html"><strong aria-hidden="true">2.</strong> User Guide</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/01-cli/overview/product.html"><strong aria-hidden="true">3.</strong> Product Overview</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/01-getting-started.html"><strong aria-hidden="true">4.</strong> Getting Started</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/00-core-concepts.html"><strong aria-hidden="true">5.</strong> Core Concepts</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/06-warp-parse-vs-vector.html"><strong aria-hidden="true">6.</strong> WarpParse vs Vector</a></span></li><li class="chapter-item expanded "><li class="part-title">Runtime &amp; Configuration</li></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/01-cli/index.html"><strong aria-hidden="true">7.</strong> CLI Usage Guide</a></span><ol class="section"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/01-cli/cli/index.html"><strong aria-hidden="true">7.1.</strong> Warp Parse CLI</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/01-cli/cli/runtime.html"><strong aria-hidden="true">7.2.</strong> wparse Runtime</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/01-cli/cli/project.html"><strong aria-hidden="true">7.3.</strong> wproj Project Tool Usage</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/01-cli/cli/generator.html"><strong aria-hidden="true">7.4.</strong> wpgen Generator</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/01-cli/cli/rescue.html"><strong aria-hidden="true">7.5.</strong> wprescue Rescue Usage</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/01-cli/operations/admin.html"><strong aria-hidden="true">7.6.</strong> Warp Parse Runtime Admin Usage</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/01-cli/operations/project-sync.html"><strong aria-hidden="true">7.7.</strong> Project Sync SOP</a></span></li></ol><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/02-config/index.html"><strong aria-hidden="true">8.</strong> Configuration Guide</a></span><ol class="section"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/02-config/01-wparse.html"><strong aria-hidden="true">8.1.</strong> Wparse Configuration</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/02-config/02-sources.html"><strong aria-hidden="true">8.2.</strong> Sources Configuration</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/02-config/03-sinks.html"><strong aria-hidden="true">8.3.</strong> Sink Configuration</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/02-config/04-wpgen.html"><strong aria-hidden="true">8.4.</strong> Wpgen Configuration</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/02-config/05-logging.html"><strong aria-hidden="true">8.5.</strong> Logging Configuration</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/02-config/06-semantic_dict.html"><strong aria-hidden="true">8.6.</strong> Semantic Dictionary</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/02-config/07-knowdb_config.html"><strong aria-hidden="true">8.7.</strong> KnowDB Configuration</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/02-config/08-variables_and_sec_key.html"><strong aria-hidden="true">8.8.</strong> Secure Variables</a></span></li></ol><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/index.html"><strong aria-hidden="true">9.</strong> Connectors</a></span><ol class="section"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/01-sources/index.html"><strong aria-hidden="true">9.1.</strong> Sources Guide</a></span><ol class="section"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/01-sources/01-sources_basics.html"><strong aria-hidden="true">9.1.1.</strong> Source Basics</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/01-sources/02-file_source.html"><strong aria-hidden="true">9.1.2.</strong> File Source</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/01-sources/03-kafka_source.html"><strong aria-hidden="true">9.1.3.</strong> Kafka Source Configuration</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/01-sources/04-syslog_source.html"><strong aria-hidden="true">9.1.4.</strong> Syslog Source Configuration</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/01-sources/05-http_source.html"><strong aria-hidden="true">9.1.5.</strong> HTTP Source Configuration</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/01-sources/06-mysql_source.html"><strong aria-hidden="true">9.1.6.</strong> MySQL Source</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/01-sources/07-postgres_source.html"><strong aria-hidden="true">9.1.7.</strong> PostgreSQL Source</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/01-sources/08-tcp_source.html"><strong aria-hidden="true">9.1.8.</strong> TCP Source Configuration</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/01-sources/09-metadata.html"><strong aria-hidden="true">9.1.9.</strong> Source Meta</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/01-sources/10-count_source.html"><strong aria-hidden="true">9.1.10.</strong> Count Source</a></span></li></ol><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/index.html"><strong aria-hidden="true">9.2.</strong> Sinks Guide</a></span><ol class="section"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/00-sinks_basics.html"><strong aria-hidden="true">9.2.1.</strong> Sink Basics</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/01-defaults.html"><strong aria-hidden="true">9.2.2.</strong> Defaults</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/02-routing.html"><strong aria-hidden="true">9.2.3.</strong> Sinks Routing</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/12-file_sink.html"><strong aria-hidden="true">9.2.4.</strong> File Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/13-syslog_sink.html"><strong aria-hidden="true">9.2.5.</strong> Syslog Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/15-tcp_sink.html"><strong aria-hidden="true">9.2.6.</strong> TCP Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/29-udp_sink.html"><strong aria-hidden="true">9.2.7.</strong> UDP Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/18-kafka_sink.html"><strong aria-hidden="true">9.2.8.</strong> Kafka Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/22-http.html"><strong aria-hidden="true">9.2.9.</strong> HTTP Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/16-victorialogs.html"><strong aria-hidden="true">9.2.10.</strong> VictoriaLogs</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/19-mysql_sink.html"><strong aria-hidden="true">9.2.11.</strong> MySQL Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/23-postgresql_sink.html"><strong aria-hidden="true">9.2.12.</strong> PostgreSQL Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/17-doris.html"><strong aria-hidden="true">9.2.13.</strong> Doris Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/21-clickhouse.html"><strong aria-hidden="true">9.2.14.</strong> ClickHouse Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/20-elasticsearch_sink.html"><strong aria-hidden="true">9.2.15.</strong> Elasticsearch Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/24-dmdb_sink.html"><strong aria-hidden="true">9.2.16.</strong> DMDB Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/14-prometheus_sink.html"><strong aria-hidden="true">9.2.17.</strong> Prometheus Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/25-victoriametrics_sink.html"><strong aria-hidden="true">9.2.18.</strong> VictoriaMetrics Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/27-arrow_ipc_sink.html"><strong aria-hidden="true">9.2.19.</strong> Arrow IPC Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/28-arrow_file_sink.html"><strong aria-hidden="true">9.2.20.</strong> Arrow File Sink</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/05-connectors/02-sinks/26-count_sink.html"><strong aria-hidden="true">9.2.21.</strong> Count Sink</a></span></li></ol></li></ol><li class="chapter-item expanded "><li class="part-title">Rule Languages</li></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/index.html"><strong aria-hidden="true">10.</strong> WPL Rule Language</a></span><ol class="section"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/01-quickstart.html"><strong aria-hidden="true">10.1.</strong> WPL Quick Start</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/02-wpl_basics.html"><strong aria-hidden="true">10.2.</strong> WPL Language Basics</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/03-core-concepts.html"><strong aria-hidden="true">10.3.</strong> WPL Core Concepts</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/04-wpl_example.html"><strong aria-hidden="true">10.4.</strong> WPL Parsing Examples</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/05-practical-guide.html"><strong aria-hidden="true">10.5.</strong> WPL Practical Guide</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/06-wpl_pipe_functions.html"><strong aria-hidden="true">10.6.</strong> WPL Pipe Functions</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/07-language-reference.html"><strong aria-hidden="true">10.7.</strong> WPL Language Reference</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/08-functions-reference.html"><strong aria-hidden="true">10.8.</strong> WPL Functions Reference</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/09-grammar-reference.html"><strong aria-hidden="true">10.9.</strong> WPL Grammar Reference</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/10-complete-types-example.html"><strong aria-hidden="true">10.10.</strong> WPL Type System Example</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/11-sep-pattern.html"><strong aria-hidden="true">10.11.</strong> Separator Pattern (Sep Pattern)</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/examples/bom_clear_example.html"><strong aria-hidden="true">10.12.</strong> Strip BOM Example</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/functions/index.html"><strong aria-hidden="true">10.13.</strong> WPL Field Function</a></span><ol class="section"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/functions/function_index.html"><strong aria-hidden="true">10.13.1.</strong> WPL Function Index</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/functions/chars_replace.html"><strong aria-hidden="true">10.13.2.</strong> chars_replace</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/functions/digit_range.html"><strong aria-hidden="true">10.13.3.</strong> digit_range</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/functions/field_reference.html"><strong aria-hidden="true">10.13.4.</strong> WPL Field Reference Guide</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/functions/groups.html"><strong aria-hidden="true">10.13.5.</strong> WPL Group Logic</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/functions/not.html"><strong aria-hidden="true">10.13.6.</strong> not() - Result Inversion Wrapper Function</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/functions/regex_match.html"><strong aria-hidden="true">10.13.7.</strong> regex_match</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/functions/separator.html"><strong aria-hidden="true">10.13.8.</strong> WPL Separator</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/functions/starts_with.html"><strong aria-hidden="true">10.13.9.</strong> starts_with</a></span></li></ol><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/03-wpl/12-checker-guide.html"><strong aria-hidden="true">10.14.</strong> Rule Checker</a></span></li></ol><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/index.html"><strong aria-hidden="true">11.</strong> OML Object Model Language</a></span><ol class="section"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/01-quickstart.html"><strong aria-hidden="true">11.1.</strong> OML Quick Start</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/02-core-concepts.html"><strong aria-hidden="true">11.2.</strong> OML Core Concepts</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/03-practical-guide.html"><strong aria-hidden="true">11.3.</strong> OML Practical Guide</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/04-functions-reference.html"><strong aria-hidden="true">11.4.</strong> OML Functions Reference</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/05-integration.html"><strong aria-hidden="true">11.5.</strong> OML Integration Guide</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/06-grammar-reference.html"><strong aria-hidden="true">11.6.</strong> OML Grammar Reference</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/07-complete-example.html"><strong aria-hidden="true">11.7.</strong> OML Feature Example</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/index.html"><strong aria-hidden="true">11.8.</strong> OML Function</a></span><ol class="section"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/function_index.html"><strong aria-hidden="true">11.8.1.</strong> OML Function Index</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/calc.html"><strong aria-hidden="true">11.8.2.</strong> calc(...): Explicit Numeric Expressions</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/extract_main_word.html"><strong aria-hidden="true">11.8.3.</strong> extract_main_word PipeFun Guide</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/extract_subject_object.html"><strong aria-hidden="true">11.8.4.</strong> extract_subject_object PipeFun Guide</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/lookup_nocase.html"><strong aria-hidden="true">11.8.5.</strong> lookup_nocase(...): Static Dict Lookup</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/map_to.html"><strong aria-hidden="true">11.8.6.</strong> map_to(...): Map a Value to a Constant</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/match_functions.html"><strong aria-hidden="true">11.8.7.</strong> OML Match Expression Function Matching</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/privacy_pipes.html"><strong aria-hidden="true">11.8.8.</strong> Privacy Pipes</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/starts_with.html"><strong aria-hidden="true">11.8.9.</strong> starts_with(...): Prefix Filter</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/static_blocks.html"><strong aria-hidden="true">11.8.10.</strong> static Blocks: Model-Scoped Constants</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/04-oml/functions/pipe_functions.html"><strong aria-hidden="true">11.8.11.</strong> OML Pipe Functions</a></span></li></ol></li></ol><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/12-wfusion/index.html"><strong aria-hidden="true">12.</strong> WarpFusion / WFL</a></span><ol class="section"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/12-wfusion/04-wfl-syntax.html"><strong aria-hidden="true">12.1.</strong> WFL Syntax Reference</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/12-wfusion/05-wfl-functions.html"><strong aria-hidden="true">12.2.</strong> WFL Functions Reference</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/12-wfusion/01-sink-filter.html"><strong aria-hidden="true">12.3.</strong> Per-record Sink Filter</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/12-wfusion/02-severity-lifecycle.html"><strong aria-hidden="true">12.4.</strong> severity and Lifecycle</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/12-wfusion/03-wfl-explain.html"><strong aria-hidden="true">12.5.</strong> wfl explain</a></span></li></ol><li class="chapter-item expanded "><li class="part-title">Operations &amp; Troubleshooting</li></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/10-monitor/guide.html"><strong aria-hidden="true">13.</strong> Wp-Monitor</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/09-faq/troubleshooting.html"><strong aria-hidden="true">14.</strong> FAQ / Troubleshooting</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/09-faq/user_suggestions_qa.html"><strong aria-hidden="true">15.</strong> User Suggestions Q&amp;A (Capabilities and Configuration UX)</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/11-skills/wp-skills.html"><strong aria-hidden="true">16.</strong> wp-skills</a></span></li><li class="chapter-item expanded "><li class="part-title">Advanced Practice</li></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/07-wpl-learning-objectives.html"><strong aria-hidden="true">17.</strong> WPL Learning Objectives and Exercises</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10-user/08-hands-on-tutorials.html"><strong aria-hidden="true">18.</strong> Hands-on Tutorials (T1–T4)</a></span></li><li class="chapter-item expanded "><li class="part-title">Reports</li></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="20-report/benchmark.html"><strong aria-hidden="true">19.</strong> Benchmark Report</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="20-report/report_mac.html"><strong aria-hidden="true">20.</strong> Performance Benchmark Report on Mac</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="20-report/knowledge/async-provider.html"><strong aria-hidden="true">21.</strong> Async Provider Performance</a></span></li><li class="chapter-item expanded "><li class="part-title">Development</li></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="30-dev/connector_dev_guide.html"><strong aria-hidden="true">22.</strong> Connector Dev Guide</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="30-dev/docs_aggregation_automation.html"><strong aria-hidden="true">23.</strong> Docs Sync Automation</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="30-dev/warp_parse_architecture.html"><strong aria-hidden="true">24.</strong> WarpParse Architecture Overview</a></span></li></ol>';
        // Set the current, active page, and reveal it if it's hidden
        let current_page = document.location.href.toString().split('#')[0].split('?')[0];
        if (current_page.endsWith('/')) {
            current_page += 'index.html';
        }
        const links = Array.prototype.slice.call(this.querySelectorAll('a'));
        const l = links.length;
        for (let i = 0; i < l; ++i) {
            const link = links[i];
            const href = link.getAttribute('href');
            if (href && !href.startsWith('#') && !/^(?:[a-z+]+:)?\/\//.test(href)) {
                link.href = path_to_root + href;
            }
            // The 'index' page is supposed to alias the first chapter in the book.
            if (link.href === current_page
                || i === 0
                && path_to_root === ''
                && current_page.endsWith('/index.html')) {
                link.classList.add('active');
                let parent = link.parentElement;
                while (parent) {
                    if (parent.tagName === 'LI' && parent.classList.contains('chapter-item')) {
                        parent.classList.add('expanded');
                    }
                    parent = parent.parentElement;
                }
            }
        }
        // Track and set sidebar scroll position
        this.addEventListener('click', e => {
            if (e.target.tagName === 'A') {
                const clientRect = e.target.getBoundingClientRect();
                const sidebarRect = this.getBoundingClientRect();
                sessionStorage.setItem('sidebar-scroll-offset', clientRect.top - sidebarRect.top);
            }
        }, { passive: true });
        const sidebarScrollOffset = sessionStorage.getItem('sidebar-scroll-offset');
        sessionStorage.removeItem('sidebar-scroll-offset');
        if (sidebarScrollOffset !== null) {
            // preserve sidebar scroll position when navigating via links within sidebar
            const activeSection = this.querySelector('.active');
            if (activeSection) {
                const clientRect = activeSection.getBoundingClientRect();
                const sidebarRect = this.getBoundingClientRect();
                const currentOffset = clientRect.top - sidebarRect.top;
                this.scrollTop += currentOffset - parseFloat(sidebarScrollOffset);
            }
        } else {
            // scroll sidebar to current active section when navigating via
            // 'next/previous chapter' buttons
            const activeSection = document.querySelector('#mdbook-sidebar .active');
            if (activeSection) {
                activeSection.scrollIntoView({ block: 'center' });
            }
        }
        // Toggle buttons
        const sidebarAnchorToggles = document.querySelectorAll('.chapter-fold-toggle');
        function toggleSection(ev) {
            ev.currentTarget.parentElement.parentElement.classList.toggle('expanded');
        }
        Array.from(sidebarAnchorToggles).forEach(el => {
            el.addEventListener('click', toggleSection);
        });
    }
}
window.customElements.define('mdbook-sidebar-scrollbox', MDBookSidebarScrollbox);


// ---------------------------------------------------------------------------
// Support for dynamically adding headers to the sidebar.

(function() {
    // This is used to detect which direction the page has scrolled since the
    // last scroll event.
    let lastKnownScrollPosition = 0;
    // This is the threshold in px from the top of the screen where it will
    // consider a header the "current" header when scrolling down.
    const defaultDownThreshold = 150;
    // Same as defaultDownThreshold, except when scrolling up.
    const defaultUpThreshold = 300;
    // The threshold is a virtual horizontal line on the screen where it
    // considers the "current" header to be above the line. The threshold is
    // modified dynamically to handle headers that are near the bottom of the
    // screen, and to slightly offset the behavior when scrolling up vs down.
    let threshold = defaultDownThreshold;
    // This is used to disable updates while scrolling. This is needed when
    // clicking the header in the sidebar, which triggers a scroll event. It
    // is somewhat finicky to detect when the scroll has finished, so this
    // uses a relatively dumb system of disabling scroll updates for a short
    // time after the click.
    let disableScroll = false;
    // Array of header elements on the page.
    let headers;
    // Array of li elements that are initially collapsed headers in the sidebar.
    // I'm not sure why eslint seems to have a false positive here.
    // eslint-disable-next-line prefer-const
    let headerToggles = [];
    // This is a debugging tool for the threshold which you can enable in the console.
    let thresholdDebug = false;

    // Updates the threshold based on the scroll position.
    function updateThreshold() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const windowHeight = window.innerHeight;
        const documentHeight = document.documentElement.scrollHeight;

        // The number of pixels below the viewport, at most documentHeight.
        // This is used to push the threshold down to the bottom of the page
        // as the user scrolls towards the bottom.
        const pixelsBelow = Math.max(0, documentHeight - (scrollTop + windowHeight));
        // The number of pixels above the viewport, at least defaultDownThreshold.
        // Similar to pixelsBelow, this is used to push the threshold back towards
        // the top when reaching the top of the page.
        const pixelsAbove = Math.max(0, defaultDownThreshold - scrollTop);
        // How much the threshold should be offset once it gets close to the
        // bottom of the page.
        const bottomAdd = Math.max(0, windowHeight - pixelsBelow - defaultDownThreshold);
        let adjustedBottomAdd = bottomAdd;

        // Adjusts bottomAdd for a small document. The calculation above
        // assumes the document is at least twice the windowheight in size. If
        // it is less than that, then bottomAdd needs to be shrunk
        // proportional to the difference in size.
        if (documentHeight < windowHeight * 2) {
            const maxPixelsBelow = documentHeight - windowHeight;
            const t = 1 - pixelsBelow / Math.max(1, maxPixelsBelow);
            const clamp = Math.max(0, Math.min(1, t));
            adjustedBottomAdd *= clamp;
        }

        let scrollingDown = true;
        if (scrollTop < lastKnownScrollPosition) {
            scrollingDown = false;
        }

        if (scrollingDown) {
            // When scrolling down, move the threshold up towards the default
            // downwards threshold position. If near the bottom of the page,
            // adjustedBottomAdd will offset the threshold towards the bottom
            // of the page.
            const amountScrolledDown = scrollTop - lastKnownScrollPosition;
            const adjustedDefault = defaultDownThreshold + adjustedBottomAdd;
            threshold = Math.max(adjustedDefault, threshold - amountScrolledDown);
        } else {
            // When scrolling up, move the threshold down towards the default
            // upwards threshold position. If near the bottom of the page,
            // quickly transition the threshold back up where it normally
            // belongs.
            const amountScrolledUp = lastKnownScrollPosition - scrollTop;
            const adjustedDefault = defaultUpThreshold - pixelsAbove
                + Math.max(0, adjustedBottomAdd - defaultDownThreshold);
            threshold = Math.min(adjustedDefault, threshold + amountScrolledUp);
        }

        if (documentHeight <= windowHeight) {
            threshold = 0;
        }

        if (thresholdDebug) {
            const id = 'mdbook-threshold-debug-data';
            let data = document.getElementById(id);
            if (data === null) {
                data = document.createElement('div');
                data.id = id;
                data.style.cssText = `
                    position: fixed;
                    top: 50px;
                    right: 10px;
                    background-color: 0xeeeeee;
                    z-index: 9999;
                    pointer-events: none;
                `;
                document.body.appendChild(data);
            }
            data.innerHTML = `
                <table>
                  <tr><td>documentHeight</td><td>${documentHeight.toFixed(1)}</td></tr>
                  <tr><td>windowHeight</td><td>${windowHeight.toFixed(1)}</td></tr>
                  <tr><td>scrollTop</td><td>${scrollTop.toFixed(1)}</td></tr>
                  <tr><td>pixelsAbove</td><td>${pixelsAbove.toFixed(1)}</td></tr>
                  <tr><td>pixelsBelow</td><td>${pixelsBelow.toFixed(1)}</td></tr>
                  <tr><td>bottomAdd</td><td>${bottomAdd.toFixed(1)}</td></tr>
                  <tr><td>adjustedBottomAdd</td><td>${adjustedBottomAdd.toFixed(1)}</td></tr>
                  <tr><td>scrollingDown</td><td>${scrollingDown}</td></tr>
                  <tr><td>threshold</td><td>${threshold.toFixed(1)}</td></tr>
                </table>
            `;
            drawDebugLine();
        }

        lastKnownScrollPosition = scrollTop;
    }

    function drawDebugLine() {
        if (!document.body) {
            return;
        }
        const id = 'mdbook-threshold-debug-line';
        const existingLine = document.getElementById(id);
        if (existingLine) {
            existingLine.remove();
        }
        const line = document.createElement('div');
        line.id = id;
        line.style.cssText = `
            position: fixed;
            top: ${threshold}px;
            left: 0;
            width: 100vw;
            height: 2px;
            background-color: red;
            z-index: 9999;
            pointer-events: none;
        `;
        document.body.appendChild(line);
    }

    function mdbookEnableThresholdDebug() {
        thresholdDebug = true;
        updateThreshold();
        drawDebugLine();
    }

    window.mdbookEnableThresholdDebug = mdbookEnableThresholdDebug;

    // Updates which headers in the sidebar should be expanded. If the current
    // header is inside a collapsed group, then it, and all its parents should
    // be expanded.
    function updateHeaderExpanded(currentA) {
        // Add expanded to all header-item li ancestors.
        let current = currentA.parentElement;
        while (current) {
            if (current.tagName === 'LI' && current.classList.contains('header-item')) {
                current.classList.add('expanded');
            }
            current = current.parentElement;
        }
    }

    // Updates which header is marked as the "current" header in the sidebar.
    // This is done with a virtual Y threshold, where headers at or below
    // that line will be considered the current one.
    function updateCurrentHeader() {
        if (!headers || !headers.length) {
            return;
        }

        // Reset the classes, which will be rebuilt below.
        const els = document.getElementsByClassName('current-header');
        for (const el of els) {
            el.classList.remove('current-header');
        }
        for (const toggle of headerToggles) {
            toggle.classList.remove('expanded');
        }

        // Find the last header that is above the threshold.
        let lastHeader = null;
        for (const header of headers) {
            const rect = header.getBoundingClientRect();
            if (rect.top <= threshold) {
                lastHeader = header;
            } else {
                break;
            }
        }
        if (lastHeader === null) {
            lastHeader = headers[0];
            const rect = lastHeader.getBoundingClientRect();
            const windowHeight = window.innerHeight;
            if (rect.top >= windowHeight) {
                return;
            }
        }

        // Get the anchor in the summary.
        const href = '#' + lastHeader.id;
        const a = [...document.querySelectorAll('.header-in-summary')]
            .find(element => element.getAttribute('href') === href);
        if (!a) {
            return;
        }

        a.classList.add('current-header');

        updateHeaderExpanded(a);
    }

    // Updates which header is "current" based on the threshold line.
    function reloadCurrentHeader() {
        if (disableScroll) {
            return;
        }
        updateThreshold();
        updateCurrentHeader();
    }


    // When clicking on a header in the sidebar, this adjusts the threshold so
    // that it is located next to the header. This is so that header becomes
    // "current".
    function headerThresholdClick(event) {
        // See disableScroll description why this is done.
        disableScroll = true;
        setTimeout(() => {
            disableScroll = false;
        }, 100);
        // requestAnimationFrame is used to delay the update of the "current"
        // header until after the scroll is done, and the header is in the new
        // position.
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                // Closest is needed because if it has child elements like <code>.
                const a = event.target.closest('a');
                const href = a.getAttribute('href');
                const targetId = href.substring(1);
                const targetElement = document.getElementById(targetId);
                if (targetElement) {
                    threshold = targetElement.getBoundingClientRect().bottom;
                    updateCurrentHeader();
                }
            });
        });
    }

    // Takes the nodes from the given head and copies them over to the
    // destination, along with some filtering.
    function filterHeader(source, dest) {
        const clone = source.cloneNode(true);
        clone.querySelectorAll('mark').forEach(mark => {
            mark.replaceWith(...mark.childNodes);
        });
        dest.append(...clone.childNodes);
    }

    // Scans page for headers and adds them to the sidebar.
    document.addEventListener('DOMContentLoaded', function() {
        const activeSection = document.querySelector('#mdbook-sidebar .active');
        if (activeSection === null) {
            return;
        }

        const main = document.getElementsByTagName('main')[0];
        headers = Array.from(main.querySelectorAll('h2, h3, h4, h5, h6'))
            .filter(h => h.id !== '' && h.children.length && h.children[0].tagName === 'A');

        if (headers.length === 0) {
            return;
        }

        // Build a tree of headers in the sidebar.

        const stack = [];

        const firstLevel = parseInt(headers[0].tagName.charAt(1));
        for (let i = 1; i < firstLevel; i++) {
            const ol = document.createElement('ol');
            ol.classList.add('section');
            if (stack.length > 0) {
                stack[stack.length - 1].ol.appendChild(ol);
            }
            stack.push({level: i + 1, ol: ol});
        }

        // The level where it will start folding deeply nested headers.
        const foldLevel = 3;

        for (let i = 0; i < headers.length; i++) {
            const header = headers[i];
            const level = parseInt(header.tagName.charAt(1));

            const currentLevel = stack[stack.length - 1].level;
            if (level > currentLevel) {
                // Begin nesting to this level.
                for (let nextLevel = currentLevel + 1; nextLevel <= level; nextLevel++) {
                    const ol = document.createElement('ol');
                    ol.classList.add('section');
                    const last = stack[stack.length - 1];
                    const lastChild = last.ol.lastChild;
                    // Handle the case where jumping more than one nesting
                    // level, which doesn't have a list item to place this new
                    // list inside of.
                    if (lastChild) {
                        lastChild.appendChild(ol);
                    } else {
                        last.ol.appendChild(ol);
                    }
                    stack.push({level: nextLevel, ol: ol});
                }
            } else if (level < currentLevel) {
                while (stack.length > 1 && stack[stack.length - 1].level > level) {
                    stack.pop();
                }
            }

            const li = document.createElement('li');
            li.classList.add('header-item');
            li.classList.add('expanded');
            if (level < foldLevel) {
                li.classList.add('expanded');
            }
            const span = document.createElement('span');
            span.classList.add('chapter-link-wrapper');
            const a = document.createElement('a');
            span.appendChild(a);
            a.href = '#' + header.id;
            a.classList.add('header-in-summary');
            filterHeader(header.children[0], a);
            a.addEventListener('click', headerThresholdClick);
            const nextHeader = headers[i + 1];
            if (nextHeader !== undefined) {
                const nextLevel = parseInt(nextHeader.tagName.charAt(1));
                if (nextLevel > level && level >= foldLevel) {
                    const toggle = document.createElement('a');
                    toggle.classList.add('chapter-fold-toggle');
                    toggle.classList.add('header-toggle');
                    toggle.addEventListener('click', () => {
                        li.classList.toggle('expanded');
                    });
                    const toggleDiv = document.createElement('div');
                    toggleDiv.textContent = '❱';
                    toggle.appendChild(toggleDiv);
                    span.appendChild(toggle);
                    headerToggles.push(li);
                }
            }
            li.appendChild(span);

            const currentParent = stack[stack.length - 1];
            currentParent.ol.appendChild(li);
        }

        const onThisPage = document.createElement('div');
        onThisPage.classList.add('on-this-page');
        onThisPage.append(stack[0].ol);
        const activeItemSpan = activeSection.parentElement;
        activeItemSpan.after(onThisPage);
    });

    document.addEventListener('DOMContentLoaded', reloadCurrentHeader);
    document.addEventListener('scroll', reloadCurrentHeader, { passive: true });
})();

