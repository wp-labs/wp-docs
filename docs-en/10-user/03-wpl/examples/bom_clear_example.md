# Strip BOM Processor Example

## Overview

The `strip/bom` processor removes Byte Order Mark (BOM) sequences wherever they appear in the data.

## Supported BOM types

- UTF-8 BOM: `0xEF 0xBB 0xBF`
- UTF-16 LE BOM: `0xFF 0xFE`
- UTF-16 BE BOM: `0xFE 0xFF`
- UTF-32 LE BOM: `0xFF 0xFE 0x00 0x00`
- UTF-32 BE BOM: `0x00 0x00 0xFE 0xFF`

## Usage

### In WPL rules

```wpl
// Remove UTF-8 BOM
field_name | strip/bom
```

### In a pipe chain

```wpl
// Strip BOM, then continue processing
content | strip/bom | base64_decode | json_parse
```

## Code example

### Rust

```rust
use wp_lang::eval::builtins::{ensure_builtin_pipe_units, registry};
use wp_parse_api::RawData;

// 1. Ensure built-in pipe units are registered
ensure_builtin_pipe_units();

// 2. Create the BOM strip processor
let processor = registry::create_pipe_unit("strip/bom")
    .expect("strip/bom processor should be registered");

// 3. Data with BOM (UTF-8 BOM + "Hello")
let mut data_with_bom = vec![0xEF, 0xBB, 0xBF];
data_with_bom.extend_from_slice(b"Hello");
let input = RawData::from_string(
    String::from_utf8(data_with_bom).unwrap()
);

// 4. Process
let result = processor.process(input).unwrap();

// 5. Verify BOM removed
assert_eq!(
    wp_lang::eval::builtins::raw_to_utf8_string(&result),
    "Hello"
);
```

## Behavior

### 1. Detect and remove BOM

```rust
// Input: "\u{FEFF}Hello World" (UTF-8 BOM + text)
// Output: "Hello World"
```

### 2. No BOM — unchanged

```rust
// Input: "Hello World"
// Output: "Hello World" (unchanged)
```

### 3. Remove BOM at every position

```rust
// Input: "\u{FEFF}Hello\u{FEFF}World"
// Output: "HelloWorld" (all BOMs removed)
```

### 4. Container type preserved

```rust
// String in → String out
// Bytes in → Bytes out
// ArcBytes in → ArcBytes out
```

## Common scenarios

### Scenario 1: User-uploaded text files

Many Windows editors (e.g. Notepad) prepend a UTF-8 BOM.

```wpl
// Strip BOM before parsing
file_content | strip/bom | parse_csv
```

### Scenario 2: Web API responses

Some legacy APIs prefix JSON with a BOM.

```wpl
// Strip BOM before JSON parse
api_response | strip/bom | json_parse
```

### Scenario 3: Log files

Some logging setups write a BOM at the start of each file.

```wpl
// Strip BOM before syslog parse
log_line | strip/bom | syslog_parse
```

## Performance

- **Fast detection**: checks only 2–4 bytes at the current offset
- **Zero-copy when possible**: returns original buffer if no BOM
- **O(n) time**: full scan when BOM must be stripped

## Notes

1. **All BOMs removed**: any BOM anywhere in the payload is stripped
2. **Non-destructive**: data without BOM is unchanged
3. **Type-safe**: output container matches input

## Test coverage

✅ UTF-8 BOM detect and remove  
✅ UTF-16 LE/BE BOM detect and remove  
✅ UTF-32 LE/BE BOM detect and remove  
✅ Data without BOM unchanged  
✅ Empty input  
✅ BOM-only payload  
✅ UTF-8 BOM with Chinese text  
✅ Container type consistency  
✅ BOM in the middle of data  
✅ Multiple BOMs  
✅ Mixed BOM types  
✅ Trailing BOM  
✅ Consecutive BOMs  

---

**Version**: 1.15.0  
**Updated**: 2026-02-07