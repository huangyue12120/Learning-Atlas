---
kind: theory-translation
source:
  repository: maths-cs-ai-compendium
  path: chapter 19 - CUDA and GPU programming/03. triton, TPUs and pallax.md
  branch: main
  revision: 106eb29316ccc119d56becef3eba1d23dd107cae
  sha256: 5a2b1bed8c372d861ebb51ee61a9ce6c359fba8ce2edae6b6baef288a21cf60a
status: reviewed
---
# Triton、TPU 与 Pallas

*CUDA C 功能强大但较为冗长。Triton 与较新的 tile 内核 DSL 减少了样板代码；TPU 和 JAX Pallas 则提供专用芯片上的编译路径。本文介绍现代 GPU 内核 DSL、Flash Attention、Google TPU 代际，以及带 Mosaic 的 JAX Pallas。Vulkan、Metal/MLX、ROCm/HIP 与跨平台计算见本章第 04 篇。*

- 上一篇介绍了 CUDA C GPU 编程。本文沿抽象层次向上一步：Triton 用 Python 减少编写内核的样板代码。**编者注：**原文以工作量和性能比例说明取舍，本文表格中的相关百分比也是经验估计，不是跨内核或硬件的保证。TPU 与 Vulkan 则为特定用例提供了其他硬件目标。

## Triton：GPU 内核的 Python

- **Triton**（OpenAI）是一种基于 Python 的 GPU 内核编程语言。不同于 CUDA 中逐个考虑线程，你在 Triton 中围绕数据**块**思考。Triton 编译器会自动处理线程映射、合并内存访问、共享内存管理和许多优化。

- **Triton 的意义**：CUDA C 要求开发者深入理解 warp 调度、共享内存 bank 冲突、寄存器压力和合并访问模式。Triton 抽象掉其中大部分细节，让熟悉 Python 但不熟悉系统编程的机器学习研究者也能开发 GPU 内核。

### 你第一个 Triton 内核

```python
import triton
import triton.language as tl
import torch

@triton.jit
def add_kernel(
    x_ptr, y_ptr, output_ptr,
    n_elements,
    BLOCK_SIZE: tl.constexpr,  # compile-time constant
):
    # Each program instance processes one block of BLOCK_SIZE elements
    pid = tl.program_id(axis=0)  # which block am I?
    block_start = pid * BLOCK_SIZE

    # Offsets for this block
    offsets = block_start + tl.arange(0, BLOCK_SIZE)

    # Mask to handle the case where n_elements is not a multiple of BLOCK_SIZE
    mask = offsets < n_elements

    # Load data (masked: out-of-bounds reads return 0)
    x = tl.load(x_ptr + offsets, mask=mask)
    y = tl.load(y_ptr + offsets, mask=mask)

    # Compute
    output = x + y

    # Store result
    tl.store(output_ptr + offsets, output, mask=mask)


def add(x: torch.Tensor, y: torch.Tensor) -> torch.Tensor:
    output = torch.empty_like(x)
    n_elements = output.numel()

    # Launch: one program per block
    grid = lambda meta: (triton.cdiv(n_elements, meta['BLOCK_SIZE']),)
    add_kernel[grid](x, y, output, n_elements, BLOCK_SIZE=1024)

    return output


# Usage
x = torch.randn(1000000, device='cuda')
y = torch.randn(1000000, device='cuda')
z = add(x, y)
```

- **与 CUDA 的关键区别**:
    - 没有显式线程管理。你思考的是 **块** (程序)，而不是线程。
    - `tl.arange(0, BLOCK_SIZE)` 创建一个偏移量向量，用于整个块。该向量上的所有操作都会自动向量化。
    - `mask` 处理边界条件（类似 AVX-512 掩码寄存器；编者注：原文此处标为第 01 篇，实际 x86 专题已迁至第 16 章第 07 篇），无需单独的标量清理循环。
    - `tl.load` 和 `tl.store` 会自动处理合并访问。
    - `@triton.jit` 在首次调用时把函数编译为 PTX（GPU 汇编），然后缓存编译后的内核。

### Triton Softmax 内核

- Softmax 是很好的 Triton 示例，因为它需要多次遍历数据（求最大值、相减、取指数、求和、相除），而在这些遍历之间把数据保留在 SRAM（共享内存）中会带来明显收益：

