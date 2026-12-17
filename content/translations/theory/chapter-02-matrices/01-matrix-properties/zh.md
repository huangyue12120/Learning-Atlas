---
kind: theory-translation
source:
  repository: maths-cs-ai-compendium
  path: chapter 02 - matrices/01. matrix properties.md
  branch: main
  revision: 106eb29316ccc119d56becef3eba1d23dd107cae
  sha256: 603923cfce0f0b245deceb54010719816eaca043ee743259a26a395a0464ec53
status: reviewed
---
# 矩阵性质

*矩阵是存储数据集、编码变换和定义神经网络层的数据结构。本文件涵盖了矩阵维度、元素、转置、迹、行列式、逆、秩和零空间等基础性质，这些性质贯穿于线性代数和机器学习的各个方面。*

- **矩阵**是按行和列排列的数字矩形网格。如果向量是一列数字，矩阵就是由多个向量组成的表格。

```math
A = \begin{bmatrix} 1 & 2 & 3 \\ 4 & 5 & 6 \end{bmatrix}
```

- 如果一个人用向量 $[\text{年龄}, \text{身高}, \text{体重}]$ 描述，那么三个人可以组成一个矩阵，每一行代表一个人：

```math
\begin{bmatrix} 25 & 170 & 65 \\ 30 & 180 & 80 \\ 22 & 160 & 55 \end{bmatrix}
```

- 这个矩阵有 3 行、3 列，因此称为 $3 \times 3$ 矩阵。

- 网格中的每个数字称为**元素**或**条目**，由行号和列号定位：$A_{ij}$ 表示第 $i$ 行、第 $j$ 列的元素。

- 矩阵的**转置**是沿主对角线翻转矩阵，把行变成列、把列变成行。如果 $A$ 是 $m \times n$ 矩阵，那么 $A^T$ 是 $n \times m$ 矩阵。

```math
A = \begin{bmatrix} 1 & 2 & 3 \\ 4 & 5 & 6 \end{bmatrix} \quad \Rightarrow \quad A^T = \begin{bmatrix} 1 & 4 \\ 2 & 5 \\ 3 & 6 \end{bmatrix}
```

- 矩阵乘以自身的转置总会得到方阵：$AA^T$ 是 $m \times m$，$A^TA$ 是 $n \times n$。

- 方阵的**迹**是主对角线元素之和：$\text{tr}(A) = A_{11} + A_{22} + \cdots + A_{nn}$。**编者注：**迹等于全部特征值之和，须按代数重数计数；实矩阵的复特征值也包含在内。

![迹：对角线元素的和](../images/matrix_trace.svg)


- **编者注：**上面的示例矩阵是 $2 \times 3$，不是方阵，因此没有定义迹；$1+4+9=14$ 也不是该矩阵主对角线元素之和。

- 如果两个矩阵在不同基底下表示同一个线性变换，它们的迹相同。迹与所选基底无关。

- 矩阵的**秩**是线性无关的行数（等价地，也是线性无关的列数），表示矩阵携带的独立信息量。

- 例如，以下矩阵的秩为2，因为没有一行是另一行的倍数：

```math
\begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}
```

但这个矩阵的秩为1，因为第二行只是第一行的两倍，所以它没有提供新的信息：

```math
\begin{bmatrix} 1 & 2 \\ 2 & 4 \end{bmatrix}
```

- 一个 $5 \times 3$ 矩阵的秩最多为 3。如果某些行只是其他行的缩放或线性组合，秩就会降低。达到最大可能秩的矩阵称为**满秩**。

![秩：独立行覆盖整个空间，依赖行仅覆盖子空间](../images/matrix_rank.svg)


- 一个**方阵**可逆（存在逆矩阵）当且仅当它满秩。

- 秩与**零空间**（矩阵把它映射为零的向量集合）通过**秩-零度定理**联系起来：$\text{rank}(A) + \text{nullity}(A) = \text{列数}(A)$。矩阵保留的信息（秩）加上它消除的信息（零度）等于输入空间的总维度。

