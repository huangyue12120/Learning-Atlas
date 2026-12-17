---
kind: theory-translation
source:
  repository: maths-cs-ai-compendium
  path: chapter 06 - machine learning/05. distributed deep learning.md
  branch: main
  revision: 106eb29316ccc119d56becef3eba1d23dd107cae
  sha256: 2e7037fa1417450be9ebf7648eb2f2181dfcddf44dc8b99436f199bb9ea8a18b
status: reviewed
---
# 分布式深度学习

*分布式训练把计算分布到多块 GPU 和多台机器上，用于训练单个设备无法容纳或速度过慢的模型。本文件涵盖混合精度、数据并行、模型并行、流水线并行、ZeRO、FSDP、张量并行，以及 all-reduce 等通信原语，它们是大规模训练 LLM 的基础。

**编者注：**原文导语列出 ZeRO 和 FSDP，但正文没有展开介绍。*

- 在单个 GPU 上训练大型神经网络最终会遇到瓶颈：模型可能无法装入内存，或者训练可能需要数月。分布式训练将工作分布到多个设备（GPU、TPU 或整台机器）上，从而更快地训练更大的模型。本文件涵盖了实现这一点的技术。

- 为了理解分布为何重要，先看训练的**计算成本**。一个具有 $d_{\text{in}}$ 个输入和 $d_{\text{out}}$ 个输出的全连接层，在处理包含 $B$ 个样本的批量时，大约需要 $2 \cdot B \cdot d_{\text{in}} \cdot d_{\text{out}}$ FLOPs（浮点运算）。**编者注：**每个输出元素需要沿输入维度做约 $d_{\text{in}}$ 次乘加，不是仅做一次乘法和加法；这里按一次乘法和一次加法合计 2 FLOPs 近似计数。反向传播的成本约为前向传播的两倍（分别计算关于输入和权重的梯度），因此全连接层的一次训练步骤约需 $6 \cdot B \cdot d_{\text{in}} \cdot d_{\text{out}}$ FLOPs。

- 对于隐藏维度为 $d$ 的 Transformer 层，自注意力块包含四个投影（Q、K、V 和输出），每个投影的计算量为 $O(B \cdot n \cdot d^2)$ FLOPs（其中 $n$ 是序列长度），此外还要计算复杂度为 $O(B \cdot n^2 \cdot d)$ 的注意力矩阵。前馈块包含两个稠密层，通常先扩展到 $4d$ 再缩回去，计算量为 $O(B \cdot n \cdot 8d^2)$。每层总计算量约为 $O(B \cdot n \cdot 12d^2 + B \cdot n^2 \cdot d)$。乘以层数后，就能看出训练 GPT 规模模型为何需要数千 GPU 小时。

- **内存墙**通常是更严格的限制。在训练过程中，GPU 内存必须同时容纳以下四项内容：

![训练内存构成的堆叠柱状图：参数、梯度、优化器状态和激活值](../images/training_memory_breakdown.svg)


- **参数**：模型权重。一个 70 亿参数的模型使用 FP32（每个参数 4 字节）时，仅权重就需要 28 GB。
- **梯度**：与参数大小相同，另需 28 GB。
- **优化器状态**：Adam 维护两个额外缓冲区（一阶矩和二阶矩估计），每个缓冲区与参数同样大小。即使模型使用低精度，这些状态仍以 FP32 保存以保证数值稳定。对于这个 7B 模型，这部分约为 $2 \times 28 = 56$ GB。
- **激活值**：前向传播期间保存、供反向传播使用的中间值。其大小取决于批量大小、序列长度和模型宽度；它通常是最大的组成部分，并随批量大小线性增长。

- 对于 7B 模型，使用 FP32 Adam 时，参数 28 GB + 梯度 28 GB + 优化器状态 56 GB = 112 GB，还没有计算激活值。单块 80 GB 的 A100 GPU 无法容纳这些内容，这正是分布式策略不可或缺的原因。

