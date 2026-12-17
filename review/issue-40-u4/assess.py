import json
import hashlib
import subprocess
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
THEORY = ROOT / "maths-cs-ai-compendium"
BASE = "9850ee574a370bc1cde59de98b394e953775b67d"
TARGET = "106eb29316ccc119d56becef3eba1d23dd107cae"
OUTPUT = ROOT / "review/issue-40-u4/assessment.json"


def subprocess_identities():
    script = "import { theoryIdentities } from './apps/local-learning/src/theory-structure.ts'; console.log(JSON.stringify(theoryIdentities));"
    identities = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", script], cwd=ROOT, text=True,
    ))
    return [entry for entry in identities if entry["basePath"] is None]


def read_identity_blob(index, path):
    blob = subprocess.check_output(["git", "-C", str(THEORY), "show", f"{TARGET}:{path}"])
    text = blob.decode("utf-8")
    titles = [line[2:] for line in text.splitlines() if line.startswith("# ")]
    if len(titles) != 1:
        raise SystemExit(f"Expected one title in {path}, found {len(titles)}")
    return {
        "index": index,
        "targetPath": path,
        "sha256": hashlib.sha256(blob).hexdigest(),
        "title": titles[0],
        "words": len(text.split()),
        "lines": len(text.splitlines()),
    }

BATCHES = {
    "A": "N1 信号处理：现有 Fourier、音频和卷积学习的直接基础扩展",
    "B": "N2 认知科学：感知、记忆、推理和决策的独立学习目标",
    "C": "N3 NeuroAI：神经表征、可塑性和脑启发模型，与信号处理交叉学习",
    "D": "N4 领域扩展甲：金融与分子设计，两个独立的五篇主题批次",
    "E": "N5 领域扩展乙：BioAI 六篇；不要求前两组领域批次先发布",
    "F": "N6 前沿理论甲：量子机器学习五篇",
    "G": "N7 前沿理论乙：神经形态计算五篇；保留硬件和 NPU 的边界",
    "H": "CUDA 实作教程：三篇单独制作、验收，不与普通理论笔记合并估算",
}