- 矩阵的**列空间**是用任意向量与矩阵相乘时可能得到的所有输出的集合，也就是矩阵各列张成的空间。如果矩阵有 3 列但只有 2 列线性无关，列空间就是二维平面，而不是整个三维空间。

![列空间：独立列覆盖一个平面，依赖列仅覆盖一条直线](../images/column_space.svg)


- **行空间**与列空间类似，只是从矩阵的行来描述。列空间和行空间的维度都等于矩阵的秩，因此两者维数相同。

- 列空间回答“这个矩阵能产生哪些输出”，零空间回答“哪些输入会被映射为零”。这两个空间共同描述矩阵的作用。

- 方阵的**行列式**是一个数，用来描述矩阵对空间的缩放。可以把 $2 \times 2$ 矩阵看作把单位正方形变成平行四边形；行列式就是这个平行四边形的有符号面积。

```math
\det\begin{bmatrix} a & b \\ c & d \end{bmatrix} = ad - bc
```

![行列式：线性变换的面积缩放因子](../images/determinant.svg)


- 例如：

```math
\det\begin{bmatrix} 2 & 1 \\ 0 & 3 \end{bmatrix} = 2 \cdot 3 - 1 \cdot 0 = 6
```

- 该变换把单位正方形拉伸为面积为 6 的平行四边形。

- 行列式为正时，变换保持方向（不会翻转）；为负时，方向会翻转，如同镜面反射；为零时，矩阵把空间压到更低维度，把平行四边形压成线或点。

- 行列式为零的矩阵称为**奇异矩阵**。它没有逆矩阵，并且已经永久丢失信息。

- 对于大于 $2 \times 2$ 的矩阵，行列式可以用**子式**和**代数余子式**计算。**子式** $M_{ij}$ 是删除第 $i$ 行和第 $j$ 列后所得小矩阵的行列式。

![子式：删除一行和一列后得到较小矩阵的行列式](../images/cofactor.svg)


- **代数余子式** $C_{ij} = (-1)^{i+j} M_{ij}$ 为每个子式附加符号，符号像棋盘格一样交替为 $+, -, +, \ldots$。完整矩阵的行列式可以沿任意一行或一列求和，例如 $\det(A) = \sum_j A_{1j} \cdot C_{1j}$，这称为**代数余子式展开**。

- 方阵 $A$ 的**逆矩阵**记为 $A^{-1}$，它抵消 $A$ 的作用：$AA^{-1} = A^{-1}A = I$，其中 $I$ 是单位矩阵。只有非奇异矩阵才有逆矩阵。

- 对于 $2 \times 2$ 矩阵，逆矩阵有如下直接公式：

```math
\begin{bmatrix} a & b \\ c & d \end{bmatrix}^{-1} = \frac{1}{ad - bc}\begin{bmatrix} d & -b \\ -c & a \end{bmatrix}
```

- 注意分母中的行列式；这正是奇异矩阵（行列式为零）没有逆矩阵的原因。

- **条件数**衡量矩阵对输入微小变化的敏感程度，定义为 $\kappa(A) = \|A\| \cdot \|A^{-1}\|$。

**编者注：**条件数依赖于所选矩阵范数。下文条件数为 1 的正交矩阵和 $10^8$ 的对角矩阵示例采用谱范数；正交矩阵在一般范数下不一定有条件数 1。

- 条件数接近 1 表示矩阵**条件良好**：输入的小变化只会造成输出的小变化。条件数很大表示矩阵**条件不良**：微小误差会被大幅放大。正交矩阵和单位矩阵的条件数为 1，奇异矩阵的条件数为无穷大。

- 例如，下面的矩阵条件数为 $10^8$。一个方向正常缩放，另一个方向几乎被压到零，因此沿该方向的微小扰动会严重扭曲：

```math
\begin{bmatrix} 1 & 0 \\ 0 & 10^{-8} \end{bmatrix}
```

