# Issue #40 · U4 新增理论评估与中文批次

完成日期：2026-12-15。**U4 的 44 篇逐篇评估和中文发布批次决策已完成。** 本记录只确定目标身份、学习价值、翻译工作量和发布顺序；没有新增中文译文、批准实践理论关联、推进 submodule 或发布版本。当前正式发布仍为 v0.34.0，既有 104 篇中文理论不变。

## 冻结输入与判定口径

- 理论 base：`9850ee574a370bc1cde59de98b394e953775b67d`；target：`106eb29316ccc119d56becef3eba1d23dd107cae`。
- 范围取自 `apps/local-learning/src/theory-structure.ts` 的 `theoryIdentities`：严格筛选 `basePath === null`，恰好 44 个 target。沿用 U2 的稳定 ID、target 路径和预留 `translationPath`，不重新按标题匹配身份。
- 44 篇均已读取目标标题和完整小节结构，并核对冻结 Git 对象的 SHA-256；金融、分子/BioAI、量子和神经形态计算与旧概览的关系另对照 base 正文。它们都不是可继承旧正文审核状态的 target，但“无一对一映射”也不等于 44 个毫无关联的新主题。
- 独立价值按能否形成自己的学习目标、方法体系和边界判断；实践价值按现有课程中的潜在辅助作用判断。表中的课程关联均为**候选阅读方向**，不是正式理论卡批准，也不自动纳入 U5 集成范围。
- 工作量等级只用于排序：中高约 4.2k–5.2k 词或结构较简单；高包含较长正文、多组公式/专门术语或高密度概念；很高用于三篇 CUDA 教程。英文词数 `Σ words` 仅作规模比较，不是逐字翻译配额或工期承诺。

机器可读逐项结果见 [`review/issue-40-u4/assessment.json`](../review/issue-40-u4/assessment.json)，制作及冻结身份/摘要校验入口为 [`review/issue-40-u4/assess.py`](../review/issue-40-u4/assess.py)。

## 批次决策

44 篇全部纳入后续中文制作计划，分七组常规理论批次和一组 CUDA 教程，共 9 个可独立发布的制作单元（N4 的金融与分子设计分别交付）。N 编号只表示本计划的顺序，不是已分配的 SemVer；U5 可先集成既有 95 篇候选，不等待这些新增译文。

| 顺序 | 范围 | 规模 / 工作量 | 发布决策与依据 |
| --- | --- | --- | --- |
| N1 | 09 信号处理 01–05 | 5 篇，25,471 词；中高 3、高 2 | 首批。直接补强现有 Fourier、音频、卷积与滤波基础；五篇按采样 → LTI → Fourier → 时频 → 滤波顺序发布。 |
| N2 | 11 认知科学 01–05 | 5 篇，27,788 词；中高 2、高 3 | 第二优先。独立理论价值明确，并与注意、记忆、推理和 RL 有广泛学习连接；不把认知类比写成算法等价。 |
| N3 | 12 NeuroAI 01–05 | 5 篇，27,976 词；中高 1、高 4 | 与 N1/N2 相邻发布，保留既有 BCI 为独立身份。神经数据、脑区类比和生物可行学习需明确证据边界。 |
| N4a | 22 金融 01–05 | 5 篇，26,173 词；中高 1、高 4 | 领域扩展第一批。旧金融清单已实质展开为五个主题，全部保留；现有实践缺少交易/金融数据实作，因此不挤占基础批次。 |
| N4b | 23 分子设计 01–05 | 5 篇，27,278 词；中高 1、高 4 | 与 N4a 同优先级、分别发布。覆盖旧药物发现拆分并新增 3D 等变深度，不把生成有效性写成药效或可合成性保证。 |
| N5 | 24 BioAI 01–06 | 6 篇，32,359 词；中高 1、高 5 | 紧随领域基础扩展。完整覆盖基因组、结构、蛋白设计、单细胞、临床和生理信号；旧医疗空源不能减少本篇审核。 |
| N6 | 25 量子机器学习 01–05 | 5 篇，25,394 词；中高 2、高 3 | 前沿专题第一批。先补线性代数到量子电路的基础，再评估变分训练、核与量子优势；没有对应实践工作区。 |
| N7 | 26 神经形态计算 01–05 | 5 篇，26,298 词；中高 2、高 3 | 前沿专题第二批。与 N3 可交叉阅读，但 SNN 动力学/训练及芯片/传感器仍是独立学习目标；不暗示传统 NPU 已被替代。 |
| H | 19 CUDA 教程 05–07 | 3 篇，26,237 词；很高 3 | 单独排期、逐篇交付。三篇共 5,653 行、19 个 `.cu` 链接及大量 CUDA C++/Rust 示例，不能按普通笔记与 N1–N7 合并验收；保持 Python-first 实践主线，不把这些语言加入必修工作区。 |

