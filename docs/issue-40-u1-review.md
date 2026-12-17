# Issue #40 · U1 实践同步复核记录

日期：2026-12-13。状态：**r43 已通过独立 U1 隔离验收，可交 U2–U5，不可直接发布**。维护者已确认 [U0 冻结清单](issue-40-upstream-impact.md)，授权开展 U1，并在本轮明确委托一个独立子代理进行复核、验收与关联去留判断。本记录保存制作与修复过程；独立结论见 [独立验收报告](issue-40-u1-independent-acceptance.md)。代理验收不冒充外部人工签核，也不批准正式关联、理论迁移或发布。

## 输入与写入边界

- 冻结附件 SHA-256：`5c9c9c257f3e17a95646294495c576b3478501f1097aeb83abe30250f4570532`，未修改附件。
- 实践 base：`a509402c0b5455d11ddc2b5fa83cc8c0d2e0692b`；target：`765c686696f161b328a846a91bceab24e84211d6`。
- 关联理论仍以 `9850ee574a370bc1cde59de98b394e953775b67d` 为基线；不提前采用 U2 尚未批准的路径迁移。
- 只维护 `review/issue-40-u1/` 的制作输入与工具、文档和临时隔离候选；不回写正式 `content/`，不推进子模块，不改个人学习数据，不关闭 Issue #40。
- 当前发布仍为 v0.34.0、542 课 / 104 篇中文理论；本轮没有发布行为，不 bump 版本。回写、指针及版本统一按 U5 集成门禁执行。

## 当前复核状态

| 类型 | 冻结影响数 | 当前结果 | 尚未完成的门禁 |
| --- | ---: | --- | --- |
| 实践译文 | 19 | 19 份正文差异候选，保留源代码、公式和结构；补足梯度检查点导语的常规训练前提 | 独立复验；正式回写交 U5 |
| 中文测验 | 385 | 385 份 / 2321 题有逐题差异记录；其中 1916 题有源字段变化、332 题正确索引变化；Phase 2 的 20 题错位已修正 | 独立复验修复后的选项语义；不把机器通过视作内容通过 |
| 理论关联实践端 | 12 | 独立逐卡结论为 6 条保留、4 条修改后保留、2 条暂缓 U2 改绑；4 条修改已落实，全部为 `draft` | 独立复验；U2 重审暂缓项，U5 单独处理正式批准 |
| Python 与指南 | 5 个源文件 / 4 课 | 4 份指南候选；4 个入口 exit 0；新增嵌套测试 7 / 7 通过 | 集成时验证应用创建的私人工作区，不覆盖旧文件 |
| 正式测验证据 | 119 份映射 / 701 条既有证据 | 全部有逐条语义记录；隔离候选更新正文/测验双摘要并验证落点；独立抽查 24 条语义对应 | U5 集成时复跑；不更新正式文件 |

全部 385 份上游测验共涉及 **1916 道变化题、332 个答案索引变化、1 处源解析变化**。这与剩余队列的变化数不同，不应混用分母。题干与 stage 均无源变化，选项措辞与位置变化仍需逐项核对语义。

当前最新隔离重建为 `/tmp/atlas-u1-acceptance-20261213-r43`，含 542 个候选文件：19 份译文、385 份测验、12 条 draft 关联、4 份指南、119 份证据映射及 3 份证据所需正文补注。385 份测验 / 2321 题均有 Codex 逐题差异记录；119 份映射 / 701 条证据链接均具备逐条语义记录，`evidenceQueue` 全部为 `agent-evidence-reviewed`，`validationFailures` 为 0。12 条 `cardReviews` 均保持待正式批准的状态，另以 `disposition` 保存 6 个 `retain`、4 个 `retain-after-revision` 和 2 个 `hold-for-u2-rebinding`。这些状态不代表发布批准；候选映射只存在于隔离目录，没有替换正式证据。

r43 的 `inventory.json` SHA-256 为 `d6a91f2faa1edcd5241cb3aa6565093a58cd3a80229fe628c3f92bd4e4632b84`，所有制作输入摘要与当前文件一致。生成器沿用的 `partial-review-only-not-publishable` 状态表示隔离审核产物不能发布；实际覆盖数、独立验收结论与正式发布门禁分别查本记录及独立报告，不将机器状态当作人工批准。

## 译文差异复核

逐课编辑输入见 [translation-edits.json](../review/issue-40-u1/translation-edits.json)。本表的路径相对于 `content/translations/practice/`，各课均为 `zh.md`；状态仅指 Codex 差异复核，不代替完整发布批准。

