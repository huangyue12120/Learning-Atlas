# Issue #40 · U2 理论结构迁移

完成日期：2026-12-13。此项交付结构迁移契约与兼容实现，不是正文审核、理论关联批准或新版本发布。正式发布仍为 v0.34.0，两个 submodule 指针保持不变。

## 冻结输入与迁移账本

- base：`9850ee574a370bc1cde59de98b394e953775b67d`，20 章 / 104 篇。
- target：`106eb29316ccc119d56becef3eba1d23dd107cae`，26 章 / 139 篇。
- U0 原始事实：[完整清单](issue-40-upstream-impact.json)。不回改其中 `approved: false` 的历史候选。
- 逐条可执行账本：`apps/local-learning/src/theory-structure.ts` 的 `theoryIdentities`，包含 `theoryId`、`basePath`、`targetPath`、`translationPath`、`aliases` 和 `relatedPaths`；启动时拒绝重复标识或来源路径。

账本覆盖全部 104 个旧路径和 139 个目标路径：40 条原路径、55 条移位、9 条归档、44 条没有旧条目一对一映射的目标。44 不是已确认的独立新内容数量，包含旧主题拆分与扩写，交 U4 评估。55 条移位只确认身份连续性；54 条正文摘要已变，仍须 U3 复核。

## 章节对应与中文标题

标题按完整目录名绑定，不按编号套用旧标题。base 与 target 分别建目录，不混合两个快照。

| 旧章节 | target 章节与标题 | 身份处理 |
| --- | --- | --- |
| 01–08 | 01–08 原主题 | 原 ID、原译文目录 |
| 无 | 09 信号处理 | 新 ID，U4 评估 |
| 09 音频与语音 | 10 音频与语音 | 5 篇保留旧 ID |
| 无 | 11 认知科学 | 新 ID，U4 评估 |
| 20 的脑机接口 | 12 神经人工智能（NeuroAI） | 脑机接口保留旧 ID，其余 5 篇新 ID |
| 10 多模态学习 | 13 多模态学习 | 5 篇保留旧 ID |
| 11 自主系统 | 14 自主系统 | 5 篇保留旧 ID |
| 12 图神经网络 | 15 图神经网络 | 5 篇保留旧 ID |
| 13 计算与操作系统；16 的 ARM、x86、RISC-V | 16 计算与操作系统 | 分别保留原 ID；三篇指令集笔记改为 06、07、08 |
| 14 数据结构与算法 | 17 数据结构与算法 | 含 00 基础在内的 6 篇保留旧 ID |
| 15 生产软件工程 | 18 生产软件工程 | 5 篇保留旧 ID |
| 16 的 C++、硬件、CUDA、Triton、Vulkan | 19 CUDA 与 GPU 编程 | 5 篇保留旧 ID；新增 05–07 教程 |
| 17 AI 推理 | 20 AI 推理 | 5 篇保留旧 ID |
| 18 机器学习系统设计 | 21 机器学习系统设计 | 5 篇保留旧 ID |
| 19 应用 AI 的部分主题 | 22 金融人工智能；23 分子设计；24 生物人工智能（BioAI） | 旧条目归档，相关主题不是等价替代 |
| 20 前沿 AI 的部分主题 | 25 量子机器学习；26 神经形态计算 | 旧条目归档，相关主题不是等价替代 |

## 稳定标识、译文目录与旧链接

1. 已发布条目永久沿用 base 的路径派生 `theoryId`。例如 `theory/chapter-09-audio-and-speech/01-digital-signal-processing` 在 target 第 10 章仍是同一 ID；当前位置由 `chapterSlug`、`position`、`sourcePath` 表达。
2. 55 条移位的 target 路径派生 ID 只是 alias，不作为第二个内容或学习数据键。API 和页面统一返回 canonical ID；规范化 URL 时保留 `lessonId`、hash 等上下文。未知条目返回 404，不猜测相近 ID。
3. 新目标没有一对一前身时使用 target 路径派生 ID；以后再移动也须保留这个 ID，并显式登记 alias，不能重新计算个人数据键。
4. `translationPath` 继续指向稳定 ID 对应的旧 `content/translations/theory/<chapter>/<note>/zh.md`。U3 修改审核后的来源路径、revision、SHA-256 和正文，不为章节重排移动译文目录。
5. alias 绝不绕过 `reviewed`、`branch: main`、来源路径一致与当前 SHA-256 门禁。旧路径译文即使摘要巧合一致，也不能作为新路径的已审核中文正文。正文 API 重新检查门禁，不能信任旧索引的可读标记。
6. `/api/theory/resolve?theoryId=...` 返回 canonical ID：`available` 附当前条目，中文是否可用仍看 `note.readKind`；`unavailable` 附 `archived` 或 `source-missing`。缺失时页面显示状态，不伪造正文或静默跳到其他主题。

