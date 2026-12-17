# Issue #40 · U3 独立关联审核

日期：2026-12-14。审核者：Codex 独立质量审核子代理（本次用户明确授权）。本报告不是项目维护者身份声明，不修改正式 `content/`、submodule 指针或发布版本；结论只用于 U3 隔离候选交 U5 前的独立质量门禁。

## 审核输入与方法

- U3 隔离包：`/tmp/atlas-u3-review-20261214-close`；`associations.json` SHA-256 为 `13bcb1ac48cd3d22378ac0cd15a0268027b371c82f45f6a9e2da54145133cfb4`。
- U1 隔离输入：`/tmp/atlas-u1-acceptance-20261214-close`；实践 revision 为 `765c686696f161b328a846a91bceab24e84211d6`，理论 target 为 `106eb29316ccc119d56becef3eba1d23dd107cae`。
- 对照 final2：`/tmp/atlas-u3-review-20261214-final2`；`associations.json` SHA-256 为 `d12a23c84352066c951ba87c4194ab34e5d9761077511047b3af371d9f4a2472`。逐路径比较 311 条记录后，候选摘要、实践/理论来源、翻译摘要和锚点均未变化；仅 `11-llm-engineering/17-agent-framework-tradeoffs/orchestration-abstraction.yaml` 的 `blockers` 与 `disposition` 更新为本审核已经报告的第三条排除。因此 311 条独立结论可映射到 final2，但原审核包 SHA 仍保留为实际审核输入；这项比对不构成维护者签核。
- 对 311 条候选逐条读取完整 `candidate.yaml`、实践英文 `practice-target.md`、实践中文 `practice-zh.md` 与理论英文 `theory-target.md`，核对双端锚点、七个卡片字段及证据职责。没有把旧 `approved` 状态、标题命中或路径迁移当作语义结论。
- 逐项结果见 `review/issue-40-u3/association-review.json`。每条记录绑定 `path` 与 `candidateSha256`，并留下实践证据、理论证据、锚点和整卡语义四项结论。

## 独立结论

311 条全部完成双来源复核：308 条可作为 `accept-for-u5` 候选，3 条必须 `exclude-from-u5`。这里的接受表示卡片语义可由实践端和受限理论端共同支持，不把工程细节冒充理论证据；它不等于正式发布批准。

两条 U2 已固定排除的 LangGraph 卡结论正确：

- `11-llm-engineering/16-langgraph-state-machines/state-machine-orchestration.yaml`：实践卡讨论 reducer、条件边、checkpoint 与恢复；理论落点是分布式深度学习，只支持训练并行和训练检查点，不能支持持久状态图。
- `14-agent-engineering/13-langgraph-stateful-graphs/state-graph-orchestration.yaml`：实践卡讨论持久 agent state、条件边、checkpoint 与人工介入；一般图论只支持图表示与遍历，不能支持 durable execution。

独立审核新增一条排除：

- `11-llm-engineering/17-agent-framework-tradeoffs/orchestration-abstraction.yaml`：卡片比较 graph、role、actor 三类 agent framework 的状态所有权、消息、同步、重试和恢复；理论全文 `chapter 06 - machine learning/05. distributed deep learning.md` 只讨论 GPU 分布式训练、并行策略与通信原语。两者没有足够的一对一理论证据，候选摘要本身也承认理论笔记未专门讨论 agent framework。该卡不得随 U5 发布；以后有合适的 agent orchestration 理论来源时应重新建候选并重做双来源审核。

其余 308 条的理论落点有些只提供局部基础，例如范数对 SVM/KNN、概率分布对 GMM/VAE、信息论对稳定交叉熵、图论对搜索树。卡片已把算法或工程细节留在实践端，理论端没有被扩张为整课证据，因此可受限接受。

## 门禁与边界

- 原审核清单的摘要保留为实际审核输入。对 final2 的显式比对仅确认候选与来源摘要一致，并将审核已指出的第三条排除落实到 `blockers` / `disposition`；任何候选或双端来源变化都必须重审相应条目，不能仅凭路径对应迁移结论。
- U3 完成记录必须把三条排除写入最终 `acceptance.json`，并让制作/校验脚本阻止 U5 恢复旧正式关联。只固定两条 LangGraph 会遗漏本次发现。
- 本审核没有执行理论正文 Python、打开 SVG、做浏览器视觉验收，也不替代 95 篇正文与 9 篇归档的逐篇验收；这些证据应由相应 U3 审核记录单独提供。
