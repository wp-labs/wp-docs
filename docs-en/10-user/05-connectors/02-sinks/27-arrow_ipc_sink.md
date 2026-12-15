# TCP Arrow Sink

Arrow output is implemented by a `tcp` sink. The built-in connector id is `tcp_arrow_sink`, configured with `protocol = "arrow"`.

## Connector Definition

```toml
[[connectors]]
id = "tcp_arrow_sink"
type = "tcp"
allow_override = ["addr", "port", "protocol", "data_format", "tag", "tls", "compression", "encryption"]

[connectors.params]
addr = "127.0.0.1"
port = 9000
protocol = "arrow"
data_format = "arrow_ipc"
```

```toml
version = "2.0"

[sink_group]
name = "/sink/arrow"
oml = ["logs"]

[[sink_group.sinks]]
name = "arrow_out"
connect = "tcp_arrow_sink"
```

`addr` defaults to `127.0.0.1`, `port` to `9000`. `tls`, `compression`, and `encryption` are on the allow list; object syntax matches [TCP Sink](./15-tcp_sink.md). `tcp_arrow_sink` does not use `max_connection_age_secs`; writing it is ignored.

`data_format` supports:

- `arrow_ipc`: default; send bare Arrow IPC Stream.
- `arrow_framed`: length-prefixed packets of `[4B tag length][tag][Arrow IPC]`. With this mode you can set `tag` and have the receiver use length framing.

Schema is inferred from the first Record; it is not declared via a `fields` parameter. The sink accepts Records only; send failures return an error and enter reconnect.

Source: `wp-core-connectors 0.13.0` (`src/builtin.rs`, `src/sinks/tcp.rs`).
