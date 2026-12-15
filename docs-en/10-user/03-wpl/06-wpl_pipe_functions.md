# WPL Pipe Functions

This page describes the built-in functions available in WPL field-level pipes. These functions are used to select, conditionally test, filter, and transform parsed fields.

## Function categories

WPL pipe functions fall into four categories:

| Type | Prefix | Description |
|------|------|------|
| **Selector functions** | No prefix | Select a specific field as the active field |
| **Field-set operations** | `f_` | Look up a named field in the field set and operate on it |
| **Active-field operations** | No prefix | Operate directly on the current active field |
| **Transform functions** | No prefix | Transform field data |

> **Active field**: Pipe operations default to the “active field”. Use selector functions to switch the active field, or use `_` in `f_`-prefixed functions to refer to the current active field.


### Selector functions

Before using unprefixed aliases, you must select an active field:

| Function | Args | Description |
|--------|------|------|
| `take` | 1 | Select the named field as the active field |
| `last` | 0 | Select the last field as the active field |

## Function overview


### Selector functions

| Function | Args | Description |
|--------|------|------|
| `take` | 1 | Select the named field as the active field |
| `last` | 0 | Select the last field as the active field |

### Field-set operation functions (`f_` prefix)

| Function | Args | Description |
|--------|------|------|
| `f_has` | 1 | Check whether the named field exists |
| `f_chars_has` | 2 | Check whether the named field’s value equals the given string |
| `f_chars_not_has` | 2 | Check whether the named field’s value does not equal the given string |
| `f_chars_in` | 2 | Check whether the named field’s value is in the string list |
| `f_digit_has` | 2 | Check whether the named field’s numeric value equals the given number |
| `f_digit_in` | 2 | Check whether the named field’s numeric value is in the number list |
| `f_ip_in` | 2 | Check whether the named IP field is in the IP list |

### Active-field operation functions (no prefix)

| Function | Args | Description |
|--------|------|------|
| `has` | 0 | Check whether the active field exists |
| `chars_has` | 1 | Check whether the active field’s value equals the given string |
| `chars_not_has` | 1 | Check whether the active field’s value does not equal the given string |
| `chars_in` | 1 | Check whether the active field’s value is in the string list |
| `digit_has` | 1 | Check whether the active field’s numeric value equals the given number |
| `digit_in` | 1 | Check whether the active field’s numeric value is in the number list |
| `ip_in` | 1 | Check whether the active IP field is in the IP list |

### Transform functions

| Function | Args | Description |
|--------|------|------|
| `json_unescape` | 0 | JSON-unescape a `chars` field |
| `base64_decode` | 0 | Base64-decode a `chars` field |

## Selector functions in detail

### `take`

Select the field with the given name as the active field; subsequent unprefixed operations apply to that field.

**Syntax:**
```
take(<field_name>)
```

**Parameters:**
- `field_name`: Name of the field to select

**Example:**
```wpl
rule select_field {
  (
    json(chars@name, digit@age)
    |take(name)
    |chars_has(admin)
  )
}
```


### `last`

Select the last field in the field set as the active field.

**Syntax:**
```
last()
```

**Example:**
```wpl
rule use_last {
  (
    json(chars@a, chars@b, chars@c)
    |last()
    |chars_has(value)
  )
}
```


## Field existence functions in detail

### `has`

Check whether the current active field exists.

**Syntax:**
```
has()
```

**Example:**
```wpl
rule check_active {
  (
    json(chars@name)
    |take(name)
    |has()
  )
}
```

---

### `f_has`

Check whether the named field exists in the field set.

**Syntax:**
```
f_has(<field_name>)
has()
```

**Parameters:**
- `field_name`: Field name to check (for `f_has`)
- No parameters (for `has`; select an active field with `take()` first)

**Example:**
```wpl
rule check_field {
  (
    json |f_has(age)
  )
}

rule check_field_with_take {
  (
    json(chars@code) |take(code) |has()
  )
}
```


## String operation functions in detail

### `chars_has`

Check whether the active field’s value equals the given string.

**Syntax:**
```
chars_has(<value>)
```

**Parameters:**
- `value`: String value to match

**Example:**
```wpl
rule check_value {
  (
    json(chars@status)
    |take(status)
    |chars_has(success)
  )
}

rule check_error_with_take {
  (
    json(chars@msg) |take(msg) |chars_has(error)
  )
}
```

