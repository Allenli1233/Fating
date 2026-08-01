# Fating：本地 PRD 基线

原始文档：[飞书 PRD](https://scn9l9rap6db.feishu.cn/wiki/DdnGwVpxXirsfokTpHlcIlusnbg)

- PRD 版本：Hackathon MVP v1.0
- 产品形态：移动端优先 Web App
- 本地整理日期：2026-08-01
- 当前项目名：Fating
- PRD 原始产品名：五行有缘
- 用途：作为后续产品设计、接口设计、实现计划和验收的唯一需求基线。

## 文件说明

- `prd-baseline.md`：按新版 PRD 逐章整理的结构化需求基线。
- `implementation-matrix.md`：全部能力的真实实现、简化实现和演示模拟分层。
- `corrections.md`：此前讨论与新版 PRD 的差异及修正。

## 基线规则

1. 后续方案与本地基线冲突时，以飞书原文为准。
2. 内部匹配分数用于排序，用户侧展示关系类型、关键词和推荐理由，不展示“命中注定百分比”。
3. 八字计算和匹配结果由确定性规则产生；LLM 只负责解释、柔化、破冰和报告生成。
4. 黑客松需要展示完整产品闭环，但不要求所有后台能力都达到生产级。
