# Issue #40 · U3 既有理论同步进展

日期：2026-12-14，独立收尾更新于 2026-12-15。**U3 隔离验收已完成。** 本轮交付可复现隔离候选、来源/结构检查、绑定候选摘要的 Codex 预审记录和可执行的逐项签核门禁；2026-12-15 维护者授权的 Codex independent closeout 已写入完整签核记录并通过 `--require-complete`。在 U3 隔离阶段，正式版本仍为 v0.34.0，两个 submodule 指针和正式 `content/` 均未修改；随后 U5 已将通过验收的候选集成并发布为 v0.35.0，详见 [U5 集成验收](issue-40-u5-integration.md)。

## 输入与制作结果

理论 base 为 `9850ee574a370bc1cde59de98b394e953775b67d`，target 为 `106eb29316ccc119d56becef3eba1d23dd107cae`。身份、路径与归档策略采用 [U2 迁移契约](issue-40-u2-structure-migration.md)，不重新推断同名关系；44 个无一对一前身的目标仍交 U4。

制作与校验入口见 [`review/issue-40-u3/README.md`](../review/issue-40-u3/README.md)。候选采用 U0 正式文件摘要和冻结 Git 对象校验输入，并用 `production.json` 绑定制作脚本、翻译编辑批次、身份表、冻结清单及结果清单；校验时从这些输入重新生成候选作字节比较。

| 材料 | 数量 | 状态与边界 |
| --- | ---: | --- |
| 稳定旧身份 | 104 | 全覆盖，不扩大当前发布分母 |
| 原路径目标 | 40 | 重新核对来源，不假设正文未变 |
| 移位目标 | 55 | 保留旧 ID 和译文目录；更新来源路径、revision、SHA-256 |
| 目标正文候选 | 95 | 80 篇显式正文编辑，15 篇仅 Python 更新、忽略 Python 后正文一致；全部 `draft` |
| 历史归档 | 9 | 原文件逐字节保存，不承接 target 正文、来源或审核身份 |
| Python 代码块 | 569 | 95 篇目标候选中的 PyTorch/JAX 按目标顺序逐字保留；AST 校验，不等于运行测试 |
| 理论关联候选 | 311 | 139 条移位、172 条原路径；全部 `draft`，没有自动批准 |
| 正文预审覆盖 | 35 / 95 | 向量、矩阵、微积分、统计、概率各五篇，加机器学习五篇和计算语言学五篇；只对记录绑定的候选/来源摘要有效，不是维护者签核通过数 |
| 主代理关联专题预审 | 42 / 311 | 原有六条与十条，加统计/概率二十六条；这是专题记录覆盖，不代表其余关联缺少独立审核 |
| 独立关联审核 | 311 | 独立子代理逐条审核；308 条建议作为 U5 候选，3 条排除。旧审核清单与 r44 比对一致（第三条排除已落实）；不等于正式发布 |
| 逐项签核记录 | 104 + 311 | 2026-12-15 授权收尾绑定 r44 候选与来源摘要：95 条 `accept-target`、9 条 `preserve-archive`、308 条 `accept-for-u5`、3 条 `exclude-from-u5` |

翻译编辑覆盖优化器、强化学习、语言模型、音频、多模态、自主系统、图算法、操作系统、生产工程、GPU、推理和系统设计等变更；脑机接口由旧空源建立完整正文候选及六段目标 Python 示例。Triton 上游自动调优示例含 `...` 签名，不能解析为 Python：例外只对冻结源路径、代码索引和 SHA 生效，并要求中文编者注明确其为不可直接执行的占位伪代码。没有修写源代码掩盖问题。

## 正文预审范围与发现

逐篇记录见 [`review/issue-40-u3/semantic-review.md`](../review/issue-40-u3/semantic-review.md)。35 篇预审均读取完整英文 target 和中文 candidate，记录公式与数值手工核对、Python 上下文、图片/章节引用及具体语义问题；候选摘要已核对到对应重建包。覆盖数包括仍有问题或边界待确认的条目，不能解释为 35 篇已验收，另外 60 篇目标候选及 9 篇归档也不能据此推定已审。

统计与概率十篇、机器学习五篇及计算语言学五篇的主要发现与处理如下。正文预审覆盖仍为 35 / 95 篇；这是历史预审覆盖，不是最终包的验收数。逐项记录只对其绑定的候选摘要与来源摘要有效；候选或来源摘要不一致时必须重审，不能将此前的覆盖记录自动移到 final2。

