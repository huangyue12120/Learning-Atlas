# Learning Atlas v0.38.0 内容清单

冻结日期：2026-12-26。

## 当前发布快照与上游跟踪

| 上游仓库 | 发布快照 revision | 许可证 |
| --- | --- | --- |
| `ai-engineering-from-scratch` | `765c686696f161b328a846a91bceab24e84211d6` | MIT |
| `maths-cs-ai-compendium` | `106eb29316ccc119d56becef3eba1d23dd107cae` | Apache-2.0 |

此表记录 v0.38.0 的可复现发布快照，译文与 submodule 指针沿用 v0.35.0 的 Issue #40 U5 结果。本版只交付 Learning Atlas 前端视觉与交互重设计：实践与理论阅读器统一使用目录、正文和学习工具布局，桌面端保留可调宽面板，窄屏使用带焦点约束的抽屉；不增加译文、实践测验、理论题库或理论关联，不改变学习数据 schema 或 API 契约。理论源锁定 `106eb29316ccc119d56becef3eba1d23dd107cae`，共 26 章、139 篇 target 笔记：95 篇有审核中文译文，9 篇保留历史归档，44 篇新增 target 回退英文原文。实践范围仍有 542 节课程、392 份中文测验、707/2362 条正式证据与 308 条已批准理论关联。

## 根项目许可证边界

- 原创软件代码（`apps/`、`scripts/`、测试和配置）采用 [Apache-2.0](../LICENSE)。
- 原创文档、设计材料和独立中文学习内容采用 [CC BY 4.0](../LICENSE-CONTENT.md)。
- 两个上游 submodule、由其衍生的译文/摘录，以及字体、npm 依赖和其他第三方资产不被根项目重新许可；其归属、版本和适用许可证见 [第三方归属清单](../THIRD_PARTY_NOTICES.md)。

## 内容快照与阅读器范围

上游实践源现有 Phase 0-19 共 542 节课程；内容仓库现有 542 节经审核中文实践课，覆盖全部上游课程。首页展示全部 20 个 Phase；实践阅读器开放 Phase 0–19 的全部 542 节。Phase 13 第 32–45 课已在 v0.27.0 接入当前开放范围。

| 范围 | 经审核实践译文 | 中文测验 | 阅读器状态 |
| --- | ---: | ---: | --- |
| Phase 0「环境与工具」 | 13 | 13 | 已开放 |
| Phase 1「数学基础」 | 22 | 22 | 已开放 |
| Phase 2「机器学习基础」 | 21 | 21 | 已开放 |
| Phase 3「深度学习核心」 | 13 | 13 | 已开放 |
| Phase 4「计算机视觉」 | 28 | 28 | 已开放 |
| Phase 5「自然语言处理基础到进阶」 | 29 | 29 | 已开放 |
| Phase 6「语音与音频」 | 17 | 0 | 已开放 |
| Phase 7「Transformer 深入理解」 | 16 | 1 | 已开放 |
| Phase 8「生成式 AI」 | 15 | 0 | 已开放 |
| Phase 9「强化学习」 | 12 | 0 | 已开放 |
| Phase 10「从零构建 LLM」 | 24 | 11 | 已开放 |
| Phase 11「LLM 工程」 | 17 | 17 | 已开放 |
| Phase 12「多模态 AI」 | 25 | 0 | 已开放 |
| Phase 13「工具与协议」 | 45 | 37 | 已开放 |
| Phase 14「智能体工程」 | 54 | 54 | 已开放 |
| Phase 15「自主系统」 | 22 | 0 | 已开放 |
| Phase 16「多智能体与群体」 | 25 | 2 | 已开放 |
| Phase 17「基础设施与生产」 | 29 | 29 | 已开放 |
| Phase 18「伦理、安全与对齐」 | 30 | 30 | 已开放 |
| Phase 19「综合项目」 | 85 | 85 | 已开放 |
| **合计** | **542** | **392** | — |

当前开放的 542 节课程中，有 534 节提供 VS Code/Python 工作区模板与练习指南；其余 8 节没有 Python 实作资源，其中 P16 的 01、03 课明确保留 TypeScript 上游实现。中文测验覆盖当前开放范围内所有存在上游 `quiz.json` 的课程；其余 150 节上游课程没有 `quiz.json`，不属于待补译测验缺口。Phase 15 的 22 节课程上游均没有 `quiz.json`，因此不凭空创建测验。