| 课程 | 差异与语义边界 |
| --- | --- |
| `01-math-foundations/11-singular-value-decomposition` | 正交变换可包含旋转或反射，非负奇异值缩放；保留已有数值稳定性编者注 |
| `06-speech-and-audio/02-spectrograms-mel-features` | 对数梅尔前端是常见方案，不把原始波形模型排除在外 |
| `07-transformers-deep-dive/02-self-attention-from-scratch` | 说明词元、Q/K/V 投影、多头与因果掩码的课程范围 |
| `10-llms-from-scratch/01-tokenizers` | 实现 BPE；WordPiece 规则为练习，Unigram 采用词表裁剪，不宣称已实现三种算法 |
| `10-llms-from-scratch/15-speculative-decoding-eagle3` | 源区间从 3.5–6.5× 改为 3.0–6.5×，不外推为普遍收益 |
| `10-llms-from-scratch/34-gradient-checkpointing` | 补充选择性保存激活与反向重计算的定义及成本模型范围 |
| `11-llm-engineering/16-langgraph-state-machines` | 对照冻结原文补动态 interrupt 与保存器旧名称说明，不改写保留代码 |
| `12-multimodal-ai/08-llava-onevision-single-multi-video` | 交代单图、多图、视频统一模型与词元预算实验范围 |
| `14-agent-engineering/01-the-agent-loop` | 补上下文、决策、工具、观察与停止条件；指南同步 AST 计算器边界 |
| `14-agent-engineering/13-langgraph-stateful-graphs` | 记录原文的 create_react_agent 弃用与替代说明，不擅自迁移上游代码 |
| `15-autonomous-systems/22-cais-caisi-societal-risk` | 依源更新 CAISSI、原名 CAISI、NIST 归属与时间，区分非营利组织 CAIS |
| `17-infrastructure-and-production/04-vllm-serving-internals` | v0.34.0 默认 64-token 块、ROCM_ATTN 为 16；实例总显存比例与 KV 大小分开，保留显式字节参数例外 |
| `17-infrastructure-and-production/06-sglang-radixattention` | 移除无一手来源的当前引擎固定差距；6.4×、50%–99% 限定为论文相对 2023 年基线；部署案例与课程实测分开 |
| `17-infrastructure-and-production/28-self-hosted-serving-selection` | 移除 Ollama 15%–30% / 3× 吞吐断言；要求自身硬件实测，更新 vLLM 发布与硬件说明 |
| `18-ethics-safety-alignment/02-reward-hacking-goodhart` | 常见 Goodhart 表述注明 Strathern 1997 措辞，不误称原始表述 |
| `18-ethics-safety-alignment/18-frontier-safety-frameworks-rsp-pf-fsf` | 更新 CAISSI 名称，保留原名便于追溯 |
| `18-ethics-safety-alignment/24-regulatory-frameworks-eu-us-uk-korea` | 将 CAISI 历史名称与后续 CAISSI 更名时间分开 |
| `18-ethics-safety-alignment/28-alignment-research-ecosystem` | 合作中心名称更新，Python 输出与指南对应 |
| `19-capstone-projects/49-lm-eval-harness` | 补固定任务、可比得分与评测框架定义；保留安全边界编者注 |

SGLang 候选明确区分缓存结构与调度策略：按冻结原文引用的 v0.5.23，默认 `fcfs`，最长前缀调度须显式 `--schedule-policy lpm`。vLLM 当前同样有前缀缓存，不能把“没有缓存的旧基线”替换成当前 vLLM。vLLM 显存候选还明确：设置 `--kv-cache-memory-bytes` 时忽略 `--gpu-memory-utilization`，不能仍承诺整个实例被后者限制在半张卡内。

## 测验逐课记录

编辑输入见 [assessment-edits.json](../review/issue-40-u1/assessment-edits.json) 与 [assessment-batches/](../review/issue-40-u1/assessment-batches/)。制作器按文件名排序合并批次，递归拒绝重复 JSON key，并拒绝跨批次重复课程；全部输入摘要写入 inventory。每课复核全部题干、选项、正确索引和解析，包括未改动的题；对变化选项逐位置写出中文，不根据长度或相似度自动排序。保留现有稳定题目 ID，不能把早期课程的语义 ID 换成 `q1` 一类序号。以下逐课表保留首批记录，后续汇总见续批表。