---


### `f_chars_has`

Check whether the named field’s value in the field set equals the given string.

**Syntax:**
```
f_chars_has(<field_name>, <value>)
```

**Parameters:**
- `field_name`: Field name to check (use `_` for the current active field)
- `value`: String value to match

**Example:**
```wpl
rule check_message {
  (
    json |f_chars_has(message, error)
  )
}

// Use _ for the active field
rule check_active_field {
  (
    json(chars@name)
    |take(name)
    |f_chars_has(_, admin)
  )
}
```

---

### `chars_not_has`

Check whether the active field’s value does not equal the given string.

**Syntax:**
```
chars_not_has(<value>)
```

**Parameters:**
- `value`: String value that must not match

**Example:**
```wpl
rule exclude_value {
  (
    json(chars@status)
    |take(status)
    |chars_not_has(failed)
  )
}
```

---

### `f_chars_not_has`

Check whether the named field’s value in the field set does not equal the given string.

**Syntax:**
```
f_chars_not_has(<field_name>, <value>)
```

**Parameters:**
- `field_name`: Field name to check
- `value`: String value that must not be present

**Example:**
```wpl
rule filter_success {
  (
    json |f_chars_not_has(status, failed)
  )
}

rule filter_success_with_take {
  (
    json(chars@status) |take(status) |chars_not_has(failed)
  )
}
```


### `chars_in`

Check whether the active field’s value is in the given string list.

**Syntax:**
```
chars_in([<value1>, <value2>, ...])
```

**Parameters:**
- `[...]`: List of allowed string values

**Example:**
```wpl
rule check_method {
  (
    json(chars@method)
    |take(method)
    |chars_in([GET, POST, PUT])
  )
}
```

---

### `f_chars_in`

Check whether the named field’s value in the field set is in the given string list.

**Syntax:**
```
f_chars_in(<field_name>, [<value1>, <value2>, ...])
chars_in([<value1>, <value2>, ...])
```

**Parameters:**
- `field_name`: Field name to check (for `f_chars_in`)
- `[...]`: List of allowed string values
- Unprefixed form requires selecting an active field with `take()` first

**Example:**
```wpl
rule check_method {
  (
    json |f_chars_in(method, [GET, POST, PUT])
  )
}

rule check_method_with_take {
  (
    json(chars@method) |take(method) |chars_in([GET, POST, PUT])
  )
}
```


## Numeric operation functions in detail

### `digit_has`

Check whether the active field’s numeric value equals the given number.

**Syntax:**
```
digit_has(<number>)
```

**Parameters:**
- `number`: Number to match

**Example:**
```wpl
rule check_code {
  (
    json(digit@code)
    |take(code)
    |digit_has(200)
  )
}
```

---

### `f_digit_has`

Check whether the named field’s numeric value in the field set equals the given number.

**Syntax:**
```
f_digit_has(<field_name>, <number>)
digit_has(<number>)
```

**Parameters:**
- `field_name`: Field name to check (for `f_digit_has`)
- `number`: Number to match
- Unprefixed form requires selecting an active field with `take()` first

**Example:**
```wpl
rule check_status {
  (
    json |f_digit_has(code, 200)
  )
}

rule check_status_with_take {
  (
    json(digit@code) |take(code) |digit_has(200)
  )
}
```

---

### `digit_in`

Check whether the active field’s numeric value is in the given number list.

**Syntax:**
```
digit_in([<num1>,<num2>,...])
```

**Parameters:**
- `[...]`: List of allowed numeric values. There must be no spaces between elements; `digit_in([200, 201])` fails to parse—use `[200,201]`. Whitespace after `[` and before `]` is allowed.

**Example:**
```wpl
rule check_success {
  (
    json(digit@status)
    |take(status)
    |digit_in([200,201,204])
  )
}
```

---

### `f_digit_in`

Check whether the named field’s numeric value in the field set is in the given number list.

**Syntax:**
```
f_digit_in(<field_name>, [<num1>,<num2>,...])
digit_in([<num1>,<num2>,...])
```

**Parameters:**
- `field_name`: Field name to check (for `f_digit_in`)
- `[...]`: List of allowed numeric values
- Unprefixed form requires selecting an active field with `take()` first