- **混合精度训练**是第一道防线。前向和反向传播可使用 FP16 或 BF16（16 位），同时按实现保留 FP32 权重用于优化器更新。**编者注：**具体存储精度取决于实现；使用低精度算子并不表示参数、梯度和所有中间值都按低精度存储。后文“梯度内存减半”只在实际保存低精度梯度时成立，不能从混合精度一词直接推得，也不能忽略额外主副本的开销。

- **FP16** 具有较高精度（10 位尾数），但取值范围有限，可能导致溢出或下溢。**损失缩放**（在反向传播前将损失乘以较大因子，再将梯度除以同一因子）可以缓解这一问题。

- **BF16**（脑浮点数）的指数范围与 FP32（8 位指数）相同，但精度较低（7 位尾数）。它几乎不会溢出，也很少需要损失缩放，因此使用起来更简单。BF16 是现代 Transformer 训练的默认格式。

- 混合精度大约将激活值和梯度的内存占用减少一半（它们是前向/反向传播期间的主要开销），同时将优化器状态保持为 FP32 以确保数值稳定性。

- **FP8 混合精度训练**进一步使用 8 位浮点数保存激活和权重，常见 E4M3 格式包含 4 位指数和 3 位尾数。在支持的硬件上，相比 BF16 可获得约两倍张量核心吞吐并减少约一半相应数据的带宽需求。位数较少时，朴素逐张量缩放可能让离群激活导致较小值下溢为零。现代训练采用细粒度**分块缩放**，例如 DeepSeek-V3 的 $1 \times 128$ 激活块与 $128 \times 128$ 权重块；**微缩放格式（MXFP8）**则为每个小块携带共享缩放因子，矩阵乘积在 FP32 中累加。**编者注：**这些是格式和硬件条件下的局部吞吐与存储比较，不是端到端训练必然提速两倍，也不意味着全部训练状态都使用 FP8。

- **数据并行**是最简单的分布式策略。把完整模型复制到 $N$ 块 GPU 上，将每个 mini-batch 分成 $N$ 个等大分片并分发给各 GPU。每块 GPU 独立处理自己的分片并完成前向、反向传播，然后通过 all-reduce 在所有 GPU 间平均梯度，再更新本地模型副本。

- 从模型角度看，这等价于使用大小为原来 $N$ 倍的 mini-batch 训练。若每块 GPU 处理大小为 $B$ 的批次，有效批量大小就是 $N \cdot B$。

![并排比较：数据并行复制模型并拆分数据，模型并行拆分模型并共享数据](../images/data_model_parallelism.svg)


- 梯度平均可以同步或异步进行。**同步 SGD** 等待所有 GPU 完成后再平均梯度。**编者注：**与单设备大批量梯度的等价，需要相同参数、可按样本相加的损失和正确的平均权重；分片大小不等时，应按样本数加权。局部 BatchNorm 等依赖批内统计的运算会改变结果，浮点归约顺序也可能造成数值差异。缺点是速度最慢的 GPU（“拖后腿者”）会让所有设备等待。

- **异步 SGD** 允许每块 GPU 无需等待，独立更新共享参数服务器。这消除了“拖后腿”问题，但会引入“陈旧梯度”：GPU 可能基于略微过时的参数计算梯度。陈旧梯度会增加噪声并减慢收敛。实践中更常用通信高效的同步 SGD。

- **梯度累积**是一种软件技巧，用于在有限硬件上模拟更大的批量大小。不再每个 mini-batch 更新一次，而是在参数不变时运行多次前向/反向传播并累积梯度，然后更新一次。内存中可只保留一个 mini-batch 的激活值。**编者注：**需按总样本数正确归一化累积梯度；等大微批次的平均损失通常还需除以累积次数。BatchNorm 等依赖批内统计的层，以及更新或裁剪的时机，都可能使结果不同于一次完整大批量。

- 当模型本身太大、单个 GPU 无法容纳时，需要使用**模型并行**。主要有两种形式。

- **张量并行**将单个层拆分到多块 GPU 上。一个大型矩阵乘法 $Y = XW$ 可以按列分割：将 $W$ 划分为 $[W_1, W_2]$，分别放在两块 GPU 上；然后在两块 GPU 上并行计算 $Y_1 = XW_1$ 和 $Y_2 = XW_2$，最后将结果拼接起来。这适用于注意力投影和前馈层。它需要 GPU 之间的高速通信（通常在节点内使用 NVLink），因为每层都必须合并局部结果。