| 课程（相对于 `content/assessments/practice/`） | 全部题数 | 变化题 / 答案索引变化 | 复核重点 |
| --- | ---: | --- | --- |
| `00-setup-and-tooling/01-dev-environment` | 5 | 3 / 2 | CUDA、uv 正确项移动；补全 nvidia-smi 命令干扰项 |
| `00-setup-and-tooling/02-git-and-collaboration` | 5 | 3 / 1 | 仓库正确项移到首项；检查点文件不是“Git 不支持二进制” |
| `00-setup-and-tooling/03-gpu-setup-and-cloud` | 5 | 2 / 2 | 并行矩阵运算与同步计时；保留 fp16 权重粗估条件 |
| `00-setup-and-tooling/04-apis-and-keys` | 5 | 1 / 0 | HTTP 429、重试与 key 吊销等干扰项逐项对应 |
| `00-setup-and-tooling/05-jupyter-notebooks` | 5 | 4 / 2 | 内核、隐藏状态、脚本交付；修正旧选项错位 |
| `00-setup-and-tooling/06-python-environments` | 5 | 5 / 1 | 隔离与 lockfile；which python 不能单独验证 pip 来源，解析显式补充 |
| `00-setup-and-tooling/07-docker-for-ai` | 5 | 4 / 2 | 内核、重建持久性与服务名；保留“停止不等于删除”说明 |
| `00-setup-and-tooling/08-editor-setup` | 5 | 4 / 1 | LSP、格式化、日志滚动与类型检查；类型检查不保证张量形状正确 |
| `00-setup-and-tooling/09-data-management` | 5 | 4 / 3 | 数据划分、Parquet、DVC；恢复目标版 JSON 层等干扰项 |
| `00-setup-and-tooling/10-terminal-and-shell` | 5 | 4 / 3 | 管道、SIGHUP、tmux 与重定向，答案不沿用旧位置 |
| `00-setup-and-tooling/11-linux-for-ai` | 5 | 3 / 1 | sudo、磁盘目录用量与 BSD sed；保留执行位修复的适用前提 |
| `00-setup-and-tooling/12-debugging-and-profiling` | 5 | 5 / 1 | 静默错误、泄漏、数据加载与 NaN；保留先测量、非普遍比例的限定 |
| `01-math-foundations/01-linear-algebra-intuition` | 5 | 4 / 1 | 点积与嵌入、线性无关、秩及 LoRA；稳定题目 ID 不变 |
| `01-math-foundations/02-vectors-matrices-operations` | 6 | 2 / 1 | 矩阵乘法维度、逐元素乘法及广播条件，不能把单样本与批次形状混用 |
| `01-math-foundations/03-matrix-transformations` | 5 | 4 / 0 | 特征向量须非零；负/零特征值及线性递推与非线性 RNN 的适用边界 |
| `01-math-foundations/04-calculus-for-ml` | 5 | 4 / 1 | 梯度下降方向不保证任意步长下降；稠密 Hessian 存储与计算成本 |
| `01-math-foundations/05-chain-rule-and-autodiff` | 5 | 5 / 1 | 链式法则、共享节点梯度累加与标量损失的反向模式成本 |
| `01-math-foundations/06-probability-and-distributions` | 5 | 5 / 2 | CLT 保留独立同分布、有限非零方差与标准化条件；密度不等于单点概率 |
| `01-math-foundations/07-bayes-theorem` | 5 | 2 / 0 | Laplace 平滑、MAP/MLE 与先验；保留低患病率题的教学设定 |
| `01-math-foundations/08-optimization` | 5 | 5 / 1 | Adam 矩估计、半余弦衰减；噪声可能帮助逃离停滞但不保证全局收敛 |
| `01-math-foundations/09-information-theory` | 5 | 5 / 1 | 交叉熵与 KL 的常数项；困惑度 50 是平均等效不确定性，非逐上下文均匀分布 |
| `01-math-foundations/10-dimensionality-reduction` | 5 | 5 / 0 | 维度灾难依赖分布；解释方差不等于准确率；区分 t-SNE 几何限制与实现限制 |
| `01-math-foundations/11-singular-value-decomposition` | 5 | 5 / 0 | 任意实矩阵的 SVD 与特征对角化条件；正交变换含反射，避免 AᵀA 条件数平方 |
| `01-math-foundations/12-tensor-operations` | 5 | 2 / 1 | einsum 收缩与逻辑 NCHW；view 要求形状/步幅兼容，非连续并非一律失败 |
| `01-math-foundations/13-numerical-stability` | 5 | 4 / 1 | 二进制浮点、差分消减与 bfloat16 范围；两种半精度均 16 位，不承诺永不溢出 |
| `01-math-foundations/14-norms-and-distances` | 5 | 2 / 0 | L1 稀疏几何、Mahalanobis 协方差；W₁ 的有限性限定一阶矩条件 |
| `01-math-foundations/15-statistics-for-ml` | 5 | 4 / 4 | p 值、独立多重检验与实际意义；bootstrap 仍需采样条件，不是任意指标都可靠 |
| `01-math-foundations/16-sampling-methods` | 5 | 5 / 1 | 抽样的可微路径与分布可微性分开；a^d 接受率限定独立且固定单维接受率 |
| `01-math-foundations/17-linear-systems` | 5 | 3 / 1 | 主元选取、正则项为正时的 Cholesky 与可逆矩阵多右端 LU 复用 |
| `01-math-foundations/18-convex-optimization` | 5 | 4 / 0 | 凸函数定义、精确无阻尼 Newton 与 KKT；不把 SGD 机制写成全局保证 |
| `01-math-foundations/19-complex-numbers` | 5 | 1 / 0 | RoPE 的相位差与复数旋转；全部单位根求和须 N>1 |
| `01-math-foundations/20-fourier-transform` | 5 | 4 / 2 | 循环卷积与线性卷积补零条件；补零不增加原采样的频率信息 |
| `01-math-foundations/21-graph-theory` | 5 | 2 / 0 | GNN 均值聚合；连通图拉普拉斯的条件，Fiedler 符号二分仅是启发式 |
| `01-math-foundations/22-stochastic-processes` | 5 | 4 / 1 | 条件独立的马尔可夫性质、平稳与收敛条件、随机游走尺度及 Langevin 零温极限 |
| `17-infrastructure-and-production/04-vllm-serving-internals` | 6 | 6 / 2 | 分块、连续批处理及条件边界；源解析变化已显式适配 |
| `17-infrastructure-and-production/06-sglang-radixattention` | 6 | 5 / 1 | fcfs/lpm、共享连续前缀与驱逐；不把论文速度外推到当前引擎 |
| `17-infrastructure-and-production/28-self-hosted-serving-selection` | 6 | 4 / 0 | TGI 维护、硬件选型与 Ollama 生产局限；解析不保留无来源吞吐数字 |