| 预审篇目 | 发现、修复与边界 |
| --- | --- |
| 统计学基础 | 手工核对骰子期望与中心矩；为 `where="mid"` 绘制的 CDF 补注整数跳跃和右连续边界 |
| 统计量 | 区分总体型方差与贝塞尔修正的无偏估计；补注 Spearman 并列值平均秩与 Pearson 常数输入限制 |
| 抽样 | 补注有限总体与相关样本对标准误的影响、分层设计/加权前提，以及 JAX 随机键复用问题 |
| 假设检验 | 核对 z/p 例值；补注合并方差分母、Mann–Whitney 并列值与方向，统计量输出不等于显著性判定 |
| 统计推断 | 补注 t 区间前提；两组功效例原公式少系数 2，每组 126 时理论功效约 0.51，80% 近似设计需每组 251 |
| 计数 | 核对排列、组合、委员会与可重复组合；本轮无新增正文编辑，不把代码文本核对记作实际枚举运行 |
| 概率概念 | 核对条件概率、独立性、Bayes 与链式法则；修订概率 0/1 与几乎必然的边界，以及频率主义/贝叶斯方法的输出分类概括 |
| 概率分布 | 补注 PMF/PDF 分类边界、负二项参数化、标准化 CLT、Gamma 整数事件解释、Beta 偏度及截断归一化限制 |
| 贝叶斯与序列模型 | 区分高斯先验/L2 与权重衰减；限定 Markov 示例、修正矩阵章节引用，并区分 Viterbi 路径概率和观测似然 |
| 信息论 | 补注差分熵的尺度、KL 零概率/数值截断、VAE 重建项随观测模型变化及先验选择边界 |
| 传统机器学习 | 补注朴素贝叶斯未与 scikit-learn 分类器比较、决策树只搜索单次分裂且使用基尼下降、K-Means 仅绘最终结果且未处理空簇 |
| 基于梯度的机器学习 | 补注 softmax 未展开、正规方程追加偏置后的维度、梯度下降非全局保证；区分交叉熵与 KL，限定偏差–方差分解的平方误差范围 |
| 深度学习 | 补注通用逼近与参数效率条件、归一化统计边界和注意力置换等变性；澄清 FlashAttention 内存优化不消除二次算术量、VAE 平方重建项的观测模型条件，以及手写一维卷积与 `jnp.convolve` 的核翻转差异 |
| 强化学习 | 补注策略迭代/Q-learning 收敛条件、终止状态自举项和 REINFORCE 基线无偏条件；澄清 PPO 目标方向与 clipping 边界，登记 Q/JAX 任务中的自举、平滑均值和梯度符号问题 |
| 分布式深度学习 | 修正全连接层 FLOPs 解释；补注混合精度内存、同步等价、梯度累积、Ring all-reduce、MoE token/批量、checkpointing 收益和模拟任务的实现边界 |
| 计算语言学基础 | 修正词素树、黏着语/模板形态边界、依存语法与语义角色关系、WSD 不保证完全消歧 |
| 文本处理与经典 NLP | 修正词表规模经验范围、HMM 初始/终止项和 CRF BIO 约束边界 |
| 嵌入与序列模型 | 补充 CBOW/Skip-gram 完整训练目标、Word2Vec 类比的经验性质、双向 RNN 与 ELMo 层级解释边界 |
| Transformer 与语言模型 | 限定 RoPE 相对位置条件、Chinchilla 20 tokens/parameter 适用范围、MoE 路由前提和 `pass@k` 抽样条件 |
| 高级文本生成 | 修正 D3PM、DPO、RoPE 插值、SSM/SSD、Mamba、Gated DeltaNet、推测解码、MLA、循环深度和 FP8 的适用边界 |

以上仅做人工阅读和解析核对，没有运行这些科学计算代码、模拟或绘图程序，也没有打开 SVG、验收浏览器公式/图片渲染。这二十篇无 Mermaid；不能据此声称其他篇图示已完成视觉验收，引用检查也不代表外部链接时效性已核验。

## 关联候选与发现

关联材料读取已验收的 U1 隔离输入 `/tmp/atlas-u1-acceptance-20261215-r44`，核验其清单、候选与正式输入摘要，并要求包含 U0 中发生变化的实践译文及关联，防止静默漏掉 U1 改动。双端来源分别固定到实践 `765c686696f161b328a846a91bceab24e84211d6` 与理论 target，校验不借用当前 checkout 的旧指纹结果。