- **流水线并行**将不同层分配给不同 GPU。GPU 0 运行第 1–4 层，GPU 1 运行第 5–8 层，依此类推。数据像装配线一样通过流水线。朴素方法会产生“流水线气泡”：GPU 0 处理微批次 1 的前向传播时，GPU 1–3 处于空闲状态。**微批处理**将 mini-batch 切分成更小的微批次，并依次送入流水线，从而大部分时间都能让所有 GPU 保持忙碌。

- **零气泡流水线并行（Zero-Bubble）**（Qi 等，2024）通过重新调度使流水线利用率接近 100%，同时保留精确同步训练语义。每层反向传播可拆成两部分：上一阶段急需的输入梯度计算 $B$，以及只需在优化器更新前完成的权重梯度计算 $W$。优先安排 $B$，再把 $W$ 填入空闲间隙，可消除大部分流水线气泡；实际利用率仍受调度、内存和通信约束。

- **上下文并行**针对超长序列：即使权重能放入单张 GPU，数十万至数百万词元的激活和注意力分数仍可能溢出显存。它不切分权重或层，而是沿序列维度划分设备。**环形注意力（Ring Attention）**（Liu 等，2023）把 GPU 组织为逻辑环，每个设备计算本地查询片段的分块注意力，同时沿环传递键和值块，重叠通信与计算。

- **混合并行**将这些轴组合成多维布局，常称为三维至五维并行。前沿集群可在节点内通过 NVLink 使用张量并行，跨节点采用流水线和上下文并行，为稀疏 MoE 使用专家并行，并通过 ZeRO 或 FSDP 等分片数据并行，在数据并行进程间划分优化器状态、梯度和权重，而非全部复制。相关 GPU 内核与分布式系统编排分别见第 19 章和第 21 章。

- 分布式训练的效率很大程度上取决于**通信**。关键操作是 **all-reduce（全归约）**：给定 $N$ 块 GPU 上各自的值，计算总和（或平均值），再把结果分发给所有 GPU。

- 朴素的 all-reduce 会将所有数据发送到一块 GPU，在那里求和后再广播回来。其通信量为 $O(N)$，并会在根节点形成瓶颈。

- **环形 all-reduce（全归约）**效率更高。将 $N$ 块 GPU 排成环，每块 GPU 把数据分成 $N$ 个分片。在 $N - 1$ 个步骤中，每块 GPU 向一个邻居发送一个分片，同时从另一个邻居接收一个分片，并累加部分和。再经过 $N - 1$ 个步骤，完整总和会传播到所有 GPU。每块 GPU 的发送量为原始数据大小的 $2(N-1)/N$ 倍，接收量相同，随着 $N$ 增大各趋近于 $2$ 倍。**编者注：**这里计的是单个设备单向的数据量；发送与接收合计时还要加倍。该值有界不等于通信时间与设备数无关：共有 $2(N-1)$ 个阶段，还受启动延迟、拓扑和带宽限制。

![四块 GPU 排成环形，每块 GPU 将梯度分片传给邻居，直到所有 GPU 都拥有完整总和](../images/ring_allreduce.svg)


- **参数服务器**是一种替代架构，其中专用服务器节点保存模型参数。工作节点计算梯度并将其发送到服务器；服务器更新参数后再发回。这更简单，但可能在服务器处形成通信瓶颈。

- **NCCL**（NVIDIA 集合通信库）是 GPU 到 GPU 通信的标准库。它为 all-reduce、all-gather、broadcast 及其他集合通信操作提供优化实现，并自动根据网络拓扑选择最佳算法。

- **缩放定律**描述模型性能如何随计算量、数据量和模型规模提升。Kaplan 等人（2020）的原始缩放定律发现，损失会分别随参数量、数据集大小和计算预算按幂律下降：

$$L(N) \propto N^{-\alpha_N}, \quad L(D) \propto D^{-\alpha_D}, \quad L(C) \propto C^{-\alpha_C}$$
- $N$ 是参数数量，$D$ 是数据集大小，$C$ 是计算预算。