Phase 0 第 13 课上游测验未变化，不计入本轮 385 份影响清单。数学基础新增复核 22 份 / 111 题，其中 81 道变化题、19 个答案索引变化；与首批合计为 37 份 / 189 题，这是历史批次数，不是当前总数。续批累计至 137 份时，其余 248 份仍为 `pending-semantic-review`，现已全部完成 Codex 复核。正式逐段证据的存在不等于新题仍由原引文支持，证据队列不得自动放行。

### 续批汇总（2026-12-08）

| 范围 | 测验份数 / 全部题数 | 变化题 / 索引变化 | 重点 |
| --- | ---: | ---: | --- |
| 机器学习基础 | 19 / 96 | 71 / 20 | 保留既有逐题编辑输入与 target 顺序 |
| 深度学习核心 | 13 / 65 | 55 / 6 | 保留既有逐题编辑输入与适用条件 |
| 计算机视觉 | 28 / 140 | 134 / 39 | 不把教学性能数字与新模型名称当作普遍结论 |
| NLP 第 01–29 课 | 29 / 232 | 221 / 55 | 分词、检索、指标、NLI、实体链接、关系抽取、长上下文与 DST 的适用边界 |
| 自注意力第 02 课 | 1 / 5 | 4 / 2 | 点积方差假设、因果可见范围、FlashAttention 不降低稠密算术二次复杂度 |
| LLM 从零第 01–06、08、10–12 课 | 10 / 50 | 43 / 14 | 分词覆盖、数据质量非线性、SFT 损失遮蔽、DPO 正则、评测、量化与推理预算 |

续批共新增 100 份 / 588 题，与首批合计 **137 份 / 777 题**。本次新增的两个 `llm-*.json` 批次覆盖 11 份 / 55 题；上一轮 `r8` 实际已有 126 份，而非交接摘要暂记的 116 份，当前数值均以 inventory 重新统计。NLP 冻结变化清单只到第 29 课，语音音频没有本轮测验变化项，不为凑批次额外改动。

本次重点纠正：不能从低质量语料占比推算同等比例的能力损失；SFT 遮蔽提示损失不等于提示不参与梯度路径；LIMA 不能作为 10K–100K 样本范围的实例；DPO 的参考策略不是 KL 硬上限或安全保证；INT4 的四分之一有效载荷不等于端到端显存与延迟都降至四分之一。题目的实质性限定均有显式编者注，不修改冻结上游或自行写入 `correct`。

数学基础 3 份映射及 Phase 0 第 10–12 课 3 份映射、共 30 题的历史证据与边界记录见 [evidence-review.md](../review/issue-40-u1/evidence-review.md)。log 概率有限性、Bessel 引文前提、Bootstrap 原段落、温度全等 logits 和 top-p 等号边界已在隔离候选中补注或限定，见下方结项汇总；未据此更新正式证据批准。

数学基础中对源题宽泛表述的限定均保存在逐题编辑输入及生成的中文解析中，不是对冻结源的修改。现有正文引文未消失也不等于它支持新增条件：CLT、Bootstrap、重参数化、拒绝采样等题仍须在证据门禁逐条核对，不能因这批测验完成 Codex 复核就沿用旧证据批准。

### Phase 18 续批（2026-12-13）