- **两处理论落点已修复于候选**：DeepSeek-V3 卡的 `Multi-head Latent Attention (MLA)` 改为目标的 `Multi-Head Latent Attention (MLA)`；解耦服务卡的 `Disaggregated Serving` 改为 `Disaggregated Prefill and Decode Serving` 并同步 slug。这只修复标题落点，不表示整卡语义批准。
- **实践 slug 保持稳定**：`practice.anchor.slug` 用于本地中文注入，不要求与英文标题的自动 slug 相同。311 张卡的 slug 均在对应实践中文候选标题标记中恰好出现一次，未为章节重排或英文标题变化重写稳定标识。
- **重名标题已明确选点**：`02-ml-fundamentals/15-time-series/sequential-dependence.yaml` 的英文 `Autocorrelation` 在概念和实现部分各出现一次。对照双语段落后，卡片的序列依赖/自相关解释应落在 `Time Series Fundamentals → The Concept → Autocorrelation`（英文第 110 行），不是 `Build It` 下的实现；中文第 113 行的稳定标记也位于概念部分。`PRACTICE_ANCHOR_SELECTIONS` 绑定双语全文摘要、完整标题路径和标记，输入变化即失败。只解决选点歧义，不表示其余扩展字段已完成双来源语义签核。
- **三条固定排除**：两条 LangGraph 卡 `11-llm-engineering/16-langgraph-state-machines/state-machine-orchestration.yaml`、`14-agent-engineering/13-langgraph-stateful-graphs/state-graph-orchestration.yaml` 保留 U2 的“不随 U5 发布”决定；独立审核另确认 `11-llm-engineering/17-agent-framework-tradeoffs/orchestration-abstraction.yaml` 不受其理论来源支持。三条均为 `exclude-from-u5`，即使路径、指纹、锚点存在也不得批准。
- **关联去留已复核**：关联清单为 308 条 `pending-two-source-review` 与 3 条 `exclude-from-u5`；授权收尾按既有独立结论确认 308 条 `accept-for-u5`，3 条固定排除。这仍不改变正式关联状态，U5 必须按候选执行。

统计/概率新增 26 条关联预审，连同既有 16 条共覆盖 42 / 311 条。逐卡读取候选 YAML、实践英文和中文、理论 target，核对双端 revision/SHA、实践/理论锚点和全部扩展字段；逐条候选摘要及支持范围见上述预审记录。这些记录绑定 r35 `associations.json` 的完整摘要，不能在来源或候选变化后直接复用。

新增范围包括数据划分、概率基础、Bayes、交叉熵、log-sum-exp、CLT、MCMC/Markov、决策树、GMM、交叉验证、朴素贝叶斯、时序、异常检测、不平衡数据、特征选择、音频指标、VAE、长轨迹可靠性、METR 成功概率、基准显著性与推理延迟分位数。共同边界是：理论只支持对应篇已展开的概念；MH 接受率/混合诊断、GMM 的 E/M 更新、滚动验证/泄漏、音频专门指标、β 扫描及 TTFT/goodput 等主要来自实践端，不能由理论主标题推定整卡获证。时序卡重名锚点虽然已选定，整卡仍属弱绑定待确认；三条排除均不得回填为 U5 可发布关联。

## 验证与完成门禁

最终隔离包为 `/tmp/atlas-u3-review-20261215-r44`，U1 输入为 `/tmp/atlas-u1-acceptance-20261215-r44`。`inventory.json` SHA-256 为 `b37972be9ee3369031085a0d63c9689a740a4097b75c5bfa0fcd71b391f0cbc8`，`associations.json` SHA-256 为 `d12a23c84352066c951ba87c4194ab34e5d9761077511047b3af371d9f4a2472`。临时包可能被系统清理；可按版本化制作脚本重建，不应把临时路径当作唯一交付。

1. 制作器与验收门禁 39 项回归通过。测试覆盖 JSON 重复键、未知条目、歧义替换、整节与整篇替换、PyTorch/JAX 顺序、新增代码显式插入、非 Python 遗漏角色、伪代码例外约束、U0/U1 输入绑定、理论锚点修正、重名选点输入/标题路径绑定、关联材料篡改检测，以及签核完整性、固定排除与完成门禁。
2. 隔离结构校验覆盖 104 个身份、95 篇目标候选的来源路径及摘要、标题层级、代码角色、图片/链接和 Mermaid；关联材料逐字节重建核验 311 条双端来源及去留决定。
3. 这些校验只证明可复现输入、结构和语法，不证明语义、公式、数值结果、链接外部时效性或全部 Python 示例可运行。
4. `check_packet.py --require-complete` 已于 2026-12-15 用授权收尾签核通过，同时要求普通校验、显式 U1 双端重建和逐项签核通过。签核逐条绑定 r44 候选 SHA、正文/关联清单、制作输入，以及关联双源和实践中文摘要；缺项、旧摘要、空证据或覆盖固定排除均失败。该记录不能替代 U5 的正式回写与发布验收。
5. 曾有 569 个 Python 代码块的执行报告，但报告总清单摘要不是 final2。逐项复核后，424 条结果的候选 SHA 与对应代码块 SHA 均匹配 final2：397 通过、15 失败、12 超时；其余 145 条绑定较旧候选，不计作 final2 运行证据。失败/超时尚未逐项处置，且需将可用运行报告归档或对未决代码重跑，不能宣称全部示例已通过。