- **Chinchilla 缩放定律**（Hoffmann 等，2022）表明，大多数模型训练不足：给定计算预算时，应在比此前设想更多的数据上训练更小的模型。最佳比例约为每个参数 20 个词元；7B 模型按这个比例约需 140B 个词元。这一发现推动了“计算最优”训练。**编者注：**原文称 Llama 1 的 65B 模型使用 300B 个 token 训练，这与 LLaMA 论文报告的 1.4T 个训练词元不符（[LLaMA 论文](https://arxiv.org/abs/2302.13971)）。

- **推理最优缩放定律**（Sardana 等，2024，*Beyond Chinchilla-Optimal*）把发布后服务大量查询的总计算成本纳入考虑。当部署需求很高时，在远多于 Chinchilla 每参数约 20 个词元的数据上训练更小模型，可能降低全生命周期成本：用更多前期训练 FLOPs 换取更紧凑、推理更快的模型，有时训练比例可达每参数数百乃至数千词元。

- **测试时计算缩放定律**（Snell 等，2024）提供预训练之外的另一条轴。面对困难提示词，系统可在推理时动态增加计算，例如延长思维链、用验证器指导搜索或反复细化。针对难题选择性增加测试时计算，在研究设定中可使小模型匹敌或超过仅作一次前向推理的大模型；并非所有任务都随额外计算单调改善，更多内容见第 20 章。

- **混合专家（MoE）**是一种在不按比例增加计算量的情况下扩展模型容量的架构。每个 Transformer 层不再只有一个前馈网络，而是包含 $N$ 个专家网络（每个都是标准 FFN）。**门控网络**（路由器）检查每个词元，并将其路由到得分最高的 $K$ 个专家（通常 $K=1$ 或 $K=2$）。

![词元通过门控网络路由到选定专家，采用 Top-K 稀疏路由并对输出加权组合](../images/moe_routing.svg)


- 总参数量很大（因为有 $N$ 个专家），而每个词元只激活 $K$ 个专家。固定 $K$ 和专家规模时，增加专家总数不会按比例增加每个词元的专家计算。例如，Mixtral 8x7B 总参数约 47B，每个词元使用约 13B 参数。**编者注：**原文“每次前向传播”应区分单个词元与整个批量；不同词元可以选择不同专家，因此一批数据可能访问全部专家。路由与通信也有额外成本。

- MoE 引入了挑战。**负载均衡**：如果路由器将大多数词元发送到同一专家，其余的则会被浪费。辅助损失鼓励均匀路由。**通信**：不同的专家可能位于不同的 GPU 上，因此路由词元需要进行全对全通信，这非常昂贵。

- **专家并行（Expert Parallelism，EP）**把互不重叠的专家子集分配给不同 GPU，而共享层（例如注意力）仍复制或采用张量并行。每次前向和反向传播通过 **all-to-all** 集合通信，把词元隐藏状态发送到其所选专家所在的 GPU，再将处理结果送回原设备，从而让模型扩展到集群中的数百个专家。

- **故障恢复能力**在训练持续数周或数月、使用数千块 GPU 时至关重要。如果单个 GPU 发生故障，你不会希望丢失全部进度。**检查点机制**会定期将模型权重、优化器状态和训练状态（学习率、步数、数据位置）保存到磁盘。发生故障时，可以从最近的检查点重新开始。

- **梯度检查点**（也称为激活重计算）是一种内存优化，而不是故障恢复机制。前向传播时，不保存供反向传播使用的全部激活值，而只保存某些检查点处的激活值；反向传播时，再根据检查点重新计算缺失的激活值。这是在计算和内存之间做权衡：训练计算量通常约增加 33%，但可将激活内存减少一个 $\sqrt{L}$ 的因子（其中 $L$ 是层数）。**编者注：**原文称增加的是“前向传播成本”；实际额外计算来自反向传播时重算激活。若完整前向成本为 1、反向约为 2，再多做约一次前向，则训练总计算量由 3 变为 4，约增加 33%。这与激活内存按 $\sqrt{L}$ 缩减都依赖分段和存储策略，不是任意网络或检查点配置的固定收益。

- 综合来看，训练前沿模型需要结合多种技术：BF16 混合精度；使用环形 all-reduce 的数千块 GPU 数据并行；节点内张量并行；跨节点流水线并行；用于节省内存的梯度检查点；用于提高参数效率的 MoE；以及用于故障恢复的定期检查点。系统工程与算法设计同样具有挑战性。

- 概述分布式训练工具：

| 技术 | 作用 | 代价 |
|---|---|---|
| 混合精度（BF16） | 减少激活和梯度的内存占用 | 轻微数值差异 |
| FP8 微缩放（MXFP8） | 带分块缩放的 8 位矩阵乘法 | 需要细粒度缩放以维持稳定 |
| 数据并行 | 在 GPU 间扩展批量大小 | 梯度同步通信开销 |
| 张量并行 | 将层拆分到多块 GPU | 需要高速互连 |
| 流水线并行 | 将模型阶段拆分到多块 GPU | 流水线气泡（计算浪费） |
| 零气泡流水线并行 | 分离输入梯度和权重梯度计算 | 更复杂的调度 |
| 上下文并行（环形） | 沿序列维度分片超长上下文 | 键和值块的环形通信 |
| 专家并行（EP） | 将 MoE 专家分片到多块 GPU | all-to-all 词元分发开销 |
| 梯度累积 | 模拟大批量训练 | 更慢，需要多次前向和反向传播 |
| 梯度检查点 | 减少激活内存 | 计算量增加约 33% |
| 环形 all-reduce | 高效平均梯度 | 大模型受带宽限制 |
| MoE | 以相近 FLOPs 提供更大容量 | 负载均衡和路由复杂度 |
| 缩放定律 | 指导计算资源分配 | 属于经验规律，不一定适用于所有规模 |

## 编程任务（使用 CoLab 或笔记本）

1. 计算 Transformer 层的 FLOPs 和内存需求。给定隐藏维度 $d$、序列长度 $n$、批量大小 $B$ 和层数，估计总训练成本。

**编者注：**原文代码中的注意力权重内存估算 `attn_mem = B * n * n * dtype_bytes` 没有计入注意力头数，因此会低估多头注意力的内存；该写法只能视作单头近似。
**PyTorch**

```python
import torch

def transformer_layer_flops(d, n, B):
    """Approximate FLOPs for one transformer layer forward pass."""
    qkv_flops = 3 * 2 * B * n * d * d
    attn_flops = 2 * 2 * B * n * n * d
    out_flops = 2 * B * n * d * d
    ffn_flops = 2 * 2 * B * n * d * 4 * d
    return qkv_flops + attn_flops + out_flops + ffn_flops

def transformer_layer_memory(d, n, B, dtype_bytes=2):
    """Approximate activation memory (bytes) for one layer."""
    qkv_mem = 3 * B * n * d * dtype_bytes
    attn_mem = B * n * n * dtype_bytes
    ffn_mem = B * n * 4 * d * dtype_bytes
    return qkv_mem + attn_mem + ffn_mem

# Example: GPT-2 scale
d, n, B, L = 1024, 1024, 8, 24
fwd_flops = transformer_layer_flops(d, n, B)
total_flops = 3 * L * fwd_flops  # 3x for forward + backward
act_mem = L * transformer_layer_memory(d, n, B)
param_count = L * (12 * d * d + 13 * d)  # approximate

# Cross-check exact parameter count on a PyTorch TransformerEncoderLayer
layer = torch.nn.TransformerEncoderLayer(d_model=d, nhead=16, dim_feedforward=4 * d)
exact_params = L * sum(p.numel() for p in layer.parameters())

print(f"Model: d={d}, n={n}, B={B}, L={L}")
print(f"Parameters: {param_count / 1e6:.0f}M (exact layer params: {exact_params / 1e6:.1f}M)")
print(f"FLOPs per step: {total_flops / 1e12:.2f} TFLOPs")
print(f"Activation memory: {act_mem / 1e9:.2f} GB (BF16)")
print(f"Parameter memory (FP32): {param_count * 4 / 1e9:.2f} GB")
print(f"Adam optimizer memory: {param_count * 8 / 1e9:.2f} GB")
print(f"Total training memory: {(param_count * 16 + act_mem) / 1e9:.2f} GB")
```

**JAX**

```python
import jax.numpy as jnp

def transformer_layer_flops(d, n, B):
    """Approximate FLOPs for one transformer layer forward pass."""
    # QKV projections: 3 * (B * n * d * d) * 2 (multiply-add)
    qkv_flops = 3 * 2 * B * n * d * d
    # Attention: (B * n * n * d) * 2 for QK^T, (B * n * n * d) * 2 for attn*V
    attn_flops = 2 * 2 * B * n * n * d
    # Output projection: (B * n * d * d) * 2
    out_flops = 2 * B * n * d * d
    # FFN: two layers, d->4d and 4d->d: 2 * (B * n * d * 4d) * 2
    ffn_flops = 2 * 2 * B * n * d * 4 * d
    return qkv_flops + attn_flops + out_flops + ffn_flops

def transformer_layer_memory(d, n, B, dtype_bytes=2):
    """Approximate activation memory (bytes) for one layer."""
    # QKV: 3 * B * n * d
    qkv_mem = 3 * B * n * d * dtype_bytes
    # Attention weights: B * heads * n * n (approx B * n * n * sizeof)
    attn_mem = B * n * n * dtype_bytes
    # FFN intermediate: B * n * 4d
    ffn_mem = B * n * 4 * d * dtype_bytes
    return qkv_mem + attn_mem + ffn_mem

# Example: GPT-2 scale
d, n, B, L = 1024, 1024, 8, 24
fwd_flops = transformer_layer_flops(d, n, B)
total_flops = 3 * L * fwd_flops  # 3x for forward + backward
act_mem = L * transformer_layer_memory(d, n, B)
param_count = L * (12 * d * d + 13 * d)  # approximate

print(f"Model: d={d}, n={n}, B={B}, L={L}")
print(f"Parameters: {param_count / 1e6:.0f}M")
print(f"FLOPs per step: {total_flops / 1e12:.2f} TFLOPs")
print(f"Activation memory: {act_mem / 1e9:.2f} GB (BF16)")
print(f"Parameter memory (FP32): {param_count * 4 / 1e9:.2f} GB")
print(f"Adam optimizer memory: {param_count * 8 / 1e9:.2f} GB")
print(f"Total training memory: {(param_count * 16 + act_mem) / 1e9:.2f} GB")
```

2. 模拟数据并行训练。将数据集拆分到多个“虚拟 GPU”上，独立计算梯度并求平均，然后验证结果与单 GPU 训练相匹配。**编者注：**这只是单进程内对等大分片求平均，没有启动多设备或实际 all-reduce；代码也不保证运行在 GPU。JAX 版本生成特征和噪声时复用同一随机键，不应视作两次独立随机抽样。
**PyTorch**

```python
import torch
from torch.func import grad

# Simple linear model: y = Xw
torch.manual_seed(0)
X = torch.randn(64, 4)
w_true = torch.tensor([1.0, -2.0, 3.0, 0.5])
y = X @ w_true + 0.1 * torch.randn(64)

def loss_fn(w, X, y):
    return torch.mean((X @ w - y) ** 2)

grad_fn = grad(loss_fn)

# Single GPU: full batch gradient
w = torch.zeros(4)
grad_single = grad_fn(w, X, y)

# Data parallel: split across 4 "GPUs"
n_gpus = 4
X_chunks = torch.chunk(X, n_gpus)
y_chunks = torch.chunk(y, n_gpus)
grads = [grad_fn(w, xc, yc) for xc, yc in zip(X_chunks, y_chunks)]

# All-reduce: average gradients
grad_parallel = torch.mean(torch.stack(grads), dim=0)

print("Single-GPU gradient:", grad_single)
print("Data-parallel gradient (avg):", grad_parallel)
print(f"Match: {torch.allclose(grad_single, grad_parallel, atol=1e-5)}")

# Train both and compare
w_single, w_parallel = torch.zeros(4), torch.zeros(4)
lr = 0.1
for _ in range(100):
    w_single = w_single - lr * grad_fn(w_single, X, y)
    grads = [grad_fn(w_parallel, xc, yc) for xc, yc in zip(X_chunks, y_chunks)]
    avg_grad = torch.mean(torch.stack(grads), dim=0)
    w_parallel = w_parallel - lr * avg_grad

print("\nAfter 100 steps:")
print(f"Single-GPU weights: {w_single}")
print(f"Data-parallel weights: {w_parallel}")
print(f"Max difference: {torch.max(torch.abs(w_single - w_parallel)):.2e}")
```

**JAX**

```python
import jax
import jax.numpy as jnp

# Simple linear model: y = wx + b
key = jax.random.PRNGKey(0)
X = jax.random.normal(key, (64, 4))
w_true = jnp.array([1.0, -2.0, 3.0, 0.5])
y = X @ w_true + 0.1 * jax.random.normal(key, (64,))

def loss_fn(w, X, y):
    return jnp.mean((X @ w - y) ** 2)

grad_fn = jax.grad(loss_fn)

# Single GPU: full batch gradient
w = jnp.zeros(4)
grad_single = grad_fn(w, X, y)

# Data parallel: split across 4 "GPUs"
n_gpus = 4
chunk_size = len(X) // n_gpus
grads = []
for i in range(n_gpus):
    X_chunk = X[i*chunk_size:(i+1)*chunk_size]
    y_chunk = y[i*chunk_size:(i+1)*chunk_size]
    grads.append(grad_fn(w, X_chunk, y_chunk))

# All-reduce: average gradients
grad_parallel = jnp.mean(jnp.stack(grads), axis=0)

print("Single-GPU gradient:", grad_single)
print("Data-parallel gradient (avg):", grad_parallel)
print(f"Match: {jnp.allclose(grad_single, grad_parallel, atol=1e-5)}")

# Train both and compare
w_single, w_parallel = jnp.zeros(4), jnp.zeros(4)
lr = 0.1
for step in range(100):
    w_single = w_single - lr * grad_fn(w_single, X, y)

    grads = [grad_fn(w_parallel, X[i*chunk_size:(i+1)*chunk_size],
                     y[i*chunk_size:(i+1)*chunk_size]) for i in range(n_gpus)]
    avg_grad = jnp.mean(jnp.stack(grads), axis=0)
    w_parallel = w_parallel - lr * avg_grad

print(f"\nAfter 100 steps:")
print(f"Single-GPU weights: {w_single}")
print(f"Data-parallel weights: {w_parallel}")
print(f"Max difference: {jnp.max(jnp.abs(w_single - w_parallel)):.2e}")
```

3. 实现一个简单的混合专家层。创建一个门控网络，将词元路由到前 $K$ 个专家，并组合它们的输出。**编者注：**两种实现均先对全部输入计算全部专家，再收集 Top-K 输出，只演示加权选择语义，没有实现稀疏计算或专家并行。输出中的 `Expert usage` 是平均门控概率，不是 Top-K 实际调用次数或负载统计。
**PyTorch**

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

class Expert(nn.Module):
    """Simple 2-layer FFN expert."""
    def __init__(self, d_model, d_ff):
        super().__init__()
        self.fc1 = nn.Linear(d_model, d_ff)
        self.fc2 = nn.Linear(d_ff, d_model)

    def forward(self, x):
        return self.fc2(F.relu(self.fc1(x)))

class MoELayer(nn.Module):
    def __init__(self, d_model, d_ff, n_experts, top_k=2):
        super().__init__()
        self.top_k = top_k
        self.gate = nn.Linear(d_model, n_experts, bias=False)
        self.experts = nn.ModuleList([Expert(d_model, d_ff) for _ in range(n_experts)])

    def forward(self, x):
        gate_probs = F.softmax(self.gate(x), dim=-1)  # (batch, n_experts)

        # Top-K selection and renormalisation
        top_k_probs, top_k_indices = torch.topk(gate_probs, k=self.top_k, dim=-1)
        top_k_probs = top_k_probs / top_k_probs.sum(dim=-1, keepdim=True)

        # Compute expert outputs and gather top-K
        expert_outputs = torch.stack([e(x) for e in self.experts], dim=1)  # (B, E, D)
        gather_idx = top_k_indices.unsqueeze(-1).expand(-1, -1, x.shape[-1])
        selected = torch.gather(expert_outputs, dim=1, index=gather_idx)  # (B, K, D)
        output = torch.sum(selected * top_k_probs.unsqueeze(-1), dim=1)
        return output, gate_probs

# Setup
torch.manual_seed(42)
batch, d_model, d_ff, n_experts = 8, 16, 32, 4
moe = MoELayer(d_model, d_ff, n_experts, top_k=2)
x = torch.randn(batch, d_model)

with torch.no_grad():
    output, gate_probs = moe(x)

print(f"Input shape:  {tuple(x.shape)}")
print(f"Output shape: {tuple(output.shape)}")
print(f"Gate probabilities (first sample): {gate_probs[0]}")
print("Expert usage (avg across batch):")
for i in range(n_experts):
    print(f"  Expert {i}: {gate_probs[:, i].mean():.3f}")
```

**JAX**

```python
import jax
import jax.numpy as jnp

def expert_fn(x, W1, b1, W2, b2):
    """Simple 2-layer FFN expert."""
    h = jnp.maximum(0, x @ W1 + b1)  # ReLU
    return h @ W2 + b2

def moe_layer(x, gate_W, experts_params, top_k=2):
    """
    MoE forward pass.
    x: (batch, d_model)
    gate_W: (d_model, n_experts)
    experts_params: list of (W1, b1, W2, b2) per expert
    """
    n_experts = len(experts_params)

    # Gating: compute routing scores
    gate_logits = x @ gate_W  # (batch, n_experts)
    gate_probs = jax.nn.softmax(gate_logits, axis=-1)

    # Top-K selection
    top_k_indices = jnp.argsort(-gate_probs, axis=-1)[:, :top_k]
    top_k_probs = jnp.take_along_axis(gate_probs, top_k_indices, axis=-1)
    # Renormalise
    top_k_probs = top_k_probs / jnp.sum(top_k_probs, axis=-1, keepdims=True)

    # Compute expert outputs (simplified: run all experts, mask later)
    expert_outputs = jnp.stack([
        expert_fn(x, *experts_params[i]) for i in range(n_experts)
    ], axis=1)  # (batch, n_experts, d_model)

    # Gather top-K expert outputs and weight them
    batch_idx = jnp.arange(x.shape[0])[:, None]
    selected_outputs = expert_outputs[batch_idx, top_k_indices]  # (batch, top_k, d_model)
    output = jnp.sum(selected_outputs * top_k_probs[:, :, None], axis=1)

    return output, gate_probs

# Setup
key = jax.random.PRNGKey(42)
batch, d_model, d_ff, n_experts = 8, 16, 32, 4

# Initialise experts
experts_params = []
for i in range(n_experts):
    k1, k2, key = jax.random.split(key, 3)[0], jax.random.split(key, 3)[1], jax.random.split(key, 3)[2]
    experts_params.append((
        jax.random.normal(k1, (d_model, d_ff)) * 0.1,
        jnp.zeros(d_ff),
        jax.random.normal(k2, (d_ff, d_model)) * 0.1,
        jnp.zeros(d_model),
    ))

key, subkey = jax.random.split(key)
gate_W = jax.random.normal(subkey, (d_model, n_experts)) * 0.1
x = jax.random.normal(key, (batch, d_model))

output, gate_probs = moe_layer(x, gate_W, experts_params, top_k=2)

print(f"Input shape: {x.shape}")
print(f"Output shape: {output.shape}")
print(f"Gate probabilities (first sample): {gate_probs[0]}")
print(f"Expert usage (avg across batch):")
for i in range(n_experts):
    usage = jnp.mean(gate_probs[:, i])
    print(f"  Expert {i}: {usage:.3f}")
```

> 非 Python 实现不在本地学习路径中维护；可在[上游原文的 Jacobi（Rust）示例](https://github.com/HenryNdubuaku/intelligent-systems-compendium/blob/main/chapter%2006%20-%20machine%20learning/05.%20distributed%20deep%20learning.md)中追溯。
