# 使用指南

本目录是 Warp Parse 用户文档入口。建议按下面分层阅读（与侧栏一致）。

## 1. 入门

1. [产品概览](01-cli/overview/product.md)
2. [快速开始](01-getting-started.md)
3. [WarpParse 核心概念速查](00-core-concepts.md)
4. [WarpParse 与 Vector 对比](06-warp-parse-vs-vector.md)

## 2. 运行与配置

- [CLI 使用手册](01-cli/index.md)
- [配置指南](02-config/index.md) — 工程 / route / `wparse.toml` 怎么写
- [连接器管理](05-connectors/index.md) — 各 Source/Sink **type** 的参数与示例

配置与连接器的分工：先在配置里声明 `connect` 与可覆盖参数，再到连接器文档查具体 type 的字段含义。

## 3. 规则语言

- [WPL 规则语言](03-wpl/index.md) — 解析与抽取
- [OML 对象模型语言](04-oml/index.md) — 组装、富化与输出
- [WarpFusion 与 WFL](12-wfusion/index.md) — 规则融合、语法与函数参考

## 4. 运维与排障

- [Wp-Monitor](10-monitor/guide.md)
- [排障指南](09-faq/troubleshooting.md)
- [用户建议 Q&A](09-faq/user_suggestions_qa.md)
- [wp-skills](11-skills/wp-skills.md)

## 5. 进阶练习

- [WPL 学习目标与练习](07-wpl-learning-objectives.md)
- [实战教程 (T1-T4)](08-hands-on-tutorials.md)