旧 `19/01 AI for finance` 是八行主题清单，五篇 target 分别展开其范围；旧 `19/02 protein design` 虽标题为蛋白设计，正文实际横跨蛋白、药物、基因组、单细胞和临床；旧 `19/03 drug discovery` 与 `19/05 healthcare` 是空源。旧 `20/01`、`20/02` 也只有主题清单。因此本计划保留 44 个 target 身份，不选择新笔记承接旧 ID，也不以“内容已有概述”为由删篇。CUDA 的三篇源文不是 Python 代码块统计可以覆盖的普通 Markdown：制作时须保留 fenced tab 中的 C++/Rust、19 个教程（编号缺 18）及 companion `.cu` 文件链接，并单独确定可执行的验证环境。

## 44 篇逐项评估

缩写说明：`P01-20` 表示实践 Phase 01 第 20 课；未列出正式关联。所有目标路径均相对于理论仓库 target；ID 和译文路径均去掉 `theory/` 前缀，完整值见 JSON。来源 SHA-256 为冻结 target 文件的完整摘要，后续制作必须重新核对，不可只沿用表格。

| # | target / 稳定 ID / 源 SHA-256 | 旧主题关系与独立学习价值 | 实践学习价值（非关联批准） | 工作量 / 批次 |
| ---: | --- | --- | --- | --- |
| 1 | `09/01` 信号、采样与量化<br>`chapter-09-signal-processing/01-signals-sampling-and-quantisation`<br>`c2e64cbd3b1388a0fa28ed4b4064c0bdccc8b2543610c15917bd4f2e59e09f14` | 扩展旧音频 DSP 的采样与量化，不替代旧条目。独立学习信号表示、能量、Nyquist 与量化噪声。 | 辅助 P01-20 Fourier、P06-01 音频、P17-09 量化；区分信号量化与模型权重量化。 | 中高 / N1 |
| 2 | `09/02` 线性系统与卷积<br>`chapter-09-signal-processing/02-linear-systems-and-convolution`<br>`c0d8cd09d8ff742c07909aed1ea52d2fcc52d4f7b0b09a4023ab7cc63e6d6978` | 承接旧 DSP 卷积/滤波，新增完整 LTI、稳定性与相关分析；独立学习冲激响应、相关和匹配滤波。 | 辅助 P04-02 卷积、P06-11 实时音频、P02-15 时序自相关；不支持 CNN 全部架构。 | 中高 / N1 |
| 3 | `09/03` Fourier 分析与谱估计<br>`chapter-09-signal-processing/03-fourier-analysis-and-spectral-estimation`<br>`1be1faaa57b27c558414e43b77ec3c0a8d2b43923e145e020a846b41136c80a7` | 扩展旧 DFT/FFT 与加窗，新增谱估计主线；独立学习特征函数、FFT、泄漏和 Welch。 | 辅助 P01-20 Fourier、P06-01/02 音频与谱图；Welch 实作仍需实践端证据。 | 中高 / N1 |
| 4 | `09/04` 时频分析与小波<br>`chapter-09-signal-processing/04-time-frequency-analysis-and-wavelets`<br>`498c476bbdeab406879817787e8b3659aace6efc7f09fab6fc01d4fe9501c164` | 扩展旧 STFT 和不确定性，新增 CWT/DWT 与 Hilbert；独立学习时频分辨率、解析信号与包络相位。 | 辅助 P06-02 谱图、P06-11 实时音频和视频时序表示；小波不等于 Transformer 时序建模。 | 高 / N1 |
| 5 | `09/05` 数字滤波与自适应信号处理<br>`chapter-09-signal-processing/05-digital-filtering-and-adaptive-signal-processing`<br>`92c9f947cba9421f3ac2bbb2a2b476175ea9d903d54f6ddbc66cdb518faeaa96` | 扩展旧 FIR/IIR 与 z 变换，新增 Wiener/LMS 和状态空间桥梁；独立学习滤波、稳定性与自适应消噪。 | 辅助 P06-11、P02-15 和后续生物传感阅读；状态空间应用限于正文范围。 | 高 / N1 |
| 6 | `11/01` 认知科学基础<br>`chapter-11-cognitive-science/01-foundations-of-cognition`<br>`59077ec1c3df62a3f07d96d48e49f65394ce494613e306a3806be0cd49147fa0` | 无一对一前身；新增 Marr 层次、研究范式、心理物理、SDT 和资源理性，构成独立基础课。 | 辅助 P18-21 公平性和 P11-10 评估中的阈值/误差讨论；SDT 不替代校准或伦理审查。 | 中高 / N2 |
| 7 | `11/02` 知觉与注意<br>`chapter-11-cognitive-science/02-perception-and-attention`<br>`697868e80469f8aaae7e444fee375150e65ecdbcc3056af6b0c9c0c8b01af0c8` | 无一对一前身；独立学习逆问题、Bayes 知觉、绑定、选择性注意与注意失败。 | 辅助 P07-02、P12-02 和 P04 视觉课的跨域比较；认知注意不等同于自注意力。 | 中高 / N2 |
| 8 | `11/03` 记忆与学习<br>`chapter-11-cognitive-science/03-memory-and-learning`<br>`e9bf815330d3e3dc0eee4580b8e0746861c79910c5c90a86cbe6f7c547ddc18c` | 无一对一前身；独立学习记忆系统、遗忘、互补学习系统及 Rescorla-Wagner 到 TD。 | 辅助 P11-05 上下文工程、P09 RL 和 P14-34 记忆；仅作上下文窗口/灾难性遗忘的概念辅助。 | 高 / N2 |
| 9 | `11/04` 概念、推理与语言<br>`chapter-11-cognitive-science/04-concepts-reasoning-and-language`<br>`fdf4bcb343c591fdd5e3e2c8718833f3baea8469c08e0a2a12788b2a464e7826` | 无一对一前身；独立学习概念表示、组合性、类比、三类推理、偏差与双过程。 | 辅助 P11-02 CoT、P13 工具推理、P15-02 推理 agent；不证明 agent 框架正确性。 | 高 / N2 |
| 10 | `11/05` 决策、能动性与社会认知<br>`chapter-11-cognitive-science/05-decision-making-agency-and-social-cognition`<br>`621d927cf08acfc61c6d5f605003b7fc9af3bda15de561c3e230598ad7f37cc0` | 无一对一前身；独立学习前景理论、DDM、探索、元认知、心智理论与文化学习。 | 辅助 P09 RL、P11-10 评估和 P16-18 心智理论协调；不宣称多智能体具有人类心智。 | 高 / N2 |
| 11 | `12/01` 生物神经元与神经编码<br>`chapter-12-neuroai/01-biological-neurons-and-neural-coding`<br>`19b82af0e4ea83aa217f5764f4b5c5c59e79dadf3be4af1c33e10eb7251c3ed3` | 新增神经编码，与既有 BCI 相邻但不继承身份；独立学习 LIF、脉冲/群体编码与神经流形。 | 辅助 P04 表征、P06 编码及第 26 章 SNN；无神经记录实践，优先作理论间阅读。 | 高 / N3 |
| 12 | `12/02` 脑架构与感觉通路<br>`chapter-12-neuroai/02-brain-architecture-and-sensory-pathways`<br>`692fd75a717e2d8818498b4c0a61508c4bec57463f0fb18f52466881e3df2d21` | 新增脑架构与通路，不以 BCI 身份覆盖；独立学习微回路、视觉/听觉层级、海马及 RL 区域分工。 | 辅助 P04 视觉、P06 音频、P09 RL 的脑启发比较；脑区类比不是算法实现证据。 | 中高 / N3 |
| 13 | `12/03` 神经编码、解码与对齐<br>`chapter-12-neuroai/03-neural-encoding-decoding-and-alignment`<br>`d0325d02082e47a9222e30ff6dc3854afd4792c8ad0d06c446d3c0391c3124c6` | 新增编码/解码和表征对齐；独立学习噪声上限、RSA、CKA、Procrustes/CCA 与泛化。 | 辅助 P04-17、P12 表征与 P11-10 评估；没有神经数据实作，不能编造工作区。 | 高 / N3 |
| 14 | `12/04` 生物可行学习与可塑性<br>`chapter-12-neuroai/04-biologically-plausible-learning-and-plasticity`<br>`a0b8130615d491c1bdcda48825d0facd642473a4046e2f2041aec33cd55b05f1` | 新增生物可行学习；独立学习 Hebb/Oja/BCM/STDP、三因子规则与反向传播近似。 | 辅助 P03-03 和第 26 章训练笔记对比；生物可行性不证明工程训练更优。 | 高 / N3 |
| 15 | `12/05` 脑启发 AI 与具身智能<br>`chapter-12-neuroai/05-brain-inspired-ai-and-embodied-intelligence`<br>`a7edf07f7d88dc9b3bb9a0f6857ce7423ab870c5cf3e99c9352c1b745e78e1b6` | 新增主动推断、Hopfield、SNN、持续学习与具身智能的综合视角，形成独立比较课。 | 辅助 P09 RL、P14/15 agent、P17-12 边缘阅读；自由能和具身主题无直接实作对应。 | 高 / N3 |
| 16 | `19/05` CUDA 教程：向量与统计<br>`chapter-19-cuda-and-gpu-programming/05-cuda-tutorials-vectors-and-statistics`<br>`488a9d8c93d239fc997cdec643ba1e627bce724386394a8e9e4f3d78b082808a` | 新增 10 个系统实作，不是旧 GPU 概念笔记的简单扩写；独立学习 host-device 生命周期、reduction、原子操作和并行数值计算。 | 辅助 P01 向量/统计、P00-03 GPU 设置和 P17 GPU 主题；9,157 词 / 1,993 行，C++/Rust 不进入 Python-first 必修工作区。 | 很高 / H |
| 17 | `19/06` CUDA 教程：矩阵与稀疏 kernel<br>`chapter-19-cuda-and-gpu-programming/06-cuda-tutorials-matrices-and-sparse-kernels`<br>`e702bebdeee4b57d8c398b5128b31e42b749764fa98fe976af536ad449b45ad5` | 新增五个稠密、稀疏和多 GPU 教程；独立学习矩阵索引、CSR、广播和多 GPU 分片。 | 辅助 P01-02、P10-05、P17-03；6,241 词 / 1,222 行，多 GPU 行为需真实运行验证。 | 很高 / H |
| 18 | `19/07` CUDA 教程：深度学习、RL 与库<br>`chapter-19-cuda-and-gpu-programming/07-cuda-tutorials-deep-learning-rl-and-libraries`<br>`8eca680a6a99e63eee12821ffff2c96cc314a6160659ba4209193b9b383704c2` | 新增注意力、卷积、Q-learning 与六个 CUDA 库教程；独立学习融合/tiled kernel 及库边界。 | 辅助 P07-02/12、P04-02、P09-04 和 P17 推理；10,839 词 / 2,438 行，不外推为生产性能结论。 | 很高 / H |
| 19 | `22/01` 金融市场与数据<br>`chapter-22-ai-in-finance/01-financial-markets-and-data`<br>`d921982c338ca890a22f18e3e9fd7ad5c6a93c1be49b8e4fc0e9c06ea4aa0fe5` | 旧金融清单的市场与数据拆分；独立学习订单簿、信息时间采样、回测陷阱和 purged/embargoed CV。 | 辅助 P02-09/15/20；无金融数据或交易实作，因此置于基础专题之后。 | 中高 / N4a |
| 20 | `22/02` 时序与预测<br>`chapter-22-ai-in-finance/02-time-series-and-forecasting`<br>`7c01d47f4a9d398eba8f431274b4db39b0a26e6f833ac60932602a83b98c5ff8` | 旧金融清单的预测拆分；独立学习收益/平稳性、ARIMA/GARCH、Kalman、神经预测与 pinball loss。 | 辅助 P02-15、P01-22 和第 09/05 篇；GARCH 等超出当前时序实作。 | 高 / N4a |
| 21 | `22/03` 算法交易与执行<br>`chapter-22-ai-in-finance/03-algorithmic-trading-and-execution`<br>`01cab911ef3b41e59aa017873c5d9189cfb6c92097d3d72cf963c63d8294b7dc` | 旧金融清单的交易拆分；独立学习因子、Almgren-Chriss、Avellaneda-Stoikov 和 RL 执行/对冲。 | 辅助 P09-04 和 P01-18；没有订单执行环境，不创建虚构关联，RL 不是盈利证据。 | 高 / N4a |
| 22 | `22/04` 组合优化与风险建模<br>`chapter-22-ai-in-finance/04-portfolio-optimisation-and-risk-modelling`<br>`3ed297ea1cef916a09227e53b95f0f8977d9772aa22eb51c14a2c3de235c171a` | 旧金融清单的组合/风险拆分；独立学习均值方差、协方差收缩、风险平价、VaR/ES 与压力测试。 | 辅助 P01-18、P04 统计/概率和 P02-09；金融风险指标不能替代 LLM 指标。 | 高 / N4a |
| 23 | `22/05` 欺诈、信用与金融 NLP<br>`chapter-22-ai-in-finance/05-fraud-credit-and-financial-nlp`<br>`72b57aca69f04b4cbe18e769225d1b37bb0524062735df8ad44062979e4b584e` | 旧金融清单的欺诈/信用/NLP 拆分；独立学习违约、校准、流式欺诈、图检测和监管公平。 | 辅助 P02-16/17、P15 GNN、P18-21 和 P05 NLP；信用决策的风险边界须保留。 | 高 / N4a |
| 24 | `23/01` 分子表示与化学信息学<br>`chapter-23-molecule-design/01-molecular-representations-and-cheminformatics`<br>`98e5c6d364622aee810b1263207f5e9d17b7d02e5031d43eaf8fa7b01f6313b2` | 旧蛋白/药物概览的分子表示拆分；独立学习 SMILES/SELFIES、指纹、分子图和 3D 构象。 | 辅助 P01-21、P15 GNN 和 P08 生成；无化学信息学实作，价值以领域扩展为主。 | 中高 / N4b |
| 25 | `23/02` 性质预测与 ADMET<br>`chapter-23-molecule-design/02-property-prediction-and-admet`<br>`7ef166fe4a57c9fb9aa64b698dde70bf02ed7468e98040abf10a2addb9471d40` | 旧药物概览的性质预测拆分；独立学习 QSAR、scaffold split、活性悬崖、不确定性与主动学习。 | 辅助 P02-09/16/18；不能把一般随机划分经验直接套到分子任务。 | 高 / N4b |
| 26 | `23/03` 3D 等变模型与量子化学<br>`chapter-23-molecule-design/03-3d-equivariant-models-and-quantum-chemistry`<br>`5839aa1bd21cfa08768d42e678fb3a12b4d4c83a08af4f5bdd7b020de1f49dfc` | 新增 3D 等变和量子化学深度；独立学习势能面、E(3)/SE(3)、守恒力和 ML 势能模型。 | 辅助 P01-03、P03 网络和第 23/01 篇；无分子动力学环境，不设必修实作。 | 高 / N4b |
| 27 | `23/04` 分子对接与结合亲和力<br>`chapter-23-molecule-design/04-molecular-docking-and-binding-affinity`<br>`6e08984653481a04e3bff9ba079028ab29de6dc6d269bf6cd9bda0bc0c153777` | 旧药物概览的对接拆分；独立学习结合热力学、虚拟筛选、神经对接、共折叠及 FEP/ML 边界。 | 对 P04 几何和 P02 评估的辅助较间接；无对接数据或实验工作区。 | 高 / N4b |
| 28 | `23/05` 生成化学与逆合成<br>`chapter-23-molecule-design/05-generative-chemistry-and-retrosynthesis`<br>`aa1d6170766ad5bac7c95fddb37c3612a82110e58deeccaed7216e2954fb0af1` | 旧药物概览的生成/合成拆分；独立学习字符串/图/3D 生成、片段设计、MCTS 和闭环实验。 | 辅助 P08、P09 和 P15-03；生成分子不等于可合成或有效药物。 | 高 / N4b |
| 29 | `24/01` 生物基础与基因组学<br>`chapter-24-bioai/01-biological-foundations-and-genomics`<br>`9db35948ffe961321e0aa4f6a92a091264d566279f8c0f0265082649456a59c2` | 旧生物概览的基因组拆分；独立学习中心法则、表观组、长序列模型、变异与 CRISPR。 | 辅助 P05 序列、P10-04 预训练和 P18-30 生物风险；无基因组实作，安全关联独立审核。 | 中高 / N5 |
| 30 | `24/02` 蛋白折叠与结构预测<br>`chapter-24-bioai/02-protein-folding-and-structure-prediction`<br>`573fdea038e91e229167469160a853aca4232e15c5e5537da08903917e1c54a4` | 旧蛋白概览的结构预测拆分；独立学习 MSA、Evoformer、IPA、置信度与全原子扩散。 | 辅助 P07 Transformer、P08 扩散和 P01-03；无蛋白结构实作，不伪造模型复现。 | 高 / N5 |
| 31 | `24/03` 从头蛋白设计<br>`chapter-24-bioai/03-de-novo-protein-design`<br>`9c5fca9d2a39f45abd49c6d91852f4191a88542e42a1f2e8d91d2707e99d2261` | 旧蛋白概览的直接主题扩展，但不恢复旧 ID；独立学习逆折叠、骨架扩散、定向进化和 DBTL。 | 辅助 P08、P02 优化和 P15 自动化科研；湿实验与生成可行性边界必须保留。 | 高 / N5 |
| 32 | `24/04` 单细胞生物与虚拟细胞<br>`chapter-24-bioai/04-single-cell-biology-and-virtual-cells`<br>`2bfabd3233d4d2b27276534d2b00016f7533d403d3bb3053ea9b4200542f8a50` | 独立单细胞主题；学习计数矩阵、细胞流形、伪时间、RNA velocity、空间组学与扰动预测。 | 辅助 P02 聚类/评估、P08 生成和 P01-10 降维；无单细胞数据工作区。 | 高 / N5 |
| 33 | `24/05` 医学影像与临床 AI<br>`chapter-24-bioai/05-medical-imaging-and-clinical-ai`<br>`0c977004bcf72a0e4deca88738368e7624331fe90f97c925cf16c6bcbe527a83` | 旧医疗条目为空源；本篇提供医学影像、临床 NLP、校准、安全和监管的完整新学习目标。 | 辅助 P04-07、P05、P18-21/24；一般视觉或 NLP 课程不等于临床验证。 | 高 / N5 |
| 34 | `24/06` 生物传感器与生理信号<br>`chapter-24-bioai/06-biosensors-and-physiological-signals`<br>`5466fe033c28bea11a92f602b1ade815102a149475a32719bcccec8ce16f48d8` | 新增换能器、波形与边缘闭环，不继承旧医疗空源；独立学习伪影、偏差、波形管线和低功耗控制。 | 辅助 P06-01/11、P17-12 和第 09/05 篇；生理数据实验不能由音频实验替代。 | 高 / N5 |
| 35 | `25/01` 量子计算基础<br>`chapter-25-quantum-machine-learning/01-quantum-computing-foundations`<br>`022a41e73e2bb7d8bc70b00c8de164387c40a5089254b7ffb7ae96d3053361f8` | 旧量子条目仅为主题清单；本篇独立学习 qubit、Born 规则、张量空间、纠缠、密度矩阵和不可克隆。 | 辅助 P01-19、P01-01/02 和 P01-06；无量子计算实作，按前沿扩展排序。 | 中高 / N6 |
| 36 | `25/02` 量子门、电路与算法<br>`chapter-25-quantum-machine-learning/02-quantum-gates-circuits-and-algorithms`<br>`06c502157f00cbad701910fa4b2306661e517dea8d8f6dc7fdd3374d108c866b` | 旧量子清单的门/算法拆分；独立学习酉门、通用门集、电路图和 Grover/QFT/HHL 直觉。 | 辅助 P01 线性代数与 P14-17 算法；不提供通用量子加速或框架实现证据。 | 中高 / N6 |
| 37 | `25/03` 变分量子电路与训练<br>`chapter-25-quantum-machine-learning/03-variational-quantum-circuits-and-training`<br>`698dd20472f0a9f3d165f48685f8b68679e983302fdb59b4ecd8afd02faade02` | 旧量子清单的变分训练拆分；独立学习混合训练、编码、ansatz、parameter-shift 和 shot noise。 | 辅助 P03-03/06 和 P01-18；非凸 ansatz 不能套用凸性保证。 | 高 / N6 |
| 38 | `25/04` 量子核、神经网络与生成模型<br>`chapter-25-quantum-machine-learning/04-quantum-kernels-neural-networks-and-generative-models`<br>`fed38fe79f5d79ffd9828c3cb5fe2f230832e365a4f7c760ae40093e3500bf9f` | 旧量子清单的核/网络/生成拆分；独立学习量子特征映射、核集中、Born/Boltzmann 模型与 VQE。 | 辅助 P02-05、P08 和第 23 章；量子生成优势须保留条件。 | 高 / N6 |
| 39 | `25/05` 贫瘠高原、噪声与量子优势<br>`chapter-25-quantum-machine-learning/05-barren-plateaus-noise-and-quantum-advantage`<br>`f50f3237b8b186b148f9176a03e0ad1d5de539e5128d4dfa72f648f34ab48389` | 旧量子清单的可训练性/噪声拆分；独立学习 barren plateau、NISQ 误差、缓解/纠错与去量子化。 | 辅助 P03-03、P11-10 和 P18 风险讨论；不宣称当前硬件有普适量子优势。 | 高 / N6 |
| 40 | `26/01` 事件驱动计算与硬件瓶颈<br>`chapter-26-neuromorphic-computing/01-event-driven-computing-and-hardware-bottlenecks`<br>`63a75623fc118d638d4994c6fb22f7ef9c05adee9ecec7a4099bda29ef7a3eb1` | 旧神经形态条目仅为清单；本篇独立学习异步事件、AER、近存计算和 accumulate/MAC 差异。 | 辅助 P17-12、P16 硬件和 P03 计算；能耗与延迟需硬件实测。 | 中高 / N7 |
| 41 | `26/02` 脉冲神经网络与动力学<br>`chapter-26-neuromorphic-computing/02-spiking-neural-networks-and-dynamics`<br>`3765817ab4710e99e487ecf7384f8a79037e592700e73900366147e7f2327771` | 旧清单的 SNN 动力学拆分，与 NeuroAI 编码互补；独立学习 LIF/ALIF、重置、时序编码与 delta modulation。 | 辅助 P03 网络、P06-11 和第 12/01 篇；当前没有 SNN Python 实作课。 | 高 / N7 |
| 42 | `26/03` 脉冲网络训练<br>`chapter-26-neuromorphic-computing/03-training-spiking-networks`<br>`9ac806cf9b414034352e41d3b39ac44ef34201ac4a70c61e6f7a73641165158e` | 旧清单的训练拆分，与 NeuroAI 可塑性视角不同；独立学习 ANN-SNN 转换、替代梯度 BPTT、e-prop 和量化。 | 辅助 P03-03、P10-11/P17-09；训练近似不能宣称为无损。 | 高 / N7 |
| 43 | `26/04` 神经形态芯片与存内计算<br>`chapter-26-neuromorphic-computing/04-neuromorphic-silicon-and-in-memory-computing`<br>`ddfcf567f35e3cfc5f6fa08466f6e9dd28a602de301e91d52566592db743ac84` | 旧清单的芯片/存内计算拆分；独立比较 Loihi、TrueNorth、SpiNNaker、模拟电路和忆阻交叉阵列。 | 辅助 P16 硬件、P17-12 和 P01-02；物理矩阵乘法不等于端到端常数时间。 | 高 / N7 |
| 44 | `26/05` 神经形态传感器与边缘应用<br>`chapter-26-neuromorphic-computing/05-neuromorphic-sensors-and-edge-applications`<br>`1d17430dc598e09686db504de0dd7197109a530e116c2e90fc6f395a35073a5b` | 旧清单的事件传感器/边缘应用拆分；独立学习 DVS、硅耳蜗/触觉、端侧应用及低比特 NPU 对比。 | 辅助 P04-15、P17-12 和 P19-03；事件数据不等于帧数据，边缘 NPU 仍是有效对照方案。 | 中高 / N7 |

