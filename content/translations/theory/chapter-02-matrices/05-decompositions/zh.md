---
kind: theory-translation
source:
  repository: maths-cs-ai-compendium
  path: chapter 02 - matrices/05. decompositions.md
  branch: main
  revision: 106eb29316ccc119d56becef3eba1d23dd107cae
  sha256: a43e9d726c104477ebe795833393a758e2f2000bb8891b46d31e9a71c0cff181
status: reviewed
---
# 矩阵分解

*矩阵分解将复杂矩阵拆成更简单的因子，帮助求解方程组、计算逆矩阵和压缩数据。本文件介绍高斯消元法、LU 分解、QR 分解、乔列斯基（Cholesky）分解、特征值分解和 SVD，以及它们在 PCA、推荐系统和机器学习数值稳定性中的应用。*

- 矩阵分解把矩阵写成更简单的因子，便于后续计算。就像把 $12$ 写成 $3 \times 4$ 一样，分解后的形式更容易处理。

- 我们通过分解矩阵来更快地求解方程组、稳定地计算逆矩阵、找到特征值、压缩数据和理解变换的几何形状。

- 最基本的技术是**高斯消元法**（行变换）。给定方程组 $A\mathbf{x} = \mathbf{b}$，通过三种行变换简化 $A$，直到可以直接求解。

- 这三种操作是：交换两行、将一行乘以非零标量，或将一行的倍数加到另一行上。

- 例如，要消去第一列主元下方的元素，可以从下面各行中减去行 1 的适当倍数：

```math
\begin{bmatrix} 2 & 1 & 5 \\ 4 & 3 & 7 \\ 6 & 5 & 9 \end{bmatrix} \xrightarrow{R_2 - 2R_1} \begin{bmatrix} 2 & 1 & 5 \\ 0 & 1 & -3 \\ 6 & 5 & 9 \end{bmatrix} \xrightarrow{R_3 - 3R_1} \begin{bmatrix} 2 & 1 & 5 \\ 0 & 1 & -3 \\ 0 & 2 & -6 \end{bmatrix}
```

- 目标是**行阶梯形（REF）**：每行主元下方的元素都为零，且后一行的主元位于前一行主元右侧。矩阵因此呈阶梯形。

![高斯消元：行操作产生三角形式，然后从下往上解方程](../images/gaussian_elimination.svg)


- 进一步化为**简化行阶梯形（RREF）**，使每个主元都等于 1，且所在列的其他元素均为零。每个矩阵都有唯一的 RREF。

- 在三角形形式后，我们通过 **回代求解** 来求解：底部行直接给出最后一个变量，然后向上工作。

- 高斯消元为 LU 分解等方法奠定基础；在相容且三角因子主元非零等条件下，可用回代求解变量。**编者注：**并非所有矩阵分解都以化为三角形为目标，例如 SVD、特征分解和 NMF 各有不同的目标。

- **LU 分解**将方阵写成 $A = LU$（若进行行交换，则常用 $PA = LU$），其中 $L$ 是下三角矩阵，$U$ 是上三角矩阵。**编者注：**不带交换的 $LU$ 并非对每个方阵都存在；采用 $PA = LU$ 时，解 $A\mathbf{x}=\mathbf{b}$ 需先对右端项应用同一个置换，即求 $L\mathbf{y}=P\mathbf{b}$。

![LU分解：将一个困难的矩阵拆分成两个简单的三角形矩阵](../images/lu_decomposition.svg)


- 要解 $A\mathbf{x} = \mathbf{b}$，先用前代法（从上到下）求解 $L\mathbf{y} = \mathbf{b}$，再用回代法（从下到上）求解 $U\mathbf{x} = \mathbf{y}$。这样就把一个一般方程组拆成两个较简单的三角方程组。

- 使用 $L$ 和 $U$ 的优势在于重用。一旦你有了这些，你可以解出许多不同的 $\mathbf{b}$ 向量，而不需要重新进行因子分解。