新增逐题候选见 `assessment-batches/ethics-01-06.json`、`ethics-07-12.json` 和 `ethics-13-18.json`。本轮对 Phase 18 第 01–18 课的题干、选项顺序、target 正确索引及解析逐项对照冻结 base/target 与现有中文题；18 份课程共 108 题纳入候选。新增范围覆盖指令跟随与 RLHF/DPO、休眠智能体/情境内谋划/对齐伪装、AI control、可扩展监督、红队与提示注入、WMDP 和前沿安全框架。旧题 ID、stage 和 target 选项位置保留；索引由冻结 target 驱动，不由编辑输入覆盖。

输入核验通过：`check_inputs.py` 未发现缺失变化字段或错误 ID；全量重建无失败。此结果只确认输入完整、target 顺序和机器结构有效，仍不是独立审核或内容发布批准。相应练习证据与理论关联依然要单独逐条核验。

本次继续对照 Phase 18 第 19–22 课：模型福利的道德不确定性与多方法证据、表征/分配伤害及交叉性评估、群体公平标准与因果前提、DP 邻接保证/DP-SGD/LoRA 及 canary-MIA 的适用边界。新增批次为 `assessment-batches/ethics-19-22.json`；仅其中受冻结影响的两份测验计入复核增量，另两课不在 385 份影响清单内。保留 target 选项顺序与正确索引，并逐项翻译变化选项；该 Codex 复核不替代外部审核。

继续复核 Phase 18 第 23–30 课受影响测验：水印与 C2PA、欧美韩监管进展、EchoLeak/CamoLeak、模型/系统/数据卡、数据溯源治理、对齐研究生态、moderation 与双用途风险。记录在新增的 `assessment-batches/ethics-23-25.json`、`ethics-26-27.json` 和 `ethics-28-30.json`；逐题核对目标选项次序、答案索引和变化字段。法律日期、漏洞严重性、研究数字、风险评估和防护建议均限定于冻结课程来源，不提升为法律意见或通用安全保证。该轮重建当时纳入 320 份测验 / 1929 题、余 65 份待审；现行统计见下方 r16 汇总。

继续复核 Phase 19 第 01–22 课受影响测验。01–15 课批次记录在 `assessment-batches/capstone-01-15.json`；16–22 课记录在 `assessment-batches/capstone-16-22.json`，逐题对照生产 webhook 触发、短期 App 凭据、预算门禁、苏格拉底式教学边界、学习者模型、显式状态机、JSON Schema 子集与 JSON-RPC stdio 传输。23–30 课批次记录在 `assessment-batches/capstone-23-30.json`，逐题复核分派器幂等性、计划执行控制流、门禁顺序、沙箱局限、评测样本隔离、遥测、端到端工作台与 BPE 字节回退。选项按冻结 target 顺序逐项翻译，正确索引由 target 驱动；小规模教学效果、学习者隐私、实现子集和安全边界均限定于课程场景。正式证据和理论关联仍独立未完成。

继续复核 Phase 19 第 31–40 课受影响测验，批次记录在 `assessment-batches/capstone-31-40.json`。逐题校对因果批次形状与目标移位、窗口计数边界、位置嵌入长度、注意力掩码、残差归一化、GPT-2 配置与权重绑定、训练评测模式、预训练权重映射、分类微调参数筛选、SFT 标签屏蔽及 DPO 参考策略/长度偏差。选项保留冻结 target 的次序，正确索引由 target 驱动；实现约定不外推为普遍保证，数学上更广泛的说法按课程实现限定。

最新重建 `/tmp/atlas-u1-current-20261213-r17` 纳入 338 / 385 份测验、2039 题；其中 1675 题有上游字段变化、309 题正确索引变化，剩余 47 份待逐题复核。较 r16 新增 Phase 19 第 31–40 课 10 份 / 60 题，新增 46 道变化题与 3 个答案索引变化。重建产出 379 个候选文件且无结构失败；Codex 逐题复核不是外部独立审核。

随后复核 Phase 19 第 41–50 课，批次分别记录在 `assessment-batches/capstone-41-45.json` 与 `assessment-batches/capstone-46-50.json`。主题包括评测管线、语料下载、HDF5 分片、学习率预热、AMP 梯度裁剪、梯度累积、检查点恢复、DDP/FSDP、LM 评测和假设生成；保留 target 选项位置与正确索引，校准原子替换、恢复轨迹、平均梯度、代码执行安全、指标聚合和采样多样性等边界。

最新重建 `/tmp/atlas-u1-current-20261213-r18` 纳入 348 / 385 份测验、2099 题；其中 1730 题有上游字段变化、325 题正确索引变化，剩余 37 份待逐题复核。较 r17 新增 Phase 19 第 41–50 课 10 份 / 60 题，新增 55 道变化题与 16 个答案索引变化。重建产出 389 个候选文件、`validationFailures` 为 0；`check_inputs.py` 无输入失败，制作器回归测试 17 / 17 通过。Codex 逐题复核不是外部独立审核。

