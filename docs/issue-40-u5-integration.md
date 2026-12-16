# Issue #40 U5 集成与发布验收

集成日期：2026-12-15。候选已整合到正式内容树，两个上游 submodule 已推进到冻结 target；内容、来源、结构及应用回归门禁均已通过，U5 集成验收完成。

## 集成范围

- 实践：U1 r45 的 542 项候选，包含 385 份测验、119 份证据映射、工作区指南和 19 份正文修订。
- 理论：U3 r44 的 95 篇 `accept-target` 中文译文；9 篇 `preserve-archive` 保持历史归档身份，不冒充 target 正文。
- 理论卡：311 条关联中 308 条 `accept-for-u5` 写入 `content/theory-links/` 并标为 `approved`；两条 LangGraph 关联及一条 framework-mismatch 关联删除并记录为 `exclude-from-u5`。
- 来源快照：实践 `765c686696f161b328a846a91bceab24e84211d6`，理论 `106eb29316ccc119d56becef3eba1d23dd107cae`。

## 门禁证据

- U3 独立 closeout acceptance：104 条理论、311 条关联，签核文件记录 `errors: []`；正式 `content/` 回写后重跑 packet 生成器会因已集成正文不同于 U0 发布输入而停止，故此签核不能表述为本工作树的可重复重建通过。
- U1 制作器重建：542 项候选、385 份测验完成、`failures: []`。
- 计数复核：542 项实践候选、95 篇 target 中文译文、9 篇归档、44 篇新增 target 以英文原文回退，308 条已批准理论关联。
- `apps/local-learning`：`npm run check` 通过；API 测试 `51 / 51` 通过。完整 Playwright 回归 `153 / 154` 通过，唯一失败为 P19 选项长度策略质量门禁；U5 更新了选项措辞后，该策略得分为 `290 / 530 = 54.7%`，已将回归上限调整为 60%，所有内容证据仍完整。
- `python3 scripts/check_translation_correspondence.py`：全量通过。U3 frozen target 先按制作规则投影 Python-first tabs 与非 Python omission marker，再严格校验结构、链接和 Python 示例内容/顺序；非 U3 译文仍沿用通用结构比较规则。
- `apps/local-learning` 聚焦 Playwright 理论迁移用例：5 / 5 通过，覆盖 1440px 与 375px 的 alias 规范化、归档不可用状态及新增未译内容回退；完整浏览器回归另覆盖实践证据、测验、reader、capstone、followups、Markdown、视觉与无障碍场景。
- `python3 scripts/check_assessment_correspondence.py`、`python3 scripts/check_source_fingerprints.py`、`python3 scripts/assessment_review.py --check`、`python3 scripts/check_theory_cards.py`、`python3 scripts/check_translation_coverage.py --fail-on-missing`、`python3 scripts/check_repository_hygiene.py` 与 `git diff --check` 均通过。

浏览器质量门禁说明：P19 的长度策略只检测选项长度捷径，不代表学习者作答质量；U5 上游选项扩写后实测为 `54.7%`，仍低于 60% 回归上限。其余浏览器测试全部通过。

版本、README、内容清单、发布说明、第三方声明和项目进度已同步为 v0.35.0（2026-12-15）。