- 如果你需要解决同一个系统，但有1000个不同的右端项（在模拟中很常见），你只需一次因式分解后即可重复使用。

- 当矩阵对称正定时，可以使用更高效的分解。**编者注：**协方差矩阵通常是半正定矩阵；只有满足额外条件时，它才是正定矩阵。

- **乔列斯基（Cholesky）分解**将矩阵写成 $A = LL^T$，其中 $L$ 是下三角矩阵。例如：

```math
\begin{bmatrix} 4 & 2 \\ 2 & 5 \end{bmatrix} = \begin{bmatrix} 2 & 0 \\ 1 & 2 \end{bmatrix} \begin{bmatrix} 2 & 1 \\ 0 & 2 \end{bmatrix}
```

- 与 LU 分解相比，这种方法通常快约一倍，并具有良好的数值稳定性。可以把它看作矩阵的“平方根”。

- 对实对称矩阵，标准乔列斯基算法遇到非正的主元更新值、无法产生正的平方根项时，矩阵就不是正定的。因此，乔列斯基分解也可用于检验正定性。**编者注：**不能把浮点运算中由舍入产生的微小负数直接解释为精确数学结论；数值上接近奇异时需要误差与容差分析。

- 方阵 $A$ 的**特征向量**是这样一些非零向量：矩阵变换只会把它们映到自身张成的直线上。对应的**特征值**就是缩放因子。**编者注：**这里的“方向”包含有向直线；负特征值会反转箭头方向，零向量按定义不是特征向量：

$$A\mathbf{x} = \lambda\mathbf{x}$$
![特征向量保持在同一线上（只是缩放），常规向量旋转](../images/eigenvector.svg)


- 大多数向量在乘以矩阵时会改变方向。但特征向量是特殊的：输出的方向与输入相同，只是被 $\lambda$ 缩放。如果 $\lambda = 2$，特征向量的长度翻倍。如果 $\lambda = -1$，它反转方向。如果 $\lambda = 0$，它会被压缩到零。

- 例如，对于：

```math
A = \begin{bmatrix} 3 & 1 \\ 0 & 2 \end{bmatrix}
```

  向量 $[1, 0]^T$ 是特征值为 $\lambda = 3$ 的特征向量，因为 $A[1, 0]^T = [3, 0]^T = 3[1, 0]^T$。

- 为了找到特征值，解特征多项式 $\det(A - \lambda I) = 0$。根是特征值。然后将每个 $\lambda$ 代入 $(A - \lambda I)\mathbf{x} = \mathbf{0}$ 中以找到相应的特征向量。

- 主要特性：

    - $A$的迹等于其特征值之和。
    - $A$的行列式等于其特征值之积。
    - 实对称矩阵具有实特征值，并可选取正交归一特征向量基；重根对应的任意特征向量选择不一定自动相互垂直。
    - 正定矩阵的所有特征值都为正。
    - 协方差矩阵（我们在统计中会遇到）总是半正定的。

- 对大型矩阵，直接求特征多项式的根并不实用，因此通常使用迭代方法：

    - **幂迭代**：反复计算 $A\mathbf{x}$ 并归一化，在主导特征值严格唯一、初始向量有相应分量等条件下收敛到主导特征向量。它实现简单，但每次只能求一个特征对；一般不能把“最大特征值”理解为最大有符号值，而要注意模长与复特征值。

    - **QR 算法**：通过 QR 分解和相似重组迭代求特征值；实际算法会使用 Hessenberg 形式、移位等加速策略。**编者注：**并非所有矩阵的朴素 QR 迭代都收敛到上三角矩阵，实矩阵的复共轭特征值通常表现为 $2 \times 2$ 对角块。

    - **逆迭代法**：在矩阵可逆等适用条件下，可通过求解 $(A-\mu I)\mathbf{y}=\mathbf{v}$ 的移位逆迭代寻找特征值接近目标 $\mu$ 的特征向量；未移位的版本对应接近零的特征值。**编者注：**它不是寻找“离目标最近的特征向量”这一通常不成立的独立目标。

    - 对于大型稀疏矩阵，Arnoldi 和 Lanczos 迭代利用矩阵的稀疏性提高计算效率。