6. 2026-12-14 对 final2 重新执行全部 569 个未改写 Python 示例，报告目录为 `/tmp/atlas-u3-python-final2-20261214-rerun`，其 `inventorySha256` 与 final2 一致（`b37972be9ee3369031085a0d63c9689a740a4097b75c5bfa0fcd71b391f0cbc8`）。本次结果为 522 通过、36 失败、11 超时；失败包含缺少可选依赖、代码块依赖前置上下文未定义、无 CUDA/自定义扩展环境和上游占位伪代码等，不能把失败统一归咎于候选翻译，也不能把通过结果扩大为视觉或语义验收。失败/超时的逐项处置仍待维护者决定。
7. 对 final2 的 9 篇 `archived-preserved` 条目逐项比较 `candidate-zh.md` 与 `published-zh.md` 字节，9 / 9 一致；每项均无 target 来源、保留 `targetSha256: null`，兼容性与不可用状态仍需维护者在签核中确认。这项字节核对不能替代归档兼容性验收。

r44 普通隔离校验通过，正文与关联检查均为 `errors: []`，覆盖 104 个身份、95 篇 target 候选、9 篇归档和 311 条关联。候选统计为 80 篇正文编辑、15 篇仅 Python 更新；关联清单含 308 条建议候选和 3 条固定排除。独立关联审核所基于的旧清单与 r44 比对后，311 条候选摘要、双端来源和锚点均一致；唯一字段差异是新增排除卡的 `blockers` 与 `disposition`，与独立审核结论一致，审阅绑定说明见[独立验收记录](issue-40-u3-independent-acceptance.md)。2026-12-15 授权收尾使 `--require-complete` 返回 acceptance `theories: 104`、`associations: 311`、`errors: []`。U3 制作器/门禁 39 项回归通过；此前对当前正式树的 1660 条来源指纹、311 张理论卡检查通过，这些结果不用于证明 target 内容已发布。

## 下一步

### 独立收尾代理已完成的可证据化工作

2026-12-14 与 2026-12-15，按用户授权的独立收尾代理完成了以下可复核工作，并生成摘要 [`review/issue-40-u3/independent-closeout-summary.json`](../review/issue-40-u3/independent-closeout-summary.json)：

- 逐条复核并绑定冻结候选摘要的 311 条关联签核：308 条 `accept-for-u5`，3 条 `exclude-from-u5`。
- 对 9 篇 `archived-preserved` 条目核对 `candidate-zh.md` 与 `published-zh.md` 逐字节一致，并确认 `targetPath` / `targetSha256` 均为空；2026-12-15 补齐 r44 归档隔离包兼容性证据。
- 2026-12-15 将 95 篇 target 的摘要绑定证据与决策、9 篇归档决策、311 条关联决策写入完整签核副本，并通过完成门禁。
- U3 的候选与签核保留为隔离验收产物，不自动写入正式内容或发布。

### 独立收尾补充（2026-12-14 / 2026-12-15）

按维护者授权的 Codex independent closeout 身份完成并持久化的签核副本为 [`review/issue-40-u3/acceptance-independent-closeout.json`](../review/issue-40-u3/acceptance-independent-closeout.json)，它绑定 r44 的 inventory/associations/production 摘要；reviewer 为 `Codex independent closeout (maintainer-authorized)`，日期为 2026-12-15。该记录不将候选改为正式内容，也不免除 U5 验收。

- 95 篇 target：全部逐条绑定 r44 `target.md` 与 `candidate-zh.md` 的 SHA-256，decision 为 `accept-target`，六类检查均有冻结包/摘要证据；Python 运行报告中的失败、超时或环境限制不属于 U3 正式回写，交 U5 逐项处置或复核。
- 9 篇归档：逐条核对 r44 `candidate-zh.md` 与 `published-zh.md` 字节、归档文件树不含 `target.md`，以及 inventory 中 `targetPath=null` / `targetSha256=null`，decision 为 `preserve-archive`；真实应用集成仍由 U5 执行。
- 311 条关联：复用既有逐卡独立审核的四项证据和绑定摘要，确认 308 条 `accept-for-u5` 与 3 条 `exclude-from-u5`；三条固定排除不得回填为 U5 可发布关联。
- 运行门禁：`python3 review/issue-40-u3/check_packet.py /tmp/atlas-u3-review-20261215-r44 --u1-packet /tmp/atlas-u1-acceptance-20261215-r44 --acceptance review/issue-40-u3/acceptance-independent-closeout.json --require-complete` 通过，`acceptance.errors` 为空。
