# UDP Sink

The UDP sink sends each message as an **independent UDP datagram** to the target address. There is no framing, TLS, or reconnect (UDP has no connection semantics).

## Connector Definition

```toml
[[connectors]]
id = "udp_sink"
type = "udp"
allow_override = ["addr", "port", "fmt", "send_buffer_size", "protocol"]

[connectors.params]
addr = "127.0.0.1"
port = 514
fmt = "raw"
send_buffer_size = 65536
```

`protocol` is on the allow list, but the current UDP implementation does not read it; changing it does not switch transport or encoding.

## Parameters

- `addr`: destination address, default `127.0.0.1`. Resolved via the UDP socket when the sink is built; DNS results are used only at build time.
- `port`: destination port (1–65535), default `514`.
- `fmt`: Record output format, default `raw`. Supports `json`, `csv`, `show`, `kv`, `raw`, `proto`, `proto-text`.
- `send_buffer_size`: kernel send buffer size in bytes, default `65536`, must be in `1..=67108864`.

Non-string `addr`, integer `port` outside 1–65535, and non-integer or out-of-range `send_buffer_size` are rejected at sink build. If the system cannot set a valid send buffer, build fails. `fmt` can be overridden on the sink instance.

## Example

```toml
version = "2.0"
[sink_group]
name = "/sink/udp_basic"
oml  = ["application_logs"]

[[sink_group.sinks]]
name = "udp_output"
connect = "udp_sink"
params = { addr = "127.0.0.1", port = 5514 }
```

## Behavior

- **One message per datagram**: each `sink_str` / `sink_record` call sends one datagram; batch APIs send item by item with no merge and no delimiter.
- **Record format**: `sink_record` serializes with `fmt`, default Raw.
- **Send errors are treated as transient**: UDP has no connection, so the socket is not rebuilt; a typical case is a one-shot `Connection refused` when nothing listens, and the next send can succeed. Persistent failures follow the existing rescue path.
- **Per-datagram size is platform-limited**: oversize sends fail (`Message too long`) and failed records go to rescue. Linux limit is about 65507 bytes; macOS default `net.inet.udp.maxdgram` is 9216 bytes.
- **No rate limit**: `rate_limit` does not apply to the UDP sink (same as Syslog UDP mode).
- **Destination resolved at build time**: DNS is resolved once when the sink is built; DNS changes need a restart; dual-stack names use the first resolved address.
