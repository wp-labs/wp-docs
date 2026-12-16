# WPL 规则语言

WPL（Warp Parse Language）是 Warp Parse 的声明式日志解析语言。用类型与结构描述日志形态，由引擎完成匹配与转换。

## 与配置、OML 的边界

| 层 | 写什么 | 文档入口 |
|----|--------|----------|
| **TOML** | Source / Sink、全局与服务参数 | [配置指南](../02-config/index.md) |
| **WPL** | 如何从原始字节抽出字段 | 本章 |
| **OML** | 抽出后如何改写、投影、送往下游 | [OML](../04-oml/index.md) |

连接器只描述「数据从哪来、到哪去」；**解析语义在 WPL，加工语义在 OML**。

## 文档地图

| 文档 | 用途 |
|------|------|
| [快速开始](./01-quickstart.md) | 第一条可运行规则 |
| [语言基础](./02-wpl_basics.md) | 字段、类型、命名入门 |
| [核心概念](./03-core-concepts.md) | 匹配、命名与组合 |
| [解析示例](./04-wpl_example.md) | 常见格式示例 |
| [实战指南](./05-practical-guide.md) | 真实格式写法与排错 |
| [管道函数](./06-wpl_pipe_functions.md) | 预处理管道 |
| [语言参考](./07-language-reference.md) | 完整语法与语义 |
| [函数参考](./08-functions-reference.md) | 内建函数总览 |
| [语法参考](./09-grammar-reference.md) | 语法速查 |
| [完整类型示例](./10-complete-types-example.md) | 多类型合集速查 |
| [分隔符模式](./11-sep-pattern.md) | Sep Pattern |
| [字段函数](./functions/index.md) | 字段级函数索引与说明 |
| [规则检查器](./12-checker-guide.md) | 校验 WPL、对照样例；**写完规则后使用**（含实现附录） |

## 快速示例

### Nginx 访问日志

```wpl
package nginx {
  rule access_log {
    (
      ip:client_ip,
      2*_,
      time/clf:time<[,]>,
      http/request:request",
      digit:status,
      digit:bytes
    )
  }
}
```

### JSON API 响应

```wpl
package api {
  rule response {
    (json(
      chars@user,
      digit@code,
      chars@message
    ))
  }
}
```

### 华为防火墙日志（Base64）

```wpl
package firewall {
  rule huawei_log {
    |decode/base64|
    (
      digit:id,
      time:timestamp,
      sn:serial,
      chars:type\:,
      kvarr
    )
  }
}
```

更多示例见 [快速开始](./01-quickstart.md) 与 [实战指南](./05-practical-guide.md)。

## 完整类型系统示例

需要一次看清主要数据类型时，直接打开 [完整类型示例](./10-complete-types-example.md)：可运行输入 + 规则 + 输出，覆盖基础、时间、网络、结构化、协议与编码等常见类型。

## 核心特性

- **声明式**：描述「是什么」，而非「怎么做」
- **类型安全**：自动验证与转换（IP、时间、JSON 等）
- **组合性**：小规则组合成复杂规则
- **管道**：预处理（Base64/Hex 等）+ 字段级验证
- **灵活匹配**：顺序、择一、可选、重复

## 版本

当前文档对齐 **wp-lang ~0.10** / **wpadm·wparse 0.42** 行为。语法细节以 [语言参考](./07-language-reference.md) 与 [字段函数](./functions/index.md) 为准。