- 如果一个方阵有一组线性无关特征向量构成基，就可以将它**对角化**：$A = PDP^{-1}$，其中 $D$ 是由特征值组成的对角矩阵，$P$ 的列是对应的特征向量。

- 对角矩阵易于处理。例如，要计算 $A^{100}$，无需把 $A$ 连乘 100 次，只需计算 $PD^{100}P^{-1}$。对角矩阵的幂只需分别对每个对角元素取幂，这会把昂贵的运算变成低成本运算。

- **特征基**由特征向量组成。在这组基下，矩阵成为对角矩阵，变换沿各个特征方向独立缩放。

- **QR 分解**将矩阵 $A$ 分解为 $A = QR$，其中 $Q$ 的列向量构成正交归一组，$R$ 为上三角矩阵；方阵情形中 $Q$ 是正交矩阵。可以把它理解为把方向信息（$Q$）与缩放和混合信息（$R$）分开。**编者注：**下文 Gram–Schmidt 的逐列归一化要求被处理的剩余向量非零；秩亏矩阵需处理零向量，数值实现通常采用更稳定的方法。

- **格拉姆–施密特过程**逐列构造 $Q$。先将 $A$ 的第一列归一化；再取第二列，减去它在第一列上的投影，使其与第一列正交，然后归一化。对后续列重复这一过程，最终得到一组正交归一向量。

- QR 分解是 QR 算法的核心，也可直接用于求解最小二乘问题：当 $A\mathbf{x} = \mathbf{b}$ 没有精确解（方程多于未知数）时，QR 分解可以找到最佳近似解。

- 奇异值分解（SVD）是最重要的分解之一，适用于任何形状和秩的矩阵。任何矩阵都有 SVD：$A = U\Sigma V^T$

    - $V^T$（$n \times n$，正交矩阵）：正交变换输入坐标
    - $\Sigma$（$m \times n$，对角矩阵）：沿正交轴缩放，其对角元素是按降序排列的非负奇异值
    - $U$（$m \times m$，正交矩阵）：正交变换输出坐标

![SVD：任何变换 = 旋转，然后缩放，然后再次旋转](../images/svd.svg)


- 从几何上看，SVD 表明任何有限维实线性变换都可以分解为正交变换、沿正交方向的非负缩放，再做一次正交变换。**编者注：**正交变换还可能包含反射；单位球面一般会变成椭球面（含退化情形），不应把任意正交矩阵都称作纯旋转。

- **奇异值**（$\sigma_1 \geq \sigma_2 \geq \ldots$）揭示各个方向的重要性。较大的奇异值对应更重要的方向，$A$ 的秩等于非零奇异值的数量。

- **低秩近似**：只保留最大的 $k$ 个奇异值并将其余奇异值置零，可以得到 $A$ 在谱范数和 Frobenius 范数下误差最小的秩至多 $k$ 近似。**编者注：**这是 Eckart–Young–Mirsky 结论，不是对每个视觉指标或任意误差度量都最优。$1000 \times 1000$ 的图像取 $k=50$ 不保证视觉近似或压缩 20 倍；实际存储还包括左右奇异向量。

- SVD 还可以计算伪逆：$A^+ = V\Sigma^+U^T$，其中 $\Sigma^+$ 将非零奇异值替换为它们的倒数。

- 特征分解只能用于方阵，而SVD适用于任何矩阵。这是它的关键优势。

- 主成分分析（PCA）使用特征分解（或SVD）进行降维。

- 假设有一个包含100个特征的样本集（向量，维度为100），其中许多特征是相关的和冗余的。