**Example:**
```wpl
rule check_success_codes {
  (
    json |f_digit_in(status, [200,201,204])
  )
}

rule check_success_codes_with_take {
  (
    json(digit@status) |take(status) |digit_in([200,201,204])
  )
}
```


## IP address operation functions in detail

### `ip_in`

Check whether the active field’s IP address is in the given IP list. Supports IPv4 and IPv6.

**Syntax:**
```
ip_in([<ip1>, <ip2>, ...])
```

**Parameters:**
- `[...]`: List of allowed IP addresses

**Example:**
```wpl
rule check_client {
  (
    json(ip@client_ip)
    |take(client_ip)
    |ip_in([127.0.0.1, 192.168.1.1])
  )
}

// IPv6 supported
rule check_ipv6 {
  (
    json(ip@src)
    |take(src)
    |ip_in([::1, 2001:db8::1])
  )
}
```

### `f_ip_in`

Check whether the named IP field in the field set is in the given IP list. Supports IPv4 and IPv6.

**Syntax:**
```
f_ip_in(<field_name>, [<ip1>, <ip2>, ...])
ip_in([<ip1>, <ip2>, ...])
```

**Parameters:**
- `field_name`: Field name to check (for `f_ip_in`)
- `[...]`: List of allowed IP addresses
- Unprefixed form requires selecting an active field with `take()` first

**Example:**
```wpl
rule check_trusted_ips {
  (
    json(ip@client_ip) |f_ip_in(client_ip, [127.0.0.1, 192.168.1.1])
  )
}

rule check_ipv6 {
  (
    json(ip@src) |f_ip_in(src, [::1, 2001:db8::1])
  )
}

rule check_ip_with_take {
  (
    json(ip@client_ip) |take(client_ip) |ip_in([127.0.0.1, 192.168.1.1])
  )
}
```

---

## Transform functions in detail

### `json_unescape`

JSON-unescape the active field, turning JSON escape sequences into real characters.

**Syntax:**
```
json_unescape()
```


**Effect:**
| Input | Output |
|------|------|
| `hello\\nworld` | `hello` + newline + `world` |
| `path\\\\to` | `path\to` |
| `say\\\"hi\\\"` | `say"hi"` |

**Example:**
```wpl
rule parse_json_log {
  (
    json(chars@message)
    |take(message)
    |json_unescape()
  )
}
```

---

### `base64_decode`

Base64-decode the active field, turning Base64-encoded text into the original bytes/text.

**Syntax:**
```
base64_decode()
```

**Effect:**
```
"aGVsbG8gd29ybGQ="  →  "hello world"
```

**Example:**
```wpl
rule decode_payload {
  (
    json(chars@payload)
    |last()
    |base64_decode()
  )
}

rule decode_with_take {
  (
    json(chars@encoded_data)
    |take(encoded_data)
    |base64_decode()
  )
}
```

---

## Chaining examples

Multiple pipe functions can be chained:

### Using `f_`-prefixed functions

```wpl
rule complex_filter {
  (
    json(
      chars@method,
      digit@status,
      ip@client_ip
    )
    |f_has(method)
    |f_chars_in(method, [GET, POST])
    |f_digit_in(status, [200,201,204])
    |f_ip_in(client_ip, [10.0.0.1, 10.0.0.2])
  )
}
```

### Using `take()` + unprefixed aliases

Write `take` in the pipe on parsed fields; do not put it at the start of the rule body as a preprocessor.

```wpl
rule filter_with_take {
  (
    json(
      chars@method,
      digit@status,
      ip@client_ip
    )
    |take(method)
    |has()
    |chars_in([GET, POST])
    |take(status)
    |digit_in([200,201,204])
    |take(client_ip)
    |ip_in([10.0.0.1, 10.0.0.2])
  )
}
```

### Using `last()` for transforms

```wpl
rule decode_last_field {
  (
    json(chars@payload)
    |last()
    |base64_decode()
    |json_unescape()
  )
}
```

Combining selectors and unprefixed functions:

```wpl
rule mixed_style {
  (
    json(chars@name, digit@age, chars@status)
    |take(name)
    |chars_has(admin)
    |take(age)
    |digit_in([18,19,20])
    |take(status)
    |chars_not_has(disabled)
  )
}
```

---
## Related documentation

- Grammar: [WPL syntax (EBNF)](./09-grammar-reference.md)
- Implementation: `src/parser/wpl_fun.rs`