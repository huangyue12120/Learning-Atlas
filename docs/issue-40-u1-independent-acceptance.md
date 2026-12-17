# Issue #40 · U1 独立验收报告

日期：2026-12-13。审核者：独立质量审核子代理 `/root/u1_acceptance`。本报告复核既有 U1 隔离候选，不是前序制作记录，也不冒充外部人工审核。用户本轮委托独立代理完成候选验收和 12 条理论关联去留判断；正式 `content/` 回写、理论迁移、关联发布、submodule 指针与版本发布仍分别受 U2–U5 门禁约束。

## 最终结论

**接受修复后的 r43 U1 隔离候选，可交 U2–U5；没有阻止 U1 隔离阶段验收的遗留问题。** 最终候选位于 `/tmp/atlas-u1-acceptance-20261213-r43`，独立重建位于 `/tmp/atlas-u1-independent-acceptance-20261213-a2`；两者逐字一致，`inventory.json` SHA-256 均为 `d6a91f2faa1edcd5241cb3aa6565093a58cd3a80229fe628c3f92bd4e4632b84`。

原始 r41 候选曾因 Phase 2 的 20 道题正确索引与中文选项错位而被本审核拒绝。r43 已修复 Phase 2 全部 71 道变化题，并加入两条回归防护；本审核逐题复验 71 / 71 后未再发现语义错位。该历史问题和修复过程保留在报告中，因为它说明结构校验不能替代高风险选项变更的语义复核。

12 条理论关联的最终去留是：6 条直接保留、4 条修改后保留、2 条暂缓到 U2 改绑、0 条拒绝。这里的“保留”是 U1 隔离候选的去留决定，不是发布批准。12 个候选文件仍全部为 `draft`，inventory 状态仍是 `partial-review-only-not-publishable`；本验收不会把任何关联自动提升为 `approved`。

## 实际审查与验证

### 全量机器核验

- r43 与独立 a2 均生成 542 个 artifact：19 份实践译文、385 份测验、119 份证据映射、3 份证据正文补注、12 条理论关联、4 份工作区指南；385 / 385 份测验已复核，0 pending，`validationFailures: []`。
- 385 份测验共 2321 题。候选中 332 道 `correct` 变更题的索引全量等于冻结 target；所有 artifact 的 base/candidate SHA 与实际文件一致。
- 119 / 119 份证据映射共 701 条链接；引文落点、来源指纹、映射非空和摘要全量通过。66 个 review input 的 SHA 与当前制作输入一致。
- 制作器回归 26 / 26 通过；`check_inputs.py` 报告 385 个输入、0 pending、0 failure。新增回归会拒绝“target 正确索引变化，但候选选项仍完全保持已发布顺序”的输入。
- 冻结 Python 的 4 个入口和 1 个测试命令均 exit 0，Agent Loop 实际执行 7 个测试；不是零测试假通过。
- 当前发布树来源指纹 1660 / 1660 通过；`git diff --check` 通过。
- 32 条 `correspondenceWarnings` 已逐条展开核对，均由中文化、移除无依据数字或不保留英文专名触发；未发现新增技术词遗漏或选项错位。

### 内容语义核验

- 全量阅读 19 课的 48 组译文编辑和 3 课的 9 组证据正文补注，对高风险数值、版本、API 名称、统计边界和安全表述对照冻结 target。
- 原始 r41 问题定位后，对 r43 Phase 2 全部 71 道变化题逐一核对题干、选项语义、正确索引和解释；20 道原错位题以及另外 51 道选项措辞或位置变化题均已修正。另有 4 道 target 选项变化但中文数组无需调整的题，经逐题核对仍保持语义对应。
- 对 701 条证据链接做全量结构、指纹、落点和摘要核验，并语义抽查 12 / 119 份映射的首尾链接，共 24 / 701 条，覆盖 Phase 0、Phase 1 与 Phase 19；样本中的题干、正确项、解释、引文和 review note 对应。
- 逐条读取 12 张候选卡、冻结实践锚点和冻结理论笔记，并复核 4 张“修改后保留”卡的修订文本已落到 r43。
- 阅读 4 份指南差异和 Python 执行记录；梯度检查点导语已明确为“未使用检查点的常规训练会为反向传播保留每个中间激活”，消除了原先的无条件表述。

这里没有声称独立人工逐字复核全部 2321 题或逐条语义审阅 701 个证据链接。全量覆盖的是来源、结构、摘要、索引绑定、引文落点、制作输入和审核记录完整性；语义结论来自全量编辑审查、Phase 2 定向全检、12 卡逐条审核及分层证据抽样。

## 原始 r41 阻塞与修复验收

r41 的 Phase 2 有 20 道题只把 `correct` 更新为 target 索引，却让中文 `options` 保持 base 顺序，导致 20 / 20 的索引均指向错误答案。例如 `svm-pre-2` 的 target 正确项是 margin，但 r41 的新索引指向“训练集正确分类点的数量”；`timeseries-post-3` 的 target 正确项是 walk-forward 只用过去训练、未来测试，但 r41 的新索引指向“K 折不能用于数值数据”。

r43 的处置已通过独立复验：Phase 2 全部 71 道变化题的中文选项按 target 语义调整，20 道正确索引变化题均重新定位正确答案；另外 51 道选项变化题也逐题核对。制作器新增回归拦截明显的旧顺序误用，全量 332 个变化索引与 target 一致。因此该阻塞已关闭，不再阻止 U1。

## 译文、证据、指南与 Python 判断