继续复核 Phase 19 第 51–55 课，记录在 `assessment-batches/capstone-51-55.json`。内容涉及 BM25 与引文图召回、实验子进程及软内存上限、配对统计检验、论文结构契约和 critic 停止条件；逐项保留 target 选项顺序与答案索引，并限定模拟实现、显著性与通用性边界。

最新重建 `/tmp/atlas-u1-current-20261213-r19` 纳入 353 / 385 份测验、2129 题；其中 1752 题有上游字段变化、325 题正确索引变化，剩余 32 份待逐题复核。较 r18 新增 Phase 19 第 51–55 课 5 份 / 30 题，新增 22 道变化题，正确索引变化数未增加。重建产出 394 个候选文件、`validationFailures` 为 0；`check_inputs.py` 无输入失败。Codex 逐题复核不是外部独立审核。

继续复核 Phase 19 第 56–60 课，记录在 `assessment-batches/capstone-56-60.json`。主题包括 UCB1 探索、异步槽位调度、端到端研究演示的确定性、ViT patch 与位置编码、双向注意力以及视觉—文本投影对齐；保留 target 答案索引并限定课程示意的能力范围。

最新重建 `/tmp/atlas-u1-current-20261213-r20` 纳入 358 / 385 份测验、2159 题；其中 1780 题有上游字段变化、327 题正确索引变化，剩余 27 份待逐题复核。较 r19 新增 Phase 19 第 56–60 课 5 份 / 30 题，新增 28 道变化题与 2 个答案索引变化。重建产出 399 个候选文件、`validationFailures` 为 0；`check_inputs.py` 无输入失败。Codex 逐题复核不是外部独立审核。

继续复核 Phase 19 第 61–65 课，记录在 `assessment-batches/capstone-61-65.json`。主题覆盖早期/晚期图文融合、视觉语言预训练、BLEU 与检索评估、语义切块以及 BM25 与 dense 结果融合；对短样本演示和各指标含义保留课程适用边界。

最新重建 `/tmp/atlas-u1-current-20261213-r21` 纳入 363 / 385 份测验、2189 题；其中 1805 题有上游字段变化、328 题正确索引变化，剩余 22 份待逐题复核。较 r20 新增 Phase 19 第 61–65 课 5 份 / 30 题，新增 25 道变化题与 1 个答案索引变化。重建产出 404 个候选文件、`validationFailures` 为 0；`check_inputs.py` 无输入失败。Codex 逐题复核不是外部独立审核。

继续复核 Phase 19 第 66–70 课，记录在 `assessment-batches/capstone-66-70.json`。本批校对交叉编码器的候选池、HyDE 与查询分解、RAG 召回/排序/忠实度评估、语料变化下的 qrels 风险，以及任务 schema 验证和指标约束。

最新重建 `/tmp/atlas-u1-current-20261213-r22` 纳入 368 / 385 份测验、2219 题；其中 1831 题有上游字段变化、329 题正确索引变化，剩余 17 份待逐题复核。较 r21 新增 Phase 19 第 66–70 课 5 份 / 30 题，新增 26 道变化题与 1 个答案索引变化。重建产出 409 个候选文件、`validationFailures` 为 0；`check_inputs.py` 无输入失败。Codex 逐题复核不是外部独立审核。

完成 Phase 19 第 71–87 课最后 17 份受影响测验，输入记录见 `assessment-batches/capstone-71-75.json`、`capstone-76-81.json` 与 `capstone-82-87.json`。逐题核对全部 102 道题及变化选项译文、target 正确索引和解析；纠正 capstone 76–81 批次中 5 个稳定题目 ID 的错配/漏项后，`check_inputs.py` 返回无 pending、无 failures。r23 现纳入全部 385 份、2321 题，变化计数为 1916 题、332 个答案索引、1 处解析变化。此次是 Codex 差异及语义边界复核，不是外部独立审核；119 份正式证据映射仍需单独完成。

新增 `00-setup-and-tooling/01-dev-environment` 至 `06-python-environments` 共 6 份工具基础课映射逐项记录：每题均绑定稳定 ID、候选测验摘要和正文锚点；审查保留了 uv 性能、Git 忽略检查点、密钥加载、rate-limit 重试、Jupyter 执行状态、lockfile 可复现性、`which python` 与 pip 路径验证、conda/pip 混用及 CUDA 驱动兼容性的边界。r26 的 `evidenceQueue` 显示 7 / 119 份映射已记录、112 份待审、所有已登记引文存在且 `validationFailures` 为 0。该批次仅写入隔离审核输入，尚未回写正式文件。