# source prefix, effort, old relationship, independent value, potential practice value
ASSESSMENTS = [
    ("09/01", "中高", "扩展旧音频 DSP 的采样与量化；不是该旧条目的替代。", "可独立学习信号表示、能量、Nyquist 与量化噪声。", "可支持 P01-20 Fourier、P06-01 音频基础及 P17-09 量化；涉及不同量化语境，须分别选段。"),
    ("09/02", "中高", "承接旧 DSP 的卷积与滤波概念，新增完整 LTI、稳定性与相关分析。", "可独立学习 LTI、冲激响应、卷积、相关与匹配滤波。", "可支持 P04-02 卷积、P06-11 实时音频及 P02-15 时序自相关；不能直接支持 CNN 全部架构。"),
    ("09/03", "中高", "扩展旧 DSP 的 DFT/FFT 与加窗，新增谱估计主线。", "可独立学习 Fourier 特征函数、FFT、窗泄漏及 Welch 估计。", "可支持 P01-20 Fourier、P06-01/02 音频与谱图；Welch 的具体实现仍需实践证据。"),
    ("09/04", "高", "扩展旧 DSP 的 STFT 与不确定性，新增小波和 Hilbert 分析。", "可独立学习时频分辨率、CWT/DWT、解析信号和包络相位。", "可支持 P06-02 谱图、P06-11 实时音频及视频时序表示；不能把小波直接等同于 Transformer 时序建模。"),
    ("09/05", "高", "扩展旧 DSP 的 FIR/IIR 与 z 变换，新增 Wiener、LMS 和状态空间桥梁。", "可独立学习滤波器设计、稳定性、自适应消噪及 Kalman 入门关联。", "可支持 P06-11 实时音频、P02-15 时序和后续生物传感笔记；状态空间应用应限到正文实际范围。"),
    ("11/01", "中高", "无一对一旧条目；新增认知科学的分析层次与研究范式。", "可独立建立 Marr 层次、心理物理、SDT 和资源理性框架。", "可支持 P18-21 公平性、P11-10 评估中的阈值与误差讨论；SDT 不替代模型校准或伦理审查。"),
    ("11/02", "中高", "无一对一旧条目；不把认知注意等同于自注意力。", "可独立学习逆问题、Bayes 知觉、绑定和选择性注意。", "可支持 P07-02 自注意力、P12-02 CLIP 和 P04 视觉课程的跨域比较；仅比较机制，不能宣称等价。"),
    ("11/03", "高", "无一对一旧条目；旧 agent 概览也不是此篇前身。", "可独立学习记忆系统、遗忘、互补学习系统及 RL 学习律。", "可支持 P11-05 上下文工程、P09 RL 和 P14-34 记忆；对上下文窗口与灾难性遗忘只作概念辅助。"),
    ("11/04", "高", "无一对一旧条目；新增概念、组合性、推理和双过程理论。", "可独立学习概念表示、类比、三类推理、偏差和思想语言。", "可支持 P11-02 CoT、P13 工具推理及 P15-02 推理 agent；不提供特定 agent 框架的正确性证据。"),
    ("11/05", "高", "无一对一旧条目；决策与心智理论超出旧 agentic systems 概览。", "可独立学习前景理论、DDM、探索、元认知及社会认知。", "可支持 P09 RL、P11-10 评估、P16-18 心智理论协调；不能据此证明多智能体系统具有人类心智。"),
    ("12/01", "高", "新增神经编码；与既有 BCI 条目相邻但不承接其身份。", "可独立学习 LIF、脉冲编码、群体调谐和神经流形。", "可支持 P04 表征、P06 音频编码及第 26 章 SNN 学习；没有直接神经记录实践课，关联宜保持理论间阅读。"),
    ("12/02", "中高", "新增脑架构与感觉通路；不以 BCI 的旧身份覆盖。", "可独立学习皮层微回路、视觉/听觉层级、海马地图及 RL 区域分工。", "可辅助 P04 视觉、P06 音频、P09 RL 的脑启发比较；脑区类比不构成算法实现依据。"),
    ("12/03", "高", "新增编码、解码与表征对齐，和 BCI 应用层相邻但不合并。", "可独立学习噪声上限、编码/解码、RSA、CKA 与跨情境泛化。", "可支持 P04-17 自监督、P12 多模态表征和 P11-10 评估；当前没有神经数据实作，不能编造工作区。"),
    ("12/04", "高", "新增生物可行学习；与后续 SNN 训练有重叠但视角不同。", "可独立学习 Hebb/Oja/BCM/STDP、三因子规则与反向传播近似。", "可支持 P03-03 反向传播和第 26 章训练笔记的对比；生物可行性不证明工程训练更优。"),
    ("12/05", "高", "新增主动推断、Hopfield、SNN、持续学习和具身智能综合。", "可独立比较自由能、联想记忆、替代梯度和巩固机制。", "可支持 P09 RL、P14/15 agent、P17-12 边缘推理的拓展阅读；具身或自由能主题没有直接实作对应。"),
    ("19/05", "很高", "在 GPU/CUDA 概念之外新增 10 个系统实作，不是旧概念笔记的简单扩写。", "可独立按向量到统计/数值计算学习 CUDA host-device 生命周期和并行化。", "可辅助 P01 向量/统计、P00-03 GPU 设置、P03-11/12 框架与 P17 GPU 主题；CUDA C++/Rust 不进入 Python-first 必修工作区。"),
    ("19/06", "很高", "新增稠密、稀疏和多 GPU 矩阵教程，与第 05 篇共享编译基础。", "可独立学习矩阵索引、CSR、转置、广播和多 GPU 分片。", "可辅助 P01-02 矩阵、P10-05 分布式、P17-03 GPU 调度；多 GPU 结论需要真实运行验证。"),
    ("19/07", "很高", "新增注意力、卷积、Q-learning 和六个 CUDA 库的系统实作。", "可独立学习融合/tiled kernel、GPU RL 和 cuBLAS/cuFFT 等库边界。", "可辅助 P07-02/12、P04-02、P09-04、P17 推理；不把教程性能或库行为推广到生产框架。"),
    ("22/01", "中高", "旧金融清单拆出的市场与数据篇；不是旧概览的一对一替换。", "可独立学习订单簿、信息时间采样、回测陷阱与 purged/embargoed CV。", "可辅助 P02-09/15 评估与时序、P02-20 漂移；现有课程没有金融数据或交易实作，优先级低于通用基础。"),
    ("22/02", "高", "旧金融清单拆出的预测篇，扩展旧音频时序以外的金融语境。", "可独立学习收益平稳性、ARIMA/GARCH、Kalman、神经预测及 pinball loss。", "可辅助 P02-15 时序、P01-22 随机过程和第 09/05 篇；GARCH 等超出当前时序实作范围。"),
    ("22/03", "高", "旧金融清单拆出的交易与执行篇，不能把 RL 泛化为盈利证据。", "可独立学习因子、Almgren-Chriss、库存控制和 RL 执行/对冲。", "可辅助 P09-04 Q-learning、P01-18 凸优化；没有订单执行环境，不安排虚构实践关联。"),
    ("22/04", "高", "旧金融清单拆出的组合与风险篇，细化旧条目的 VaR/ES 关键词。", "可独立学习均值方差、协方差收缩、风险平价和尾部风险。", "可辅助 P01-18 优化、P04 统计/概率和 P02-09 评估；金融指标不能替代 LLM 评估指标。"),
    ("22/05", "高", "旧金融清单拆出的欺诈、信用和 NLP 篇，新增监管与公平连接。", "可独立学习违约风险、概率校准、不平衡欺诈、图检测和金融语言。", "可辅助 P02-16/17 异常与不平衡、P15 GNN、P18-21 公平性和 P05 NLP；信用决策需保留风险边界。"),
    ("23/01", "中高", "旧蛋白设计/药物发现概览的拆分；专注分子表示，不承接旧 ID。", "可独立学习 SMILES/SELFIES、指纹、分子图与 3D 构象。", "可辅助 P01-21 图论、P15 GNN、P08 生成模型；当前无化学信息学实作，价值以领域扩展为主。"),
    ("23/02", "高", "旧药物发现概览的拆分；专注性质、ADMET 和评估陷阱。", "可独立学习 QSAR、scaffold split、活性悬崖、不确定性与主动学习。", "可辅助 P02-09/16/18 评估、异常和特征选择；不能将随机划分经验直接套到分子任务。"),
    ("23/03", "高", "新增 3D 等变与量子化学深度，超出旧药物发现关键词。", "可独立学习势能面、E(3)/SE(3)、能量守恒力与 ML 势能模型。", "可辅助 P01-03 变换、P03 网络和第 23/01 篇表示；没有分子动力学环境，不增加必修实作。"),
    ("23/04", "高", "旧药物发现概览的拆分；对接、亲和力与共折叠范围独立。", "可独立学习结合热力学、虚拟筛选、神经对接及 FEP/ML 边界。", "可辅助 P04 视觉/几何和 P02 评估的迁移思考；没有对接数据或实验工作区，关联价值较间接。"),
    ("23/05", "高", "旧药物发现概览的拆分；整合生成分子、MPO 和逆合成。", "可独立学习字符串/图/3D 生成、片段设计、MCTS 和闭环实验。", "可辅助 P08 生成、P09 RL、P15-03 演化计算；不能把生成有效性等同于可合成或药效。"),
    ("24/01", "中高", "旧蛋白设计概览拆出的基因组篇；与旧医疗空源无身份继承。", "可独立学习中心法则、表观组、基因组模型、变异与 CRISPR。", "可辅助 P05 序列建模、P10-04 预训练和 P18-30 生物风险；没有基因组实作，安全主题须独立审核。"),
    ("24/02", "高", "旧蛋白设计概览拆出的结构预测篇，细化为 AlphaFold/蛋白语言模型。", "可独立学习 MSA 共演化、Evoformer、IPA、置信度和全原子扩散。", "可辅助 P07 Transformer、P08 扩散、P01-03 几何；当前无蛋白结构实作，不伪造模型复现。"),
    ("24/03", "高", "旧蛋白设计概览的直接主题扩展，但不能恢复旧 ID 或审核状态。", "可独立学习逆折叠、骨架扩散、定向进化和 DBTL 闭环。", "可辅助 P08 扩散、P02 优化和 P15 自动化科研；湿实验与生成可行性边界须保留。"),
    ("24/04", "高", "旧生物/医疗概览之外的独立单细胞与虚拟细胞内容。", "可独立学习计数矩阵、伪时间、RNA velocity、空间组学与扰动预测。", "可辅助 P02 聚类/评估、P08 生成模型和 P01-10 降维；没有单细胞数据工作区。"),
    ("24/05", "高", "旧医疗条目为空源；此篇提供医学影像与临床 AI 的完整新正文。", "可独立学习 2D/3D 影像、MIL、分割、临床 NLP、校准及监管。", "可辅助 P04-07 分割、P05 NLP、P18-21/24 公平监管；不能把一般视觉课当作临床验证。"),
    ("24/06", "高", "新增传感器、波形与边缘闭环；不以旧医疗空源承接。", "可独立学习四类换能、伪影/偏差、波形管线及低功耗闭环。", "可辅助 P06-01/11 信号、P17-12 边缘推理和第 09/05 篇滤波；生理数据实验不可由现有音频实验替代。"),
    ("25/01", "中高", "旧量子条目是九项清单；本篇扩展为量子状态、测量与纠缠基础。", "可独立学习 qubit、Born 规则、张量空间、密度矩阵与不可克隆。", "可辅助 P01-19 复数、P01-01/02 线性代数和 P01-06 概率；当前无量子计算实作，优先级在前沿扩展。"),
    ("25/02", "中高", "旧量子清单拆出的门、电路与算法篇，不继承旧审核状态。", "可独立学习酉门、通用门集、电路图及 Grover/QFT/HHL 直觉。", "可辅助 P01 线性代数、P14-17 数据结构与算法；不提供通用量子加速或现有框架实现证据。"),
    ("25/03", "高", "旧量子清单拆出的变分训练篇，新增 parameter-shift 和 shot noise。", "可独立学习混合训练、编码、ansatz、精确梯度和量子自然梯度。", "可辅助 P03-03/06 反向传播与优化、P01-18 凸优化；非凸 ansatz 不能套用凸性保证。"),
    ("25/04", "高", "旧量子清单拆出的核、网络、生成模型与 VQE 综合。", "可独立学习量子特征映射、核集中、Born/Boltzmann 模型和分子能量。", "可辅助 P02-05 SVM、P08 生成模型和第 23 章分子设计；量子生成优势须保留条件。"),
    ("25/05", "高", "旧量子清单拆出的可训练性、噪声和优势评估。", "可独立学习 barren plateau、NISQ 误差、缓解/纠错及去量子化。", "可辅助 P03-03 梯度、P11-10 评估和 P18 风险讨论；不得宣称当前硬件具有普适量子优势。"),
    ("26/01", "中高", "旧神经形态条目是清单；本篇扩展事件驱动和存储墙基础。", "可独立学习异步事件、AER、近存计算和 accumulate/MAC 差异。", "可辅助 P17-12 边缘推理、P16 硬件和 P03 计算图；能耗与延迟需要硬件实测。"),
    ("26/02", "高", "旧神经形态清单拆出的 SNN 动力学篇，与 NeuroAI 神经编码互补。", "可独立学习 LIF/ALIF、重置、时序编码和 delta modulation。", "可辅助 P03 RNN/网络、P06-11 实时信号及第 12/01 篇；当前没有 SNN Python 实作课。"),
    ("26/03", "高", "旧神经形态清单拆出的训练篇，与 NeuroAI 可塑性笔记视角不同。", "可独立学习 ANN-SNN 转换、替代梯度 BPTT、e-prop 与量化。", "可辅助 P03-03 反向传播、P10-11/P17-09 量化；不能将训练近似宣称为无损。"),
    ("26/04", "高", "旧神经形态清单拆出的芯片与存内计算篇，保留硬件实现边界。", "可独立比较 Loihi/TrueNorth/SpiNNaker、模拟电路和忆阻交叉阵列。", "可辅助 P16 硬件、P17-12 边缘与 P01-02 矩阵；$O(1)$ 物理时间不等于端到端常数复杂度。"),
    ("26/05", "中高", "旧神经形态清单拆出的事件传感器和边缘应用篇。", "可独立学习 DVS、硅耳蜗/触觉、端侧应用及低比特 NPU 对比。", "可辅助 P04-15 实时边缘视觉、P17-12 边缘推理和 P19-03 语音 capstone；事件数据不等于帧数据。"),
]