理论上游快照包含 26 章、139 篇 target 笔记，均进入首页理论目录。U5 纳入的 311 条原理论关联中，308 条经双来源复核后保留并标为 `approved`，3 条不匹配关联排除且不发布。95 篇 target 理论译文在应用内发布；9 篇保留历史归档身份，44 篇新 target 不冒充中文译文，使用英文原文回退。应用会对相同理论目标去重，并在存在中文正文时保留不同目标的英文入口。

95 个 target 中文译文均以 `status: reviewed`、来源路径、revision 和 SHA-256 记录发布依据；9 个旧条目仅保留归档身份，不作为当前 target 中文正文。译文绑定至上游快照 `106eb29316ccc119d56becef3eba1d23dd107cae`，目录和阅读器中的原文入口仍指向官方 `HenryNdubuaku/intelligent-systems-compendium` 最新英文 `main`。44 个新增 target 目前没有中文正文，英文原文回退不会标作已翻译。

术语基线见 [`docs/translation-glossary.md`](translation-glossary.md)；此前 89 篇理论译文的中英复核见 [`docs/theory-translation-review.md`](theory-translation-review.md)，T7 的逐篇来源、结构与审核结论见 [`docs/t7-theory-review.md`](t7-theory-review.md)。

### R4 理论自测试点

理论测验单独统计，不并入实践的 392 份测验、2362 题或 707 条正式证据。每篇各 3 题（`pre/check/post` 各 1 题），共 9 题和 9 条经逐题对照的正文证据：

| 稳定 `theoryId` | 主题 | 题库 |
| --- | --- | --- |
| `theory/chapter-01-vectors/01-vector-spaces` | 向量空间 | `content/assessments/theory/chapter-01-vectors/01-vector-spaces/zh.json` |
| `theory/chapter-03-calculus/05-optimisation` | 优化 | `content/assessments/theory/chapter-03-calculus/05-optimisation/zh.json` |
| `theory/chapter-04-statistics/03-sampling` | 抽样 | `content/assessments/theory/chapter-04-statistics/03-sampling/zh.json` |

来源、完整译文 SHA-256、审核者及逐题 `reviewNote` 保存在各题库中；本轮审核署名 Codex，不代表外部人工签核。审核边界与逐题结论见[理论测验审核记录](theory-assessment-review.md)。其他理论条目没有正式计分测验，正文练习不会被自动转成题库；新增题库须另批审核。

## 内容验证

发布清单使用以下检查：

```bash
python3 scripts/check_translation_correspondence.py
python3 scripts/check_assessment_correspondence.py
python3 scripts/assessment_review.py --check
python3 scripts/check_source_fingerprints.py
python3 scripts/check_theory_cards.py
python3 scripts/check_repository_hygiene.py
python3 scripts/check_translation_coverage.py
cd apps/local-learning
npm run check
npm test
git diff --check
```

结构检查覆盖 542 份实践译文与 104 份版本化理论条目，并要求译文的列表项不少于原文 2 项以上；测验对应检查逐题核对 392 份中文测验的题数、阶段、正确答案、未译英文和重复解析；来源指纹检查覆盖 1657 条记录；理论卡契约与实践锚点检查覆盖当前发布的 311 张卡；仓库卫生检查阻止学习数据、本地状态、凭据、私钥和常见令牌误入版本库。覆盖率检查已报告 20 个已发布 Phase 没有缺失的实践译文、中文测验或练习指南，并通过 `--fail-on-missing` 发布门禁。P13/45 的私人工作区依赖路径已在 v0.31.0 修复并通过 39 项测试。P19 的目录、根测试与先修依赖按原布局复制；第 76、81 课仅在首次复制时适配张量队列生命周期，保留原算法与测试断言，详细运行结果见 P19 记录。Python-first 例外必须在原位置明确链接到锁定的上游非 Python 实现。

## 上游更新流程

先检查 `main` 是否有新提交：

```bash
python3 scripts/manage_upstreams.py --check
```

准备审核新上游版本时，同步到工作区并运行内容检查：

```bash
python3 scripts/manage_upstreams.py --sync
```

若来源指纹检查失败，先逐项更新和审核受影响的译文、测验或理论关联，再提交新的 submodule 指针。不要把未通过检查的同步结果直接发布。