- **译文：接受隔离候选。** 19 课的编辑整体忠实于 target，并收紧了无来源性能数字、版本默认值和统计边界。梯度检查点导语的条件限定已落实。
- **证据映射：接受隔离候选。** 119 / 119 份、701 条记录的完整性、摘要和落点通过；24 条分层语义样本未见错误。Phase 2 当前没有正式证据映射，Phase 2 题目修复没有使这 119 份映射摘要失效。U5 正式回写时仍应复跑全量证据校验。
- **指南与 Python：接受隔离候选。** 4 份指南的运行路径符合私人工作区布局，Agent Loop 明确嵌套测试和 AST 白名单边界；5 个冻结执行命令通过。U5 仍须在应用实际创建的新学习数据目录中验证递归复制和不覆盖旧文件。
- **制作脚本：接受本次 U1 用途。** 隔离写入、冻结对象读取、重复 key、题目 ID、来源摘要、卡片 `draft` 状态和证据完整性防护有效；本次新增的选项顺序回归覆盖了 r41 暴露的明显失配模式。语义翻译本身仍需风险分层人工审核。

## 12 条理论关联去留

| 候选 | 结论 | 来源与关联强度判断 |
| --- | --- | --- |
| `01-math-foundations/11-singular-value-decomposition/svd-decomposition.yaml` | 修改后保留 | 实践锚点与矩阵分解理论都直接支持 SVD、秩、截断和伪逆；标题已从“旋转与缩放”修为“正交变换与缩放”，正文也明确正交变换可含反射。 |
| `06-speech-and-audio/02-spectrograms-mel-features/stft-mel-mfcc.yaml` | 修改后保留 | 实践和 DSP 理论都覆盖 STFT、窗、梅尔和 MFCC；卡片已区分幅度谱与由幅度平方得到的功率谱，不再混称频带能量。 |
| `07-transformers-deep-dive/02-self-attention-from-scratch/scaled-dot-product-attention.yaml` | 保留 | 两端的 Q/K/V、`softmax(QKᵀ/√d_k)V`、按键轴归一化和缩放目的直接对应；关联强。 |
| `10-llms-from-scratch/01-tokenizers/subword-tokenisation.yaml` | 修改后保留 | 理论直接覆盖 BPE、WordPiece、Unigram 与词表权衡；卡片已区分字符覆盖的字符集前提和字节级可逆预处理下的覆盖。 |
| `10-llms-from-scratch/15-speculative-decoding-eagle3/speculative-rejection-sampling.yaml` | 保留 | 理论支持 draft/verify、拒绝采样保持目标分布与前缀缓存背景；残差规则和 KV 回滚由实践锚点补足，边界清楚。 |
| `10-llms-from-scratch/34-gradient-checkpointing/activation-recomputation.yaml` | 保留 | 理论明确讲 activation recomputation、额外计算与训练内存构成；实践提供选择性策略和峰值模型，卡片未再声称间隔与显存单调对应。 |
| `11-llm-engineering/16-langgraph-state-machines/state-machine-orchestration.yaml` | 暂缓到 U2 改绑 | 当前理论笔记讲分布式训练、梯度同步和故障检查点，不支撑 reducer、条件边、节点副作用或 LangGraph 恢复语义；不能仅凭实践单端发布该关联。 |
| `14-agent-engineering/01-the-agent-loop/autoregressive-agent-loop.yaml` | 修改后保留 | 理论能支撑自回归条件生成和采样，但不直接支撑工具消息协议；summary 已明确工具回写、停止条件与安全边界来自实践课程。 |
| `14-agent-engineering/13-langgraph-stateful-graphs/state-graph-orchestration.yaml` | 暂缓到 U2 改绑 | 当前图论笔记侧重邻接表示、BFS/DFS 和最短路，不能实质支撑 durable execution、检查点、人工介入或状态恢复；U2 应改绑状态机/工作流理论，无合适笔记则不发布。 |
| `17-infrastructure-and-production/04-vllm-serving-internals/pagedattention-continuous-batching.yaml` | 保留 | 理论直接覆盖 prefill/decode、连续批处理、PagedAttention、块表与调度；chunked prefill 细节由实践补充，关联强。 |
| `17-infrastructure-and-production/06-sglang-radixattention/prefix-cache-and-prompt-ordering.yaml` | 保留 | 理论直接覆盖前缀缓存与 SGLang 基数树，实践提供提示词排序、调度和驱逐边界；卡片没有把最长前缀调度误写成发布版默认。 |
| `17-infrastructure-and-production/28-self-hosted-serving-selection/inference-frameworks-for-serving-selection.yaml` | 保留 | 理论框架比较与实践的硬件、规模、负载决策直接对应；候选移除了无一手来源的固定吞吐差距，保留为实测决策。 |

4 张“修改后保留”卡的修改已在 r43 落实；2 张“暂缓”卡只保留为 U2 改绑输入，不得进入正式发布。其余 6 张直接保留卡和 4 张修订卡也都继续保持 `draft`，直到 U2 稳定理论路径并由 U5 完成正式发布门禁。

## 阶段边界与后续门禁

U1 隔离验收现已完成，可以交接后续阶段，但本结论不授权绕过以下门禁：

1. U2 迁移理论内容时，为两张暂缓卡找到真正支持状态机、工作流和持久执行的理论来源；找不到则删除关联而不是弱绑。
2. U3–U4 继续在隔离学习数据上验证应用适配、递归复制和“不覆盖已有学习者文件”，不要直接写入个人数据。
3. U5 正式回写前重跑测验、证据、来源指纹、Python 与应用级验证；只有届时才决定哪些 `draft` 卡可以批准发布。
4. 正式回写属于用户可见内容里程碑时，按仓库规则同步 SemVer、README、发布说明、内容清单和应用版本；当前 U1 审核工具与隔离候选本身不触发版本发布。

因此，本报告的最终裁决是：**U1 隔离候选接受；U2–U5 尚未完成；12 条理论关联没有任何一条因本验收自动获得正式发布批准。**