- PCA 找到数据方差最大的正交方向，让你按保留的方差选择少量主成分。**编者注：**最大方差不等于对预测、语义或下游任务最重要；低方差方向也可能包含有用信号。

![PCA找到数据中最大方差的方向](../images/pca.svg)


- 第一个主成分（PC1）是方差最大的方向。

- 第二个（PC2）捕捉了剩余部分的最大方差，并且与第一个是垂直的。

- 如果大部分的方差集中在几个方向上，你可以将数据投影到这些维度，并丢弃其余部分。**编者注：**这里的损失指中心化数据的平方重构误差；它不能直接保证分类或回归性能的损失最小。

- 步骤：

    - 根据任务选择只中心化，或进一步按标准差缩放；减去均值是协方差 PCA 的通常步骤，按标准差缩放相当于对相关系数矩阵做 PCA。**编者注：**除标准差不要求也不保证每个特征对结果贡献相等；常数特征的标准差为零，不能直接相除。
    - 计算协方差矩阵。
    - 找到其特征值和特征向量。
    - 选择对应最大 $k$ 个特征值的特征向量（即主成分）。
    - 把数据投影到这些主成分方向上。

- 量纲与尺度会影响方差型 PCA：以千米计量的特征与同一量的厘米表示会给出不同主成分。**编者注：**需要相关矩阵 PCA 时可先做标准差缩放，但它不是所有任务的必需预处理，也不代表原始单位必然能判断实际重要性。

- PCA 可用于可视化（将高维数据投影到二维或三维空间）、降噪（移除主要包含噪声的低方差方向），也能通过减少输入特征来加快机器学习模型的训练。

- **核 PCA**将 PCA 扩展到非线性关系。它通过核函数隐式在特征空间中中心化并做 PCA，再计算各主成分坐标。**编者注：**特征空间不一定是有限更高维，也不保证原始非线性结构全部变为线性；将结果映回原输入空间通常还需额外求解逆像（pre-image）问题，不是自动存在唯一逆映射。

- **舒尔分解**将方阵分解为 $A = QTQ^\ast$，其中 $Q$ 是酉矩阵，$T$ 是上三角矩阵。在复数域上，任何方阵都有舒尔分解，即使它无法对角化。

- **非负矩阵分解（NMF）**将非负矩阵近似分解为两个非负矩阵：$A \approx WH$，其中 $W$ 和 $H$ 的所有元素都满足 $\geq 0$。SVD 可能产生负元素，而 NMF 的重构只组合非负项，因此分解出的部分常更易解释：在主题建模中，$W$ 给出每篇文档的主题权重，$H$ 给出每个主题的词权重。**编者注：**非负性有利于部件式解释，但不自动保证唯一分解、语义可解释性或真实主题恢复。

- **谱定理**表明，对称矩阵（或厄米特矩阵）总能由正交矩阵（或酉矩阵）对角化。它们的特征值都是实数，特征向量彼此正交。这是 PCA 的理论基础。

## 编程任务（使用 Colab 或笔记本）

1. 计算对称矩阵的特征值和特征向量，并验证这些特征向量是正交的，然后从其特征分解中重建矩阵。
**PyTorch**

```python
import torch

A = torch.tensor([[4.0, 2.0],
                  [2.0, 3.0]])

eigenvalues, eigenvectors = torch.linalg.eigh(A)
print(f"Eigenvalues: {eigenvalues}")
print(f"Eigenvectors orthogonal: {torch.dot(eigenvectors[:, 0], eigenvectors[:, 1]).item():.6f}")

# Reconstruct: A = P D P^T
D = torch.diag(eigenvalues)
A_reconstructed = eigenvectors @ D @ eigenvectors.T
print(f"Reconstruction matches: {torch.allclose(A, A_reconstructed)}")
```

**JAX**