- 向量有范数（长度），矩阵也有衡量“大小”的**范数**。最常见的是**弗罗贝尼乌斯范数**，它把矩阵看成长向量并计算其长度：

```math
\|A\|_F = \sqrt{\sum_{i}\sum_{j} A_{ij}^2}
```

- 例如：

```math
\left\|\begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}\right\|_F = \sqrt{1 + 4 + 9 + 16} = \sqrt{30} \approx 5.48
```

- **谱范数** $\|A\|_2$ 是矩阵 $A$ 的最大奇异值，表示矩阵对任意单位向量的最大拉伸程度。在机器学习中，矩阵范数用于权重正则化和监控训练稳定性。

- 对称矩阵 $A$ 若满足对每个非零向量 $\mathbf{x}$ 都有 $\mathbf{x}^T A \mathbf{x} > 0$，就称为**正定矩阵**。这个二次型总是产生正数。

- 例如，以下矩阵是正定的：

```math
A = \begin{bmatrix} 2 & 1 \\ 1 & 3 \end{bmatrix}
```

- 取 $\mathbf{x} = [1, -1]^T$，有 $\mathbf{x}^T A \mathbf{x} = 2 - 1 - 1 + 3 = 3 > 0$。任意非零 $\mathbf{x}$ 都会得到正值。

- 正定矩阵能保证优化问题存在唯一最小值。

**编者注：**严格说，若目标是二次型 $f(\mathbf{x}) = \frac{1}{2}\mathbf{x}^T A\mathbf{x} - \mathbf{b}^T\mathbf{x} + c$ 且 $A$ 对称正定，则 $f$ 强凸并有唯一最小值点。一般优化问题仅仅出现某个正定矩阵，并不足以保证全局唯一最小值。

- 如果放宽条件，允许 $\mathbf{x}^T A \mathbf{x} \geq 0$，矩阵就称为**半正定矩阵**（PSD）。PSD 矩阵常见于协方差矩阵和满足 Mercer 条件的 SVM 核矩阵。**编者注：**局部最小值处的 Hessian 在足够光滑等通常前提下是半正定的，但一般不必正定。PSD 允许某些方向的二阶方向导数为零；这不单独证明对应方向整体平坦或函数在该方向恒定。

## 编程任务（使用 Colab 或笔记本）

1. 计算矩阵的迹、秩和行列式。尝试将一行变为另一行的倍数，看看秩和行列式如何变化。
**PyTorch**

```python
import torch

A = torch.tensor([[1.0, 2.0],
                  [3.0, 4.0]])

print(f"Trace: {torch.trace(A).item()}")
print(f"Rank: {torch.linalg.matrix_rank(A).item()}")
print(f"Determinant: {torch.linalg.det(A).item():.2f}")
```

**JAX**

```python
import jax.numpy as jnp

A = jnp.array([[1.0, 2.0],
               [3.0, 4.0]])

print(f"Trace: {jnp.trace(A)}")
print(f"Rank: {jnp.linalg.matrix_rank(A)}")
print(f"Determinant: {jnp.linalg.det(A):.2f}")
```

2. 计算矩阵的逆，将其乘以原始矩阵，并验证结果为单位矩阵。然后尝试一个奇异矩阵，观察会发生什么。
**PyTorch**

```python
import torch

A = torch.tensor([[1.0, 2.0],
                  [3.0, 4.0]])

A_inv = torch.linalg.inv(A)
print(f"A * A_inv:\n{A @ A_inv}")
```

**JAX**

```python
import jax.numpy as jnp

A = jnp.array([[1.0, 2.0],
               [3.0, 4.0]])

A_inv = jnp.linalg.inv(A)
print(f"A * A_inv:\n{A @ A_inv}")
```

> 非 Python 实现不在本地学习路径中维护；可在[上游原文的 Jacobi（Rust）示例](https://github.com/HenryNdubuaku/intelligent-systems-compendium/blob/main/chapter%2002%20-%20matrices/01.%20matrix%20properties.md)中追溯。