```python
@triton.jit
def softmax_kernel(
    output_ptr, input_ptr, input_row_stride, output_row_stride, n_cols,
    BLOCK_SIZE: tl.constexpr,
):
    # Each program handles one row
    row_idx = tl.program_id(0)
    row_start = input_ptr + row_idx * input_row_stride

    # Load the row
    col_offsets = tl.arange(0, BLOCK_SIZE)
    mask = col_offsets < n_cols
    row = tl.load(row_start + col_offsets, mask=mask, other=-float('inf'))

    # Softmax: max for numerical stability, then exp, then normalise
    row_max = tl.max(row, axis=0)
    numerator = tl.exp(row - row_max)
    denominator = tl.sum(numerator, axis=0)
    softmax_output = numerator / denominator

    # Store result
    output_start = output_ptr + row_idx * output_row_stride
    tl.store(output_start + col_offsets, softmax_output, mask=mask)
```

- 在 PyTorch 中，`F.softmax(x, dim=-1)` 会启动 3 个独立内核（求最大值、取指数并求和、相除），每个内核都要读写全局内存。Triton 版本在一个内核中完成全部操作，把数据保留在寄存器/SRAM 中。正是这种**内核融合**，使自定义 Triton 内核可能比 PyTorch 内置操作快 2–4 倍。

> **编者注：** 这是源文用于说明融合收益的比较口径；不能把 `F.softmax` 固定理解为三次内核启动。实际实现可能已融合，性能差异需在指定版本、形状、数据类型和硬件上测量。前面加法示例的注释称掩码越界加载返回 0，但 `tl.load` 未指定 `other=0`；无效位置的返回值不应被使用，本例依靠写入掩码避免写出这些位置。

### Triton 自动调优

> 编者注：下列自动调优片段是上游占位伪代码，签名与函数体中的 `...` 需要补齐，不能直接执行。

- Triton 支持**自动调优**：尝试多个配置并选择最快的配置：

```python
@triton.autotune(
    configs=[
        triton.Config({'BLOCK_SIZE_M': 128, 'BLOCK_SIZE_N': 128, 'BLOCK_SIZE_K': 32}),
        triton.Config({'BLOCK_SIZE_M': 64, 'BLOCK_SIZE_N': 256, 'BLOCK_SIZE_K': 32}),
        triton.Config({'BLOCK_SIZE_M': 256, 'BLOCK_SIZE_N': 64, 'BLOCK_SIZE_K': 64}),
    ],
    key=['M', 'N', 'K'],  # re-tune when these change
)
@triton.jit
def matmul_kernel(a_ptr, b_ptr, c_ptr, M, N, K, ...):
    ...
```

- Triton 会在实际硬件上对每个配置做基准测试并选择最快者。最佳分块大小取决于 GPU 架构、矩阵维度和内存布局；自动调优无需人工逐项实验即可找到它们。

### Triton vs CUDA：何时使用哪种

| | Triton | CUDA C |
|--|--------|--------|
| 语言 | Python | C/C++ |
| 抽象级别 | 块级 | 线程级 |
| 开发速度 | 快 (每个内核 10-50 行) | 慢 (100-500 行) |
| 性能上限 | ~80-95% 的手动调优 CUDA | 100% (完全硬件控制) |
| 共享内存 | 自动 | 手动 |
| 合并访问 | 自动 | 手动 |
| warp 级原语 | 有限 | 完整（shuffle、vote 等） |
| 硬件支持 | NVIDIA 与 AMD ROCm | 仅 NVIDIA |

- **使用 Triton** 用于：融合内核、自定义注意力模式、激活函数、大多数 ML 研究内核需求。
- **使用 CUDA C** 的场景：追求最高性能（最后 5%–20%）、需要 warp 级原语、存在复杂的数据依赖并行性，或 Triton 无法表达所需模式。

### 现代 GPU 内核 DSL 生态