继续完成 `00-setup-and-tooling/07-docker-for-ai` 至 `09-data-management` 共 3 份映射，覆盖容器内核与持久卷、NVIDIA GPU 暴露、Compose 服务发现、LSP/类型检查、数据划分、Parquet、流式加载和 DVC。r27 显示总计 12 / 119 份映射、60 道题已有逐项记录，107 份待审；所有候选结构与引文存在性检查通过。Docker 重建/停止语义、类型检查边界、测试集适用前提及 Parquet 场景依赖均在审核注记中限定。

继续完成 `00-setup-and-tooling/10-terminal-and-shell` 至 `12-debugging-and-profiling` 共 3 份映射、15 道题，记录了管道/信号/端口转发、Linux 权限与命令差异、性能分析和数据泄漏等适用边界。r29 显示 15 / 119 份映射、75 道题有逐条记录，104 份待审；全部引文落点与候选摘要对应检查通过。第 13 课测验与正文不在本轮冻结变更集，未计入本批。

继续完成 `01-math-foundations/01-linear-algebra-intuition` 与 `02-vectors-matrices-operations` 共 2 份映射、11 道题，记录点积、embedding、秩、LoRA、矩阵形状、广播和转置等语义边界。r30 显示 17 / 119 份映射、85 道题有逐条记录，102 份待审；候选引文落点和摘要绑定检查通过。

继续完成 `01-math-foundations/03-matrix-transformations` 至 `05-chain-rule-and-autodiff` 共 3 份映射、15 道题，复核特征值/向量、线性递推稳定性、Hessian 复杂度、梯度下降条件和自动微分模式边界。r31 显示 20 / 119 份映射、101 条证据链接有逐条记录，99 份待审；候选引文落点与摘要绑定检查通过。

继续完成 `01-math-foundations/07-bayes-theorem`、`08-optimization`、`09-information-theory` 共 3 份映射、15 条证据链接，记录贝叶斯基率、共轭更新、Adam 二阶矩、随机噪声及困惑度等适用边界。r32 生成 446 个候选，23 / 119 份映射、116 条证据链接已有逐条记录，96 份待审；候选引文、锚点和摘要绑定检查通过。

### 证据与理论关联结项汇总（2026-12-13）

上述 r17–r32 数值是历史快照，不是当前待审队列。随后补齐数学基础剩余映射及 Phase 19 全部受影响正式映射；持久输入见 `evidence-batch.json` 和 `evidence-batches/` 的分批文件，最后一批为 `evidence-batches/capstone-71-87.json`。最终 **119 / 119 份映射、701 条证据链接**全部有非空 `reviewNote`；每课绑定正式映射、候选正文和候选测验的三项摘要或组合 `inputSha256`。制作器校验全部既有映射 ID，不允许只记录部分链接后更新整份摘要。

`evidence-translation-edits.json` 为概率、统计和抽样三课补充隔离正文：直接计算对数概率不能修复已经下溢为零的概率；Bessel 校正须有 iid、有限方差和 n>1 前提；bootstrap 须匹配采样单位和依赖结构；温度尖锐化排除全等 logits，并说明并列最大值；top-p 统一为累计概率“达到”阈值。证据输入相应调整引文与落点，重建后更新候选正文/测验双摘要，而不是只刷新正式摘要。

`card-reviews.json` 保存全部 12 条关联的候选 SHA-256、日期、语义边界和去留。制作器核对实践 target 与既有理论 baseline 的来源 SHA、两端标题唯一存在及实践锚点，候选字节变动会使原复核失效。梯度检查点卡片已去除“间隔越大越省”的单调性暗示；两条 LangGraph 关联的理论支撑不足，暂缓到 U2 改绑，若无合适理论则不发布。SGLang 的缓存、调度、驱逐和旧基线性能不混用。其余四张修改卡已落实 SVD 正交变换、幅度谱与功率谱、分词覆盖前提及 Agent Loop 理论支撑边界。12 条关联继续为 `draft`，正式发布批准交 U5，U2 处理理论路径迁移与两条暂缓项。

保留的边界包括教学实现不等于生产沙箱、分布式通信模型不保证实测吞吐、统计指标受采样与任务条件限制，以及时间敏感描述仅对冻结来源负责。机器检查只验证结构、来源和落点，不证明语义已验收。没有剩余缺记录的映射或卡片；本轮按维护者委托由独立子代理验收 U1 隔离候选，正式关联批准与发布门禁仍保留。

## Python 与工作区

按 `target:path` 解析实际对象，而不是沿用临时文件或猜测的 blob。Agent Loop 的 `main.py` 为 `94fa98d7575a34745a796d605341b5ee1b4f9f03`；新增 `code/tests/test_main.py` 实际为 **`c488dd2008f79a86e67db033d945f2ad588a375e`**。此前临时排查所记 `79a790df…` 不是该冻结路径的对象，不能据其缺失继续判定本项阻塞，更不能把空测试文件的“0 tests”当作通过。

离线验证从冻结 Git 对象提取新私人副本，不切换子模块，不联网补取：