```python
import jax.numpy as jnp

A = jnp.array([[4.0, 2.0],
               [2.0, 3.0]])

eigenvalues, eigenvectors = jnp.linalg.eigh(A)
print(f"Eigenvalues: {eigenvalues}")
print(f"Eigenvectors orthogonal: {jnp.dot(eigenvectors[:,0], eigenvectors[:,1]):.6f}")

# Reconstruct: A = P D P^T
D = jnp.diag(eigenvalues)
A_reconstructed = eigenvectors @ D @ eigenvectors.T
print(f"Reconstruction matches: {jnp.allclose(A, A_reconstructed)}")
```

2. 实现幂迭代来找到最大的特征值，以及反幂迭代来找到最小的特征值。与`jnp.linalg.eigh`进行比较。然后尝试自己实现QR算法。
**PyTorch**

```python
import torch

A = torch.tensor([[4.0, 2.0],
                  [2.0, 3.0]])

# Power iteration: finds the LARGEST eigenvalue
v = torch.tensor([1.0, 0.0])
for _ in range(20):
    v = A @ v
    v = v / torch.linalg.norm(v)
print(f"Largest eigenvalue:  {(v @ A @ v).item():.4f}")

# Inverse iteration: multiply by A^{-1} instead of A, finds the SMALLEST eigenvalue
v = torch.tensor([1.0, 0.0])
for _ in range(20):
    v = torch.linalg.solve(A, v)
    v = v / torch.linalg.norm(v)
print(f"Smallest eigenvalue: {(1.0 / (v @ torch.linalg.solve(A, v))).item():.4f}")

print(f"torch.linalg.eigh:   {torch.linalg.eigh(A).eigenvalues}")
```

**JAX**

```python
import jax.numpy as jnp

A = jnp.array([[4.0, 2.0],
               [2.0, 3.0]])

# Power iteration: finds the LARGEST eigenvalue
v = jnp.array([1.0, 0.0])
for _ in range(20):
    v = A @ v
    v = v / jnp.linalg.norm(v)
print(f"Largest eigenvalue:  {v @ A @ v:.4f}")

# Inverse iteration: multiply by A^{-1} instead of A, finds the SMALLEST eigenvalue
v = jnp.array([1.0, 0.0])
for _ in range(20):
    v = jnp.linalg.solve(A, v)
    v = v / jnp.linalg.norm(v)
print(f"Smallest eigenvalue: {1.0 / (v @ jnp.linalg.solve(A, v)):.4f}")

print(f"jnp.linalg.eigh:    {jnp.linalg.eigh(A)[0]}")
```

3. 计算矩阵的SVD（奇异值分解），然后仅使用前k个奇异值重建它，并观察随着k的变化，近似质量如何变化。
**PyTorch**

```python
import torch

A = torch.tensor([[1.0, 2.0, 3.0],
                  [4.0, 5.0, 6.0],
                  [7.0, 8.0, 9.0]])

U, S, Vt = torch.linalg.svd(A)

for k in [1, 2, 3]:
    approx = U[:, :k] @ torch.diag(S[:k]) @ Vt[:k, :]
    error = torch.linalg.norm(A - approx)
    print(f"k={k}, reconstruction error: {error.item():.4f}")
```

**JAX**

```python
import jax.numpy as jnp

A = jnp.array([[1.0, 2.0, 3.0],
               [4.0, 5.0, 6.0],
               [7.0, 8.0, 9.0]])

U, S, Vt = jnp.linalg.svd(A)

for k in [1, 2, 3]:
    approx = U[:, :k] @ jnp.diag(S[:k]) @ Vt[:k, :]
    error = jnp.linalg.norm(A - approx)
    print(f"k={k}, reconstruction error: {error:.4f}")
```

> 非 Python 实现不在本地学习路径中维护；可在[上游原文的 Jacobi（Rust）示例](https://github.com/HenryNdubuaku/intelligent-systems-compendium/blob/main/chapter%2002%20-%20matrices/05.%20decompositions.md)中追溯。