- Python Triton 易写，原始 CUTLASS/CUDA C++ 控制细但复杂；面向 tile 的 DSL 尝试填补二者之间的工程空隙。
- **Triton 3**引入 TMA 描述符加载（如 `tl.make_tensor_descriptor`）、编译器驱动的 warp 专门化、多阶段流水线，以及 Gluon、Meta TLX 等较低层控制路径；AMD ROCm 后端支持 Instinct 上的 wave 流水线。这里是冻结原文的功能概览，具体接口依版本而定。
- Stanford 的 **ThunderKittens** 是嵌入 C++ 的轻量 tile DSL，从 $16\times16$ 寄存器/共享内存块出发，用 `load`、`mma`、`exp`、`store` 等原语映射 Tensor Core、TMA 和 warp-group 流水线，减少 PTX 与模板样板。
- **CuTe DSL 和 TileLang**把更显式的硬件控制带进 Python。
- NVIDIA **CuTe DSL**在 Python 中暴露布局代数、TMA、共享内存 swizzle、Blackwell `tcgen05` 和 TMEM，减少 C++ 编译负担。
- **TileLang**允许显式声明共享内存缓冲区和软件流水线阶段，由编译器推断布局、线程映射与重排，适用于 MLA 等复杂注意力。性能仍须在具体内核与设备上测量。

## 案例研究：Flash Attention

- **Flash Attention** (Dao et al., 2022) 是最近机器学习中最具影响力的自定义内核。它使用 $O(n)$ 的内存计算注意力，而不是 $O(n^2)$，从而使序列长度大大增加。

- **问题**: 标准注意力计算 $\text{softmax}(QK^T / \sqrt{d}) \cdot V$。其中，$QK^T$ 矩阵是 $n \times n$，其中 $n$ 是序列长度。当 $n = 128K$ 时，该矩阵为 $128K \times 128K \times 4$ 字节 = 64 GB。它无法放入 GPU 内存中。

- **洞见**：不必实体化完整的 $n \times n$ 矩阵。可以按**分块（tile）**计算：加载一个 $Q$ 块和一个 $K$ 块，计算部分注意力分数、累积结果，再处理下一块。完整的 $n \times n$ 矩阵从未被实体化；SRAM 中每次只存在一个分块。

- **在线 softmax**: 关键在于 softmax，它需要知道整个行的最大值（为了数值稳定性）。Flash Attention 使用 **在线 softmax** 技术：维护一个滚动最大值，并在找到新的最大值时重新缩放先前计算的值。这样就可以逐步计算 softmax 了，一次一个 tile。

- 算法如下：

```
For each block of Q rows:
    For each block of K columns:
        1. Load Q_block from HBM to SRAM
        2. Load K_block from HBM to SRAM
        3. Compute S_block = Q_block @ K_block.T (in SRAM)
        4. Update running max, rescale previous results
        5. Compute exp(S_block - running_max)
        6. Update running sum and output accumulator
    Load V_block and compute final output
    Write output block back to HBM
```

- **为什么它很快**：内层循环完全在 SRAM（共享内存）中运行。只有从全局内存（HBM）加载 $Q$、$K$、$V$ 分块以及写回最终输出时才访问 HBM。数据复用系数与 SRAM 容量成正比，而 SRAM 的访问速度约为 HBM 的 100 倍。

> **编者注：** 上面的伪代码省略了关键细节：每轮处理 K 分块时，也需使用对应 V 分块更新输出累加器，并在最大值变化时重缩放；不能只在内层循环结束后加载一个 V 分块。这里保留源文示意供对照，不能直接据此实现完整算法。

- Flash Attention 同时有 Triton 和 CUDA C 实现。源文称 CUDA 版本效率约高 10%，而 Triton 版本更易阅读和修改，适合研究新的注意力变体。

## TPU 架构

- **TPU**（张量处理单元）是谷歌的自定义机器学习加速器。它在 GPU 的方法上采取了截然不同的方式：

- **脉动阵列**: TPU 的核心计算单元是一个 **矩阵乘法单元 (MXU)**，一个 128×128 或 256×256 的脉动阵列，通过流过网格中的乘加单元来计算矩阵乘法。数据从边缘进入并穿过阵列传播，每个单元执行一次乘加操作并将结果传递给下一个单元。

- GPU 会调度数千个独立线程，而脉动阵列是一条确定性的单一数据流：没有线程调度、warp 分歧或分支预测。这样的简洁结构使 MXU 执行矩阵乘法时极为节能。

- **HBM 与 TPU 代际**：现代 TPU 将脉动 MXU、高带宽内存、加速嵌入查找和稀疏任务的 **SparseCore** 与高速 ICI 互连组合。