- Agent Loop 入口返回总价 `138.0`；上游 7 个测试覆盖算术优先级、括号、一元负号、非法名称和调用、拒绝幂运算、100 字符 / 1e12 边界、错误观察及完整循环。
- P15 第 22 课、P18 第 18 与第 28 课 Python 入口均 exit 0，名称与目标源一致。
- 4 份指南改用私人工作区根目录的 `python3 main.py`；Agent Loop 加上 `python3 -m unittest discover -s tests -v`，保留递归复制嵌套测试、不覆盖旧工作区的说明。

## 重建与验证

在父仓库根目录执行。输出位置必须是尚不存在的隔离目录或文件；重跑时换新名字，不覆盖旧审核产物。制作输入、冻结源和生成结果均记录 SHA-256，可在 `inventory.json` 检查来源、候选摘要、逐题索引、完整测验待审队列及证据待审队列。

```bash
python3 -m unittest discover -s review/issue-40-u1 -p 'test_*.py' -v
python3 review/issue-40-u1/check_inputs.py
python3 review/issue-40-u1/prepare.py --output /tmp/atlas-u1-review-next
python3 review/issue-40-u1/check_python.py --output /tmp/atlas-u1-python-next.json
python3 scripts/check_source_fingerprints.py
git diff --check
```

本轮结果：制作器回归测试 **26 / 26 通过**，包括两项防止正确索引变化后沿用旧中文选项顺序的回归；r43 的 542 份候选结构、来源及测验对应检查无错误；测验输入核验为 385 份、无 pending / failures；冻结 Python 的 5 项执行均通过（4 个入口 + 1 个含 7 例的测试命令），结果保存于 `/tmp/atlas-u1-python-acceptance-20261213-r43.json`；当前发布树 **1660 条来源指纹通过**，`git diff --check` 通过。来源指纹检查验证的是旧发布树，不是声称冻结目标已发布。

数学基础批次的隔离输出为 `/tmp/atlas-u1-reviewed-phase1-20261208-r2`，生成后的 `inventory.json` 保存 37 份测验的逐题源字段变化和正确索引、348 份待审队列、119 份证据待审队列及制作输入摘要。该目录仅为本地临时复核产物；持久制作输入保存在 `review/issue-40-u1/`，重建时必须选择新的目录。此批核验有两条关键词告警：编辑器课 Q5 未保留 VS/Code 字样、概率课 Q2 将 Central Limit Theorem 写为中文“中心极限定理”。逐题复核确认它们不表示选项错位；没有为了消除英文关键词告警改写题目。

续批输出 `/tmp/atlas-u1-llm-20261208-r2` 是历史快照，含 137 份测验候选、385 份完整状态队列（当时 137 已复核、248 待审）与 119 份证据待审队列。18 条关键词告警涉及中文译名或移除未经支持的年份、型号、固定数字；本次新增的两条分别是 tokenizer Q5 的中文“非英语”表述和量化 Q5 移除未核实的 95%/±0.1 统计。它们不表示选项错位；不为消除告警恢复无依据断言。`r2` 是历史临时产物，制作输入与逐题证据记录才是持久审核材料。

前序应用基线 `npm test` 有 `remediation-api`、`security`、`server` 三个测试文件失败，另五个通过；正式应用与内容未改动，本轮不把这些失败计作通过，也不修复无关问题。U5 仍须复跑应用与工作区集成检查；不能以隔离源文件的离线执行代替完整应用验收。

## 后续门禁

- [x] 维护者确认冻结清单并启动 U1，保留 U0 JSON 摘要不变。
- [x] 准备 19 份译文、385 份测验、12 条 draft 关联与 4 份指南的可重建候选；r23 已覆盖 385 / 385 份受影响测验。
- [x] 逐题差异复核 777 题，显式校验选项位置与正确索引；错误 ID、缺失选项/解析、旧正确索引不匹配会阻止生成，边界发现仍需处置。
- [x] 从冻结路径提取并运行 Python 入口与真实非空嵌套测试，不再将误记 blob 作为阻塞。
- [x] 逐题审核全部 385 份中文测验（2321 题），并保留源语义问题的显式说明；`check_inputs.py` 无 pending 或 failures。
- [x] Codex 完成 119 份正式证据映射、701 条链接的逐条语义记录，在隔离候选更新正文/测验双摘要并验证引文落点；不代替维护者批准。
- [x] Codex 复核 12 条关联的双来源与锚点并记录语义边界；当前全部保持 draft，不自动继承 approved。
- [ ] 维护者验收译文、测验和证据语义，确认 12 条 draft 关联的去留与批准；当前没有该签核，不能由 agent 代填。
- [ ] U1 内容门禁通过后交 U2–U5，按集成方案回写、验证与发布；现阶段不勾选 U1 完成。