## 制作门禁与 U5 边界

1. 每个 N 单元制作前，从冻结 target 重新读取路径、完整英文正文和 SHA-256；按 U2 `translationPath` 创建 `draft`，不得用归档旧译文填充，也不得只刷新 revision/SHA。
2. 常规 41 篇每篇含两幅 SVG；须按原顺序保留标题、公式、图注和练习说明，中文编译后逐篇审核。未执行练习代码、打开图像或浏览器验收时，应如实记录，不将本评估扩大为翻译验收。
3. CUDA H 单元保留 19 个 `.cu` companion 链接和 C++/Rust tabs；实际编译、GPU/多 GPU 条件、代码与链接完整性另作验收。没有 CUDA 环境时不能以文本对照宣称运行通过。
4. 正式关联继续遵守双来源审核。信号处理可优先提出少量候选，但认知/神经科学等类比、金融/医学/生物的专门风险、量子优势与神经形态硬件结论均不得因本表自动关联。
5. U5 的当前任务仍是既有 U1/U3 候选的集成与发布；本计划不改变其 95 篇 target 候选、9 篇归档、308 条接受关联和 3 条固定排除的范围。新增 44 篇只有完成相应 N/H 中文制作、审核与发布门禁后才计入发布分母。

## 本轮验证

- `node --experimental-strip-types` 读取 `theoryIdentities`，筛选得到 44 个 `basePath: null` target；路径、ID、预留译文路径无重复。
- `python3 review/issue-40-u4/assess.py` 对 44 个 `targetPath` 逐条执行 `git show 106eb293:<path>`，从冻结 Git 对象重新计算 SHA-256、提取标题和统计词数，不依赖临时元数据文件。
- 覆盖检查为 5 + 5 + 5 + 3 + 5 + 5 + 6 + 5 + 5 = 44；N1–N7 共 41 篇，H 共 3 篇。44 篇合计 244,974 英文词，无重复 target。
- 本轮只新增 U4 文档与可复现审核数据；正式 `content/`、应用内容/API、两个 submodule 指针、版本文件均未修改。