当前 base 的九个旧条目仍可照常阅读。切换到不含旧源的 target 后才显示归档状态；归档不是删除译文或个人记录的指令。本轮未实现理论个人数据、数据库迁移或备份格式，这些仍属 R0。

## 九条归档决策

以下保留旧 ID 与译文目录，`targetPath: null`；`relatedPaths` 仅供状态页和 U4 查找，不登记 alias，不继承进度或审核状态。

| base 条目 | 策略与相关目标 |
| --- | --- |
| 19/01 AI for finance | 一个概览扩为 22 章五篇；不选其中一篇承接全部旧身份 |
| 19/02 protein design | 23 分子设计与 24 BioAI；两类任务范围不同，不合并身份 |
| 19/03 drug discovery | 23 章五篇；发现流程拆成表示、性质、对接、生成等主题 |
| 19/04 agentic systems | target 无合适一对一来源；归档，不以图算法或语言模型代替 |
| 19/05 healthcare | 24 章六篇；临床主题与新增生物学内容不等价 |
| 20/01 quantum machine learning | 25 章五篇；旧空源不因新内容同主题而继承已审核状态 |
| 20/02 neuromorphic computing | 26 章五篇；旧空源不承接新正文 |
| 20/03 datacentres in space | target 无合适来源；归档 |
| 20/04 decentralised AI | target 无合适来源；归档 |

脑机接口不在这九条中：旧 `20/05` 与新 `12/06` 一对一映射，但正文变化照样交 U3 复核。

## 关联来源重映射与 LangGraph 去留

`planTheorySourceMigration(sourcePath)` 提供源路径到稳定 ID、目标源、旧译文目录和相关主题的纯计划接口；所有结果明确 `requiresContentReview: true`、`associationApproved: false`。311 条正式关联均有映射：172 条原路径、139 条移位，没有指向九条归档笔记的正式关联。

不把旧来源路径加入服务端当前来源索引。`approvedTheoryCards()` 继续严格核对 YAML 声明的真实路径和摘要，不因 alias 自动替换来源或允许旧摘要。U3/U5 须对移位关联改路径并核对 theory anchor、卡片及双端指纹；原路径也须检查正文变化。来源迁移不等于小节锚点或语义已通过。

U1 两条暂缓关联已按 target 重新检查：

| 隔离候选 | U2 结论 | target 证据与边界 |
| --- | --- | --- |
| `11-llm-engineering/16-langgraph-state-machines/state-machine-orchestration.yaml` | 无合适改绑目标，不随 U5 发布，候选保持 draft | `06/05 distributed deep learning` 的 Fault tolerance 讲训练恢复；`21/04 ML systems design` 的 ML Pipelines 讲流水线重试和幂等，不支持 reducer、条件边、interrupt 或持久状态图 |
| `14-agent-engineering/13-langgraph-stateful-graphs/state-graph-orchestration.yaml` | 无合适改绑目标，不随 U5 发布，候选保持 draft | `17/04 graphs` 仍是表示、BFS/DFS、最短路、拓扑序及 ANN，不支持 checkpoint、恢复与人工介入 |

全量 target 的 `LangGraph` / `durable execution` 检索没有合适笔记；ASR 的有限状态转换器、结构化解码 FSM、SELFIES 状态机也不等于持久执行理论。没有强行找同词替代。结论不回改 U1 历史 `hold-for-u2-rebinding` 记录；U5 必须显式排除两条候选，并移除/禁用对应旧正式关联，不能因旧文件仍为 approved 而意外恢复可见。将来有合适理论时另建候选，重新双来源审核。

## 验收与后续边界

- U2 专项测试覆盖冻结清单全部路径、104 个旧 ID 和译文位置、55 个 alias、26 章标题、9 个归档状态、311 条关联计划、缺失源、未知 ID、中文门禁和 API 兼容。
- 浏览器测试覆盖 1440px / 375px 的 alias、canonical URL、实践上下文、归档相关主题和缺失/未审核正文。归档与缺失状态使用 API mock，不宣称正式目录已切换 target；截图位于 `/tmp/atlas-u2-archived-1440.png`、`/tmp/atlas-u2-archived-375.png`。
- 验证命令及结果见 [项目进度](project-progress.md) 的 U2 验收表。当前仍为 20 章 / 104 篇，不以 target 139 篇扩大中文发布分母。
- U3 负责既有正文、元数据和关联来源复核；九条归档只保留历史内容。U4 负责新主题和翻译批次。
- U5 负责候选集成、两个关联的排除、指针推进、真实 target 整站验收、版本及发布文档。本轮不推进指针、不发布、不关闭 Issue #40，也不把 U2 误记为 R0 全部完成。