GitHub Actions 提供四类仓库自定义自动化检查：

- **CI / Validate content and application** 在每次推送和面向 `main` 的 PR 中检查译文结构、1657 项来源指纹、仓库卫生、前端/服务端语法和应用 API 测试，并在已开放 Phase 存在翻译覆盖缺口时给出警告。同步 PR 必须在内容更新后通过此检查才能合入。
- **Automation / Open upstream synchronization PR** 可手动把上游 commit 指针放入一个独立 PR；它不自动合并。PR 正文为中文，附带同步后的翻译覆盖率报告。
- **Monitoring / Report upstream source changes** 每日检测 `main` 是否领先于当前发布快照；报告器先按来源路径匹配已登记的译文、测验或理论关联，并列出已开放 Phase 中新增但尚无中文改编的课程原文、测验和 Python 实作；命中任一项时才将报告用于创建或更新 `[Upstream] Source updates require review` Issue。未命中已登记内容、也不在已开放 Phase 的上游站点、构建工具和其他文件不会创建 Issue。新增理论笔记只列出供参考。之后的检查不再需要审核时，该 Issue 自动关闭。
- **Monitoring / Check translation coverage** 每周检查，并在 `main` 更新实践 submodule 指针、中文实践内容或发布范围时立即检查已进入中文学习范围的 Phase 是否有缺少中文实践译文、中文测验或练习指南的上游课程，创建或更新 `[Coverage] Chinese practice translations missing` Issue，缺口补齐后自动关闭；尚未接入的 Phase 不会被纳入。发布范围由 `scripts/published_scope.py` 维护，并由测试与阅读器的 Phase 列表保持一致。

`manage_upstreams.py --check` 只判断上游跟踪分支是否有新 commit；**Monitoring / Report upstream source changes** 再对已确认的更新生成改动文件、关联内容、SHA-256 影响和 diff 报告。前者是 freshness 信号，后者是 review 报告层。

由于当前仓库未启用 GitHub Advanced Security，官方 dependency-review action 不支持本仓库并会把 Pull Request 标为失败；对应 workflow 暂停，依赖图和 Dependabot 告警仍由 GitHub 的 Security 页面提供。

上游 freshness 检查将退出码 2 解释为“跟踪分支有新提交”；这不是网络或权限错误。报告器随后按内容元数据中的已登记来源路径筛选影响，再把目标 revision 中的原文 SHA-256 与对应指纹比较：命中中文内容或已开放 Phase 出现缺少中文适配的新课程时才创建 Issue；命中已登记内容后，报告明确标注“确认 SHA-256 漂移”才能确认对应英文文件已改变。Issue 会通过 GitHub 的仓库/Issue 关注通知送达维护者；邮件服务不在仓库内保存凭据。两条监控 workflow 只在执行、网络或权限出错时失败，需要审核时运行保持成功。所有 action 按 commit SHA 固定，并由 Dependabot 每周更新；CI 使用 `.python-version` 指定的 Python 版本。

## 当前边界与限制

- 上下文理论层只呈现经过批准的关联；不会自动发布候选关联。
- 实践阅读器目前加载 Phase 0–19 的 542 节课程；上下文理论层仍只呈现经过批准的关联。
- 中文测验目前覆盖当前开放范围内有上游 `quiz.json` 的 392 节课程，另有 150 节上游课程没有测验文件。
- 完整理论目录包含 26 章、139 篇 target 笔记；95 篇审核中文译文进入发布，9 篇旧内容作为归档，44 篇新增 target 回退英文原文。理论卡和理论阅读器的原文入口均跟随官方 `main`。
- 理论课程按稳定 `theoryId` 独立保存浏览位置、显式学习标记、笔记、复习项、草稿和助理对话；3 篇试点支持预测、自测、正文证据回看与错题复习。百分比与分数不代表掌握；理论工作区、marimo 及题库全量扩展仍未交付。
- SQLite 自动迁移至版本 2；schema 6 备份覆盖全部理论学习数据，schema 3/4 保留理论数据，schema 5 仅替换理论阅读状态、保留 R2–R4 数据。原子恢复、过期草稿和导入撤销规则见 ADR 0024 与内容契约。
- 应用仅运行在 `localhost`，不提供账户、多设备同步或托管模型服务。
- 学习数据备份不包含模型连接；完整迁移请按首次使用文档复制个人数据目录。