| TPU 代际 | 定位 | 每芯片 HBM | HBM 带宽 | 每芯片峰值计算 | 最大 pod 规模 |
| --- | --- | --- | --- | --- | --- |
| v5p | 大规模训练 | 95 GiB | 2,765 GB/s | BF16 459 TFLOPS | 8,960 芯片 |
| v6e（Trillium） | 高能效训练与推理 | 32 GiB | 1,638 GB/s | BF16 918 TFLOPS | 256 芯片 |
| v7（Ironwood） | 前沿推理与大规模训练 | 192 GiB | 7,380 GB/s | BF16 2,307 TFLOPS、原生 FP8 4,614 TFLOPS | 9,216 芯片 |

- 原文用 v5p、Trillium、Ironwood 说明演进：Trillium 提高矩阵峰值与能效，Ironwood 面向推理和推理模型，大幅扩展 HBM、原生 FP8 与三维环面 Superpod。**编者注：**表中保留冻结原文的容量、带宽和规模口径，峰值、拓扑与可用配置须按具体产品核对；不能由数字直接推断端到端速度。

- **ICI（芯片间互连）**通过光交换的二维或三维环面直接连接 TPU，无须使用外部 InfiniBand 交换机。数据、张量和流水线并行（第 06、21 章）可由 XLA 编译为集体通信。

- **BFloat16**: TPU 是第一个使用 bfloat16 (第 16 章第 02 篇) 的。BF16 与 float32 具有相同的指数范围（防止训练过程中溢出），但有更小的有效数字精度。 这对机器学习来说是一个理想的权衡，因为梯度值跨度大，但不需要 23 位精度。

### 通过 JAX 和 Pallas 进行 TPU 编程

- 通过 **JAX** 和 **XLA** 对 TPU 进行编程。编写 Python/JAX 代码，`jax.jit` 将其编译为 XLA HLO，再由 XLA 编译为 TPU 指令，无须 CUDA 或 C++。下面的 PyTorch 与 JAX 对照展示同一矩阵乘法在两种框架中的写法。

```python
import torch

@torch.compile
def matmul(a, b):
    return a @ b

# Runs on CPU, GPU, or TPU (via torch_xla) depending on the device
a = torch.ones((1024, 1024))
b = torch.ones((1024, 1024))
c = matmul(a, b)
```

```python
import jax
import jax.numpy as jnp

@jax.jit
def matmul(a, b):
    return jnp.dot(a, b)

# This runs on CPU, GPU, or TPU depending on the device
a = jnp.ones((1024, 1024))
b = jnp.ones((1024, 1024))
c = matmul(a, b)
```

- **Pallas 与 Mosaic**提供 JAX 内的 tile 级内核控制，包括片上 SRAM、`BlockSpec` 和手动流水线，与 `jax.jit` 等变换配合使用。**编者注：**自动微分及融合支持取决于具体原语与后端，并非所有自定义内核都无条件支持。

```python
from jax.experimental import pallas as pl
import jax.numpy as jnp

def add_kernel(x_ref, y_ref, o_ref):
    o_ref[...] = x_ref[...] + y_ref[...]

def add_pallas(x, y):
    return pl.pallas_call(
        add_kernel,
        out_shape=jax.ShapeDtypeStruct(x.shape, x.dtype),
        grid=(x.shape[0] // 128,),
        in_specs=[pl.BlockSpec((128,), lambda i: (i,)),
                  pl.BlockSpec((128,), lambda i: (i,))],
        out_specs=pl.BlockSpec((128,), lambda i: (i,)),
    )(x, y)
```

> **编者注：**上例按 `x.shape[0] // 128` 划分网格，只覆盖完整块。一般长度需要向上取整，并用安全的填充或掩码处理末块。

- Pallas 通过 XLA 内基于 MLIR 的 **Mosaic** 编译路径降低内核。
- **Mosaic TPU**面向 TPU TensorCore、向量处理单元、SparseCore 和异步 DMA，服务于 v5p、Trillium、Ironwood 上的 FlashAttention 与 MoE 等内核。
- **Mosaic GPU**与 Pallas 的 Triton 后端并行，向 JAX/Python 暴露 Hopper/Blackwell 的 TMA、`wgmma`、warp 专门化与异步屏障。这里介绍编译路径，不把 API 或硬件支持固定为所有版本都具备。

### GPU 与 TPU

