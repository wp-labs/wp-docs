# 隐私管道

脱敏算子写在赋值管道中，对管道结果进行处理。下游 Sink 接收处理后的字段值。

当前算子只有五个：`mask`、`mask_text`、`hash`、`tokenize`、`remove`。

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

批量目标也可以接管道，例如 `*_mail = read() | mask(mail) ;`。`fmt`、`object` 内部字段同样可以接这些算子。

---

## 密钥

`mask` / `hash` 使用逻辑名 `pii_salt`，`tokenize` 使用 `pii_key`。材料在启动时从 `.warp_parse/sec_key.toml` 的 `sec_pii_salt` / `sec_pii_key` 载入（`SEC_XXX` 机制）。OML 和 `wparse.toml` 都不写密钥。

空字符串或纯空白视为缺失。密钥缺失或为空时，`mask(ip)`、`mask_text(ip)`、`hash`、`tokenize` 不输出原值：`mask(ip)` 整值换成 `placeholder`，`mask_text(ip)` 把识别到的 IP 片段换成 `placeholder`，`hash` / `tokenize` 输出 `[REDACTED]`。`mask(ip)` 与 `mask_text(ip)` 都依赖 `pii_salt`，只有显式 `allow_unsalted:true` 才允许无盐运行（开发期降级，会打一次警告）。

`tokenize` 的 `aes_gcm` 要求密钥材料为 32 字节；长度不对同样输出 `[REDACTED]`，不回写明文。还原不在 OML 里做。

---

## 指标

`mask` / `mask_text` / `hash` / `tokenize` 按「模型 × 算子 × kind × 结果」计数，无需额外配置：

| 指标 | 维度 |
|------|------|
| `oml_privacy_handled_total` | `wp_oml_name`、`op`、`kind`、`outcome`、`reason` |
| `oml_privacy_fragments_total` | `wp_oml_name`、`op`、`kind` |

`oml_privacy_fragments_total` 统计文本扫描里实际被替换的片段数。已声明的算子在启动时就有 0 线。`remove` 不进这两组指标。

---

## 公共参数写法

具名参数用冒号：`mask(mail, keep_first:1, keep_domain:true)`。

值可以是引号字符串、非负整数、`true` / `false`、标识符、CIDR（如 `198.18.0.0/15`），或用 `*` 表示单个掩码字符。`char` 也可以写成一个字符的字符串，例如 `char:'*'`。

未列出的参数是解析错误。

空字符串、`Null`、`Ignore` 对 `mask` / `hash` / `tokenize` 原样通过。类型对不上时不回写原值。

---

## `mask(kind, [params])`

整值脱敏。kind 必须是下面之一。对不上所选 kind 时，整值换成 `placeholder`（默认 `[REDACTED]`），不保留原文。

`on_error` 只接受 `placeholder`（默认）或 `fail`。运行期两者都换成 `placeholder`；`fail` 额外打错误日志。

`char` 默认 `*`。

| kind | 允许参数 | 默认行为 |
|------|----------|----------|
| `ip` | `pool`、`allow_unsalted`、`placeholder`、`on_error` | HMAC-SHA256（盐为 `pii_salt`）映射进地址池，结果仍是 IP。IPv4 默认池 `240.0.0.0/4`，IPv6 默认池 `2001:db8::/32`。池与地址族不一致时忽略该池并改用默认同族池 |
| `mobile` | `keep_last`、`char`、`placeholder`、`on_error` | 保留末尾 4 位 |
| `id_card` | `keep_first`、`keep_last`、`char`、`placeholder`、`on_error` | 保留前 6、后 4 |
| `mail` | `keep_first`、`keep_domain`、`char`、`placeholder`、`on_error` | 本地部分保留 1 位，保留域名 |
| `domain` | `keep_levels`、`char`、`placeholder`、`on_error` | 保留末尾 2 级，形如 `***.example.com` |
| `name` | `style`、`char`、`placeholder`、`on_error` | `style` 为 `head`（默认，`张*`）、`tail`（`*三`）或 `full` |
| `address` | `keep_first`、`keep_last`、`char`、`placeholder`、`on_error` | 保留前 6 |
| `company` | `keep_first`、`keep_last`、`char`、`placeholder`、`on_error` | 保留前 4 |
| `keymsg` | `placeholder`、`on_error` | 整值换成 placeholder |
| `text` | `keep_first`、`keep_last`、`char`、`placeholder`、`on_error` | 未写 `keep_first` / `keep_last` 时整值换成 placeholder |

`keep_first + keep_last` 大于等于原文长度时，整值换成 placeholder（等于也会）。

```oml
src_ip : ip = read(src_ip) | mask(ip) ;
phone = read(phone) | mask(mobile, keep_last:4) ;
person = read(person) | mask(name, style:head) ;
note = read(note) | mask(text, keep_first:2, keep_last:2) ;
```

---

## `mask_text(kind, [params])`

在混合文本里替换识别到的片段，其余原文保留。这是按模式的尽力扫描，不是 `mask` 的整值失败即替换。

kind：`pii`、`mobile`、`id_card`、`mail`、`ip`、`domain`、`http_auth`。

| kind | 允许参数 | 说明 |
|------|----------|------|
| `pii` | `char`、`placeholder` | 组合预设：HTTP 凭据头、凭据键值、邮箱、手机号、身份证。不处理 IP，也不扫域名 |
| `mobile` | `keep_last`、`char`、`placeholder` | 默认保留末尾 4 位 |
| `id_card` | `keep_first`、`keep_last`、`char`、`placeholder` | 默认前 6、后 4 |
| `mail` | `keep_first`、`keep_domain`、`char`、`placeholder` | 默认本地部分保留 1 位，保留域名 |
| `domain` | `keep_levels`、`char`、`placeholder` | 默认保留末尾 2 级 |
| `ip` | `pool`、`allow_unsalted`、`placeholder` | 与 `mask(ip)` 同一套盐（`pii_salt`）和地址池。缺盐时片段换成 `placeholder`；只有 `allow_unsalted:true` 才允许无盐运行 |
| `http_auth` | `placeholder` | `Authorization`、`Proxy-Authorization`、`*-Auth-Token`、`Cookie`、`Set-Cookie` |

`mask_text` 没有 `on_error`。已经脱敏过的域名不会再叠一层 `***`；输出没变的片段不重复计数。

```oml
line = read(message) | mask_text(pii) ;
body = read(http_body) | mask_text(mail, keep_domain:true) ;
```

---

## `hash([algo], [params])`

同值同结果的 HMAC。默认算法 `sha256`，编码 `hex`。

- 位置参数或 `algo:`：`sha256`、`sha1`、`md5`
- `encoding:`：`hex`、`base64url`
- `truncate:`：编码后保留的字符数

```oml
user_id = read(user_id) | hash() ;
short = read(user_id) | hash(sha256, encoding:hex, truncate:16) ;
```

---

## `tokenize([params])`

可逆令牌。默认算法 `aes_gcm`，默认前缀 `tok:v1:`。参数只有 `algo:`（目前仅 `aes_gcm`）和 `prefix:`。密钥固定为 `pii_key`。

```oml
session = read(session) | tokenize() ;
session = read(session) | tokenize(prefix:'tok:v1:') ;
```

---

## `remove`

无参数，且必须是管道的最后一个算子。该目标字段不进入输出。

```oml
password = read(password) | remove ;
```
