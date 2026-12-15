# Privacy Pipes

Privacy operators are written in assignment pipes and process the pipe result. Downstream sinks receive the processed field values.

There are currently five operators: `mask`, `mask_text`, `hash`, `tokenize`, and `remove`.

```oml
name : access_log
---
src_ip : ip = read(src_ip) | mask(ip) ;
mobile = read(mobile) | mask(mobile) ;
mail = read(mail) | mask(mail) ;
user = read(user) | hash() ;
token = read(session) | tokenize() ;
raw_body = read(body) | remove ;
```

Batch targets can also take pipes, for example `*_mail = read() | mask(mail) ;`. Fields inside `fmt` and `object` can use these operators too.

---

## Secrets

`mask` / `hash` use the logical name `pii_salt`; `tokenize` uses `pii_key`. Material is loaded at startup from `.warp_parse/sec_key.toml` as `sec_pii_salt` / `sec_pii_key` (`SEC_XXX` mechanism). Neither OML nor `wparse.toml` stores the secret.

Empty or whitespace-only values are treated as missing. When the secret is missing or empty, `mask(ip)`, `mask_text(ip)`, `hash`, and `tokenize` do not emit the original value: `mask(ip)` replaces the whole value with `placeholder`, `mask_text(ip)` replaces recognized IP fragments with `placeholder`, and `hash` / `tokenize` emit `[REDACTED]`. Both `mask(ip)` and `mask_text(ip)` depend on `pii_salt`; only explicit `allow_unsalted:true` allows unsalted runs (dev fallback; logs one warning).

`tokenize` with `aes_gcm` requires 32-byte key material; wrong length also emits `[REDACTED]` and does not write plaintext back. Reversal is not done in OML.

---

## Metrics

`mask` / `mask_text` / `hash` / `tokenize` count by “model × operator × kind × result” with no extra config:

| Metric | Dimensions |
|------|------|
| `oml_privacy_handled_total` | `wp_oml_name`, `op`, `kind`, `outcome`, `reason` |
| `oml_privacy_fragments_total` | `wp_oml_name`, `op`, `kind` |

`oml_privacy_fragments_total` counts fragments actually replaced in text scans. Declared operators start with a zero series at boot. `remove` is not included in these metrics.

---

## Common Parameter Syntax

Named parameters use a colon: `mask(mail, keep_first:1, keep_domain:true)`.

Values may be quoted strings, non-negative integers, `true` / `false`, identifiers, CIDR (for example `198.18.0.0/15`), or `*` for a single mask character. `char` may also be a one-character string such as `char:'*'`.

Unknown parameters are parse errors.

Empty string, `Null`, and `Ignore` pass through for `mask` / `hash` / `tokenize`. Type mismatches do not write the original value back.

---

## `mask(kind, [params])`

Whole-value masking. `kind` must be one of the values below. When the value does not match the chosen kind, the whole value becomes `placeholder` (default `[REDACTED]`); the original is not kept.

`on_error` accepts only `placeholder` (default) or `fail`. At runtime both replace with `placeholder`; `fail` also logs an error.

`char` defaults to `*`.

| kind | Allowed params | Default behavior |
|------|----------|----------|
| `ip` | `pool`, `allow_unsalted`, `placeholder`, `on_error` | HMAC-SHA256 (salt `pii_salt`) into an address pool; result stays an IP. IPv4 default pool `240.0.0.0/4`, IPv6 default pool `2001:db8::/32`. If pool family mismatches, that pool is ignored and the default same-family pool is used |
| `mobile` | `keep_last`, `char`, `placeholder`, `on_error` | Keep last 4 digits |
| `id_card` | `keep_first`, `keep_last`, `char`, `placeholder`, `on_error` | Keep first 6 and last 4 |
| `mail` | `keep_first`, `keep_domain`, `char`, `placeholder`, `on_error` | Keep 1 local char; keep domain |
| `domain` | `keep_levels`, `char`, `placeholder`, `on_error` | Keep last 2 levels, e.g. `***.example.com` |
| `name` | `style`, `char`, `placeholder`, `on_error` | `style` is `head` (default), `tail`, or `full` |
| `address` | `keep_first`, `keep_last`, `char`, `placeholder`, `on_error` | Keep first 6 |
| `company` | `keep_first`, `keep_last`, `char`, `placeholder`, `on_error` | Keep first 4 |
| `keymsg` | `placeholder`, `on_error` | Whole value → placeholder |
| `text` | `keep_first`, `keep_last`, `char`, `placeholder`, `on_error` | Without `keep_first` / `keep_last`, whole value → placeholder |

When `keep_first + keep_last` is greater than or equal to the original length, the whole value becomes placeholder (equality included).

```oml
src_ip : ip = read(src_ip) | mask(ip) ;
phone = read(phone) | mask(mobile, keep_last:4) ;
person = read(person) | mask(name, style:head) ;
note = read(note) | mask(text, keep_first:2, keep_last:2) ;
```

---

## `mask_text(kind, [params])`

Replace recognized fragments inside mixed text; leave the rest unchanged. This is best-effort pattern scanning, not whole-value failure-as-replace like `mask`.

kinds: `pii`, `mobile`, `id_card`, `mail`, `ip`, `domain`, `http_auth`.

| kind | Allowed params | Notes |
|------|----------|------|
| `pii` | `char`, `placeholder` | Combined preset: HTTP credential headers, credential key/values, email, mobile, id card. Does not handle IP or scan domains |
| `mobile` | `keep_last`, `char`, `placeholder` | Default keep last 4 |
| `id_card` | `keep_first`, `keep_last`, `char`, `placeholder` | Default first 6, last 4 |
| `mail` | `keep_first`, `keep_domain`, `char`, `placeholder` | Default keep 1 local char; keep domain |
| `domain` | `keep_levels`, `char`, `placeholder` | Default keep last 2 levels |
| `ip` | `pool`, `allow_unsalted`, `placeholder` | Same salt (`pii_salt`) and pools as `mask(ip)`. Missing salt replaces fragments with `placeholder`; only `allow_unsalted:true` allows unsalted runs |
| `http_auth` | `placeholder` | `Authorization`, `Proxy-Authorization`, `*-Auth-Token`, `Cookie`, `Set-Cookie` |

`mask_text` has no `on_error`. Already-masked domains are not wrapped again with `***`; unchanged fragments are not double-counted.

```oml
line = read(message) | mask_text(pii) ;
body = read(http_body) | mask_text(mail, keep_domain:true) ;
```

---

## `hash([algo], [params])`

Deterministic HMAC. Default algorithm `sha256`, encoding `hex`.

- Positional or `algo:`: `sha256`, `sha1`, `md5`
- `encoding:`: `hex`, `base64url`
- `truncate:`: characters kept after encoding

```oml
user_id = read(user_id) | hash() ;
short = read(user_id) | hash(sha256, encoding:hex, truncate:16) ;
```

---

## `tokenize([params])`

Reversible token. Default algorithm `aes_gcm`, default prefix `tok:v1:`. Parameters are only `algo:` (currently `aes_gcm`) and `prefix:`. Key is always `pii_key`.

```oml
session = read(session) | tokenize() ;
session = read(session) | tokenize(prefix:'tok:v1:') ;
```

---

## `remove`

No parameters; must be the last operator in the pipe. The target field is omitted from output.

```oml
password = read(password) | remove ;
```