| | GPU (NVIDIA) | TPU (Google) |
|--|-------------|--------------|
| 可用性 | 任何云、本地部署 | 仅限 Google Cloud |
| 编程语言 | CUDA C, Triton, PyTorch | JAX/XLA, Pallas |
| 灵活性 | 通用计算 | 针对矩阵密集型机器学习进行了优化 |
| 峰值矩阵乘法 FLOPS | 非常高（Tensor Core） | 非常高（MXU） |
| 非矩阵乘法运算 | 好 | 较慢（使用向量单元，而非 MXU） |
| 多芯片扩展 | NVLink（8 块 GPU）、InfiniBand | ICI（数千个 TPU，集成更紧密） |
| 成本效率 | 有竞争力 | 对于大型训练来说，通常更便宜 |
| 生态系统 | 最大 (PyTorch, TensorFlow, JAX) | JAX 集中型 |

- **使用 GPU** 进行：大多数机器学习工作负载、PyTorch 研究、推理服务和具有大量非乘法计算的场景。
- **使用 TPU** 进行：大型 JAX 训练（数千个芯片）、谷歌云上的成本敏感型训练以及由矩阵乘法主导的工作负载。

## 选择合适的工具

| 工作负载 | 最佳工具 | 原因 |
|---|---|---|
| ML 训练 (PyTorch) | NVIDIA GPU + CUDA/Triton | 生态系统最大，工具链最完善 |
| ML 训练 (JAX, 大规模) | TPU 或 NVIDIA GPU | Google 规模的训练可用 TPU 控制成本，GPU 更灵活 |
| 自定义融合内核 | Triton (Python) 或 CUDA C | Triton 用于开发速度快，CUDA 用于峰值性能 |
| JAX 自定义内核 | Pallas | TPU 的唯一选择，GPU 上也能运行 |
| 跨平台推理 | Vulkan（本章第 04 篇） 或 ONNX Runtime | 覆盖多个厂商，取决于设备驱动、执行后端和算子支持 |
| 移动/边缘推理 | Metal/MLX（Apple）、Vulkan（Android） | 平台特定的加速器 |
| 浏览器推理 | WebGPU（本章第 04 篇） | 浏览器 GPU 计算的一种接口；也可按环境选用 WASM、WebGL 或 WebNN |
| 纯 CPU 推理 | ONNX Runtime + AVX/NEON | 无需 GPU，使用 SIMD（编者注：原文标为第 01 篇，ARM/x86 专题实际在第 16 章第 06–07 篇） |
| 新型硬件 | 供应商特定的 SDK | 每个加速器都有自己的工具链 |

> **编者注：**后文 JAX 练习包含全局归约，`jit` 不保证把整条运算链编译成一个内核；实际融合与内核数应查看编译器输出或 profiler。

## 编码任务（使用带 GPU 运行时的 Colab）

1. 编写并运行一个 Triton 内核，用于向量加法。将其性能与 PyTorch 自带的加法进行比较。
```python
import triton
import triton.language as tl
import torch
import time

@triton.jit
def add_kernel(x_ptr, y_ptr, out_ptr, n, BLOCK: tl.constexpr):
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n
    x = tl.load(x_ptr + offs, mask=mask)
    y = tl.load(y_ptr + offs, mask=mask)
    tl.store(out_ptr + offs, x + y, mask=mask)

n = 10_000_000
x = torch.randn(n, device='cuda')
y = torch.randn(n, device='cuda')

# Triton
out_triton = torch.empty_like(x)
grid = lambda meta: (triton.cdiv(n, meta['BLOCK']),)
add_kernel[grid](x, y, out_triton, n, BLOCK=1024)

# PyTorch
out_torch = x + y

# Verify correctness
assert torch.allclose(out_triton, out_torch, atol=1e-5)

# Benchmark
torch.cuda.synchronize()
start = time.time()
for _ in range(1000):
    add_kernel[grid](x, y, out_triton, n, BLOCK=1024)
torch.cuda.synchronize()
triton_time = (time.time() - start) / 1000

start = time.time()
for _ in range(1000):
    out_torch = x + y
torch.cuda.synchronize()
torch_time = (time.time() - start) / 1000

print(f"Triton:  {triton_time*1000:.3f} ms")
print(f"PyTorch: {torch_time*1000:.3f} ms")
print(f"Ratio:   {torch_time/triton_time:.2f}x")
```