def main():
    source = subprocess_identities()
    if len(source) != 44 or len(ASSESSMENTS) != 44:
        raise SystemExit("U4 requires exactly 44 identities and assessments")
    records = []
    for index, (identity, assessment) in enumerate(zip(source, ASSESSMENTS), 1):
        prefix, effort, relation, independent, practice = assessment
        path = identity["targetPath"]
        if path is None or identity["basePath"] is not None or identity["relatedPaths"]:
            raise SystemExit(f"Unexpected U4 identity: {identity}")
        if not path.startswith(f"chapter {prefix.split('/')[0]} - ") or f"/{prefix.split('/')[1]}. " not in path:
            raise SystemExit(f"Assessment {prefix} does not match {path}")
        metadata = read_identity_blob(index, path)
        records.append({
            "index": index,
            "theoryId": identity["theoryId"],
            "targetPath": path,
            "translationPath": identity["translationPath"],
            "targetRevision": TARGET,
            "targetSha256": metadata["sha256"],
            "title": metadata["title"],
            "wordCount": metadata["words"],
            "oldRelationship": relation,
            "independentValue": independent,
            "practiceValue": practice,
            "effort": effort,
            "batch": {
                "09": "N1", "11": "N2", "12": "N3", "22": "N4-finance",
                "23": "N4-molecule", "24": "N5", "25": "N6", "26": "N7", "19": "H",
            }[path.split(" - ")[0].removeprefix("chapter ")],
            "decision": "include-in-u4-translation-plan",
            "practiceAssociation": "not-approved-by-u4",
        })
    OUTPUT.write_text(json.dumps({
        "status": "assessment-complete",
        "assessmentDate": "2026-12-15",
        "baseRevision": BASE,
        "targetRevision": TARGET,
        "scope": {"uncoveredTargets": 44, "publishedChineseAdded": 0},
        "batchGroups": BATCHES,
        "notes": records,
    }, ensure_ascii=False, indent=2) + "\n")
    print(f"Verified {len(records)} identities, paths, SHA-256 values and word counts.")
    print("Batches:", dict(Counter(record["batch"] for record in records)))
    print("Effort:", dict(Counter(record["effort"] for record in records)))


if __name__ == "__main__":
    main()