2. 编写一个 Triton 融合内核，在一次遍历中执行乘法、加法和 ReLU。将其与三个独立的 PyTorch 操作比较。
```python
import triton
import triton.language as tl
import torch
import time

@triton.jit
def fused_mul_add_relu_kernel(x_ptr, w_ptr, b_ptr, out_ptr, n, BLOCK: tl.constexpr):
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n
    x = tl.load(x_ptr + offs, mask=mask)
    w = tl.load(w_ptr + offs, mask=mask)
    b = tl.load(b_ptr + offs, mask=mask)
    result = tl.maximum(x * w + b, 0.0)  # fused: mul + add + relu
    tl.store(out_ptr + offs, result, mask=mask)

n = 10_000_000
x = torch.randn(n, device='cuda')
w = torch.randn(n, device='cuda')
b = torch.randn(n, device='cuda')

# Fused (Triton)
out_fused = torch.empty_like(x)
grid = lambda meta: (triton.cdiv(n, meta['BLOCK']),)
fused_mul_add_relu_kernel[grid](x, w, b, out_fused, n, BLOCK=1024)

# Unfused (PyTorch)
out_unfused = torch.relu(x * w + b)

assert torch.allclose(out_fused, out_unfused, atol=1e-5)

# Benchmark
torch.cuda.synchronize()
start = time.time()
for _ in range(1000):
    fused_mul_add_relu_kernel[grid](x, w, b, out_fused, n, BLOCK=1024)
torch.cuda.synchronize()
fused_time = (time.time() - start) / 1000

start = time.time()
for _ in range(1000):
    out_unfused = torch.relu(x * w + b)
torch.cuda.synchronize()
unfused_time = (time.time() - start) / 1000

print(f"Fused (Triton):    {fused_time*1000:.3f} ms")
print(f"Unfused (PyTorch): {unfused_time*1000:.3f} ms")
print(f"Speedup:           {unfused_time/fused_time:.2f}x")
```

3. 测量 JAX 的 XLA 编译器如何自动融合操作。比较一串操作在使用和不使用 `jit` 时的表现。

```python
import torch
import time

def chain_ops(x):
    x = x * 2.0
    x = x + 1.0
    x = torch.clamp(x, min=0.0)  # ReLU
    x = x / x.sum()
    return x

device = "cuda" if torch.cuda.is_available() else "cpu"
chain_compiled = torch.compile(chain_ops)
x = torch.randn(10000, 1000, device=device)

# Warm up
_ = chain_compiled(x)
if device == "cuda":
    torch.cuda.synchronize()

# Eager (each op is a separate kernel launch)
start = time.time()
for _ in range(100):
    y = chain_ops(x)
if device == "cuda":
    torch.cuda.synchronize()
eager_time = (time.time() - start) / 100

# Compiled (TorchInductor fuses operations)
start = time.time()
for _ in range(100):
    y = chain_compiled(x)
if device == "cuda":
    torch.cuda.synchronize()
compiled_time = (time.time() - start) / 100

print(f"Eager:    {eager_time*1000:.2f} ms")
print(f"Compiled: {compiled_time*1000:.2f} ms")
print(f"Speedup:  {eager_time/compiled_time:.1f}x (compiler fuses the 4 operations)")
```
```python
import jax
import jax.numpy as jnp
import time

def chain_ops(x):
    x = x * 2.0
    x = x + 1.0
    x = jnp.maximum(x, 0.0)  # ReLU
    x = x / jnp.sum(x)
    return x

chain_jit = jax.jit(chain_ops)
x = jax.random.normal(jax.random.PRNGKey(0), (10000, 1000))

# Warm up
_ = chain_jit(x)
jax.block_until_ready(_)

# Eager (each op is a separate kernel launch)
start = time.time()
for _ in range(100):
    y = chain_ops(x)
jax.block_until_ready(y)
eager_time = (time.time() - start) / 100

# JIT (XLA fuses operations)
start = time.time()
for _ in range(100):
    y = chain_jit(x)
jax.block_until_ready(y)
jit_time = (time.time() - start) / 100

print(f"Eager: {eager_time*1000:.2f} ms")
print(f"JIT:   {jit_time*1000:.2f} ms")
print(f"Speedup: {eager_time/jit_time:.1f}x (XLA fuses the 4 operations into 1 kernel)")
```


> 非 Python 实现不在本地学习路径中维护；可在[上游原文的 Jacobi（Rust）示例](https://github.com/HenryNdubuaku/intelligent-systems-compendium/blob/main/chapter%2019%20-%20CUDA%20and%20GPU%20programming/03.%20triton%2C%20TPUs%20and%20pallax.md)中追溯。
