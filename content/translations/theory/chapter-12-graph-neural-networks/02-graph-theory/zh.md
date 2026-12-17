---
kind: theory-translation
source:
  repository: maths-cs-ai-compendium
  path: chapter 15 - graph neural networks/02. graph theory.md
  branch: main
  revision: 106eb29316ccc119d56becef3eba1d23dd107cae
  sha256: 2591ef30109e36d7e2d789ec06d7b4f7f39192f9bf795bb995c1cedc327b5713
status: reviewed
---
# 图论

*图论为描述实体之间的关系提供了数学语言。本篇介绍节点、边、邻接矩阵、图的类型、度与连通性、图拉普拉斯矩阵、谱图理论和图在现实中的应用。后续计算机科学章节还会深入讨论图。*

- 前面几章中的数据都位于规则结构上：向量属于 $\mathbb{R}^n$（第 1 章），矩阵由数字按网格排列而成（第 2 章），图像由像素网格构成（第 8 章），序列则是有序列表（第 7 章）。但许多现实系统并不规则：社交网络没有网格结构，分子中的原子没有从左到右的顺序，道路网络也无法整齐地排成行和列。

- **图**是表示这类不规则关系结构的数学工具。图由**实体**（节点）及其之间的**关系**（边）构成。把数据表示为图后，就可以运用第 1 篇介绍的几何深度学习方法，从这些关系中学习。

## 节点、边与邻接

- **图** $G = (V, E)$ 由节点集合 $V = \{v_1, v_2, \ldots, v_n\}$（节点也称顶点）和边集合 $E \subseteq V \times V$ 组成；边连接节点对。

- 节点可以表示人、原子、城市、网页或神经元；边可以表示友谊、化学键、道路、超链接或突触等关系。

- **邻接矩阵** $A$ 用矩阵表示图。若图有 $n$ 个节点，$A$ 就是一个 $n \times n$ 矩阵：当存在从节点 $i$ 指向节点 $j$ 的边时，$A_{ij} = 1$；否则 $A_{ij} = 0$。

- 例如，3 个节点两两相连的三角形图，其邻接矩阵为：

```math
A = \begin{bmatrix} 0 & 1 & 1 \\ 1 & 0 & 1 \\ 1 & 1 & 0 \end{bmatrix}
```

![三角形图及其邻接矩阵：有边的位置为 1，没有边的位置为 0](../images/graph_adjacency_matrix.svg)

- 矩阵对角线为零，表示节点默认没有连接自身的自环。邻接矩阵可以看作第 2 章所述布尔矩阵的一个应用：每个元素记录一对节点之间是否有边。

- 邻接矩阵完整记录了图的结构。矩阵幂可以揭示图的性质：$A^2_{ij}$ 表示节点 $i$ 到节点 $j$ 之间长度为 2 的游走数。根据第 2 章的矩阵乘法规则，每个元素都是沿中间节点计算乘积后再求和。更一般地，$A^k_{ij}$ 表示长度为 $k$ 的游走数。这里的“游走”允许重复经过节点或边；原文将其统称为路径。

- 每个节点都可以带有一个**特征向量** $\mathbf{x}_i \in \mathbb{R}^d$。在社交网络中，它可以记录用户资料；在分子图中，它可以编码原子类型、电荷等属性。所有节点的特征可组成矩阵 $X \in \mathbb{R}^{n \times d}$，每行对应一个节点的特征。

- 边也可以带有特征，例如分子中的键类型、空间图中的距离、知识图谱中的关系类型。边 $(i, j)$ 的特征向量记作 $\mathbf{e}_{ij} \in \mathbb{R}^{d_e}$。

## 图的类型

- **无向图**的边没有方向：如果节点 $i$ 与 $j$ 相连，$j$ 也与 $i$ 相连。因此，邻接矩阵是对称矩阵：$A = A^T$（第 2 章）。友谊关系和化学键通常表示为无向边。

- **有向图**（digraph）的边带有方向：有从 $i$ 到 $j$ 的边，不代表也有从 $j$ 到 $i$ 的边。因此，它的邻接矩阵通常不对称。社交平台上的关注关系、网页超链接和引用网络都是有向图。

- **加权图**为每条边赋予数值权重。此时邻接矩阵的元素不再局限于 0 和 1，而是 $A_{ij} = w_{ij}$。道路长度、大脑连接强度和社交互动频率都可以作为边权重。

- **二分图**有两个互不相交的节点集合，边只连接两个集合中的节点，不会连接同一集合内的节点。例如，用户和商品构成二分图：用户可以评价商品，但不会评价其他用户。按两个集合的顺序排列节点时，邻接矩阵呈现如下分块结构：

```math
A = \begin{bmatrix} 0 & B \\ B^T & 0 \end{bmatrix}
```

- 其中，$B$ 是连接两个节点集合的二分图邻接矩阵。

- **多重图**允许同一对节点之间存在多条边，也可以包含自环。知识图谱通常可建模为多重图：两个实体之间可能有多种关系，例如“出生于”“居住在”或“任职于”。

- **超图**把边推广为可同时连接两个以上节点的结构。**超边**连接一组节点，用来表示高阶关系。例如，一篇由五人合著的论文可以表示为连接五位作者节点的一条超边。

- **完全图** $K_n$ 中每一对节点之间都有边。它相当于图上的全连接层；标准的全连接自注意力可以让任意两个词元彼此关注。因果掩码等限制会改变可见的连接关系。

## 度、路径与连通性

- 节点的**度**是与该节点相连的边数。在无向图中，节点 $i$ 的度为 $d_i = \sum_j A_{ij}$。高度节点有许多连接，通常称为“枢纽”。

- **度矩阵** $D$ 是以各节点度数为对角元素的对角矩阵，即 $D_{ii} = d_i$。它会出现在许多图论和 GNN 公式中。

- 两个节点之间的**路径**由一串相连的边组成。两点之间边数最少的路径称为**最短路径**；在加权图中，通常指总权重最小的路径，也称图上的测地路径。Dijkstra 算法可在边权非负时求最短路径；使用堆实现时，常见时间复杂度为 $O((|V| + |E|) \log |V|)$。

- 若无向图中任意两个节点之间都有路径，则称该图为**连通图**。否则，图会分成多个**连通分量**：分量之间没有边相连。

- 连通图的**直径**是任意节点对之间最短路径长度的最大值，用来衡量图的跨度。社交网络常呈现小世界特性，平均路径较短，常用“六度分隔”来说明这一点。

- **环**是起点和终点相同的闭合路径。连通且无环的无向图称为**树**；树有 $n$ 个节点时恰好有 $n - 1$ 条边。

- **中心性**用于衡量节点的重要程度。**度中心性**按节点的度数衡量；**介数中心性**统计经过某节点的最短路径数量；**特征向量中心性**则依据邻居的重要程度给节点赋值，对应特征向量方程 $A\mathbf{x} = \lambda \mathbf{x}$（第 2 章）。Google 的 PageRank 是面向有向图、与特征向量中心性相关的一种方法。

## 图拉普拉斯矩阵

- **图拉普拉斯矩阵**是图论中的重要矩阵，定义为：

$$L = D - A$$

- 其中，$D$ 为度矩阵，$A$ 为邻接矩阵。对于前面的三角形图：

```math
L = \begin{bmatrix} 2 & 0 & 0 \\ 0 & 2 & 0 \\ 0 & 0 & 2 \end{bmatrix} - \begin{bmatrix} 0 & 1 & 1 \\ 1 & 0 & 1 \\ 1 & 1 & 0 \end{bmatrix} = \begin{bmatrix} 2 & -1 & -1 \\ -1 & 2 & -1 \\ -1 & -1 & 2 \end{bmatrix}
```

- 对于无向图，图拉普拉斯矩阵有几个重要性质：

    - 它总是**对称**且**半正定**（回顾第 2 章：所有特征值都满足 $\geq 0$）。对任意向量 $\mathbf{x}$，都有：

$$\mathbf{x}^T L \mathbf{x} = \sum_{(i,j) \in E} (x_i - x_j)^2$$

![图拉普拉斯矩阵衡量信号的平滑程度：相连节点上的取值相近时信号较平滑，取值相差较大时变化较剧烈](../images/graph_laplacian_smoothness.svg)

    - 这个二次型衡量图信号 $\mathbf{x}$ 沿边的变化程度。相邻节点的取值越接近，$\mathbf{x}^T L \mathbf{x}$ 越小；差异越大，该值越大。因此，图拉普拉斯矩阵可以衡量图信号的**平滑度**。

    - 最小特征值总是 0，对应的特征向量是常数向量 $\mathbf{1} = [1, 1, \ldots, 1]^T$，因为常数信号沿边没有变化。零特征值的重数等于图的连通分量数。

    - 第二小特征值 $\lambda_2$ 称为**代数连通度**，也称 Fiedler 值。它反映图的连通程度：$\lambda_2 = 0$ 表示图不连通；在其他条件相近时，$\lambda_2$ 越大，图通常越紧密连通。

- **归一化图拉普拉斯矩阵**按节点度数进行缩放：

$$\hat{L} = D^{-1/2} L D^{-1/2} = I - D^{-1/2} A D^{-1/2}$$

- 这种归一化减弱了节点度绝对大小对拉普拉斯矩阵性质的影响。矩阵 $D^{-1/2} A D^{-1/2}$ 称为**对称归一化邻接矩阵**，会直接用于第 3 篇介绍的 GCN 公式。孤立节点的度为零，计算时需要单独约定其逆平方根项。

## 谱图理论

- 图拉普拉斯矩阵的特征值和特征向量构成图的**谱**，作用类似于图上的傅里叶变换。

- 在经典信号处理中，傅里叶变换把信号分解为正弦、余弦等频率成分。在图上，拉普拉斯矩阵的特征向量扮演频率基的角色。低特征值对应的特征向量在图上变化较慢，代表低频、较平滑的信号；高特征值对应的特征向量变化较快，代表高频、振荡较强的信号。

- 图信号 $\mathbf{x}$ 的**图傅里叶变换**（GFT）定义为：

$$\hat{\mathbf{x}} = U^T \mathbf{x}$$

- 其中，$U$ 的列是图拉普拉斯矩阵的特征向量（回顾第 2 章的特征分解：$L = U \Lambda U^T$）。逆变换为 $\mathbf{x} = U \hat{\mathbf{x}}$。

- 在谱域中，**图卷积**对应逐元素相乘，类似于空间域卷积在傅里叶域中对应乘法（第 8 章的卷积定理）：

$$g_\theta \star \mathbf{x} = U \left( (U^T g_\theta) \odot (U^T \mathbf{x}) \right) = U \, \text{diag}(\hat{g}_\theta) \, U^T \mathbf{x}$$

- 滤波器 $\hat{g}_\theta$ 是由特征值参数化的可学习函数。这构成了谱域 GNN 的基础；第 3 篇会介绍将其简化后得到的实用 GCN。

- 计算瓶颈在于对 $L$ 做特征分解。含有 $n$ 个节点的图，其完整特征分解的计算量为 $O(n^3)$，在拥有数百万节点的大图上并不实用。切比雪夫多项式等多项式近似可以避免完整特征分解，并由此导出 GCN。

## 社区检测

- 许多现实图具有**社区结构**：社区内部节点连接密集，社区之间连接稀疏。社交网络中有朋友圈，生物网络中有功能模块，引用网络中有研究领域。

- **谱聚类**利用拉普拉斯矩阵的特征向量寻找社区：用相应的低频特征向量为每个节点构造嵌入，再在嵌入空间中运行 K-Means（第 6 章）。同一社区中的节点通常会聚在一起。

- 这种方法利用了 Fiedler 向量，即 $\lambda_2$ 对应的特征向量。按其正负号可以把图近似分成两组，并倾向于在较稀疏的连接处切开；更高阶的特征向量可用于划分更多社区。这是近似方法，不能保证每张图都恰好按最稀疏的割边分组。

- **模块度** $Q$ 衡量社区划分的质量。它比较社区内部的实际边数与随机图模型下的期望边数：

$$Q = \frac{1}{2|E|} \sum_{ij} \left( A_{ij} - \frac{d_i d_j}{2|E|} \right) \delta(c_i, c_j)$$

- 其中，$c_i$ 是节点 $i$ 所属的社区；若节点 $i$ 和 $j$ 属于同一社区，$\delta(c_i, c_j) = 1$，否则为 0。按这里的定义，$Q$ 的取值范围为 $-0.5$ 到 $1$；值越大，社区结构越明显。

## 现实中的图

- **社交网络**：节点代表人，边代表友谊或互动。Facebook 有数十亿个节点和数百亿条边。这类图通常较稀疏：每个人只有数百位朋友，而不是数十亿位。它们还常有小世界特性（平均路径较短）和重尾度分布（少数枢纽节点拥有数百万条连接）。

- **分子图**：节点代表原子，边代表化学键。原子特征包括元素类型、电荷和杂化状态；化学键特征包括单键、双键、三键或芳香键。分子图通常只有几十到几百个节点，却有丰富的结构。从图结构预测分子性质是 GNN 的重要应用。

- **知识图谱**：节点代表人、地点、概念等实体，带类型的边表示“出生于”“首都是”“属于某类”等关系。知识图谱用于搜索引擎、推荐系统和问答系统，通常是包含数百万实体、数十亿条关系的有向多重图。

- **引用网络**：节点代表论文，有向边表示引用关系。聚类可揭示研究领域；节点特征可以包括标题、摘要和发表年份。

- **蛋白质相互作用网络**：节点代表蛋白质，边表示物理相互作用或功能关联。分析这类图有助于寻找药物靶点和研究疾病机制。

- **道路与交通网络**：节点代表交叉路口，边代表带有距离或通行时间权重的路段。导航系统会用图上的最短路径算法规划路线。自动驾驶中的运动预测（第 14 章）也会把交通参与者之间的交互表示为图。

## 编程任务（使用 Colab 或笔记本）

1. 用邻接矩阵构建一个小图，并计算基本性质：各节点的度、长度为 2 的路径数，以及图是否连通。

**PyTorch**

```python
import torch

# A simple graph: 5 nodes
# 0-1, 0-2, 1-2, 2-3, 3-4
A = torch.tensor([[0, 1, 1, 0, 0],
                  [1, 0, 1, 0, 0],
                  [1, 1, 0, 1, 0],
                  [0, 0, 1, 0, 1],
                  [0, 0, 0, 1, 0]], dtype=torch.float32)

# Degree
degrees = A.sum(dim=1)
print(f"Degrees: {degrees}")

# Paths of length 2
A2 = A @ A
print(f"Paths of length 2 (node 0 to 3): {int(A2[0, 3])}")

# Connected? Check if (A+I)^(n-1) has all nonzero entries
An = torch.linalg.matrix_power(A + torch.eye(5), 4)
connected = bool(torch.all(An > 0))
print(f"Connected: {connected}")
```

**JAX**

```python
import jax.numpy as jnp

# A simple graph: 5 nodes
# 0-1, 0-2, 1-2, 2-3, 3-4
A = jnp.array([[0, 1, 1, 0, 0],
               [1, 0, 1, 0, 0],
               [1, 1, 0, 1, 0],
               [0, 0, 1, 0, 1],
               [0, 0, 0, 1, 0]], dtype=float)

# Degree
degrees = A.sum(axis=1)
print(f"Degrees: {degrees}")

# Paths of length 2
A2 = A @ A
print(f"Paths of length 2 (node 0 to 3): {int(A2[0, 3])}")

# Connected? Check if A^(n-1) has all nonzero entries
An = jnp.linalg.matrix_power(A + jnp.eye(5), 4)  # (A+I)^4 for reachability
connected = jnp.all(An > 0)
print(f"Connected: {connected}")
```

2. 计算图拉普拉斯矩阵及其特征值，验证最小特征值为 0，且对应的特征向量为常数向量（特征向量的符号和尺度可能不同）。

**PyTorch**

```python
import torch

A = torch.tensor([[0, 1, 1, 0, 0],
                  [1, 0, 1, 0, 0],
                  [1, 1, 0, 1, 0],
                  [0, 0, 1, 0, 1],
                  [0, 0, 0, 1, 0]], dtype=torch.float32)

D = torch.diag(A.sum(dim=1))
L = D - A

eigenvalues, eigenvectors = torch.linalg.eigh(L)
print(f"Eigenvalues: {eigenvalues}")
print(f"Smallest eigenvector: {eigenvectors[:, 0]}")
print(f"Fiedler value (algebraic connectivity): {eigenvalues[1].item():.4f}")

# Verify: x^T L x measures smoothness
x = torch.tensor([1.0, 1.0, 1.0, -1.0, -1.0])  # two groups
smoothness = x @ L @ x
print(f"Smoothness of two-group signal: {smoothness.item():.2f}")
```

**JAX**

```python
import jax.numpy as jnp

A = jnp.array([[0, 1, 1, 0, 0],
               [1, 0, 1, 0, 0],
               [1, 1, 0, 1, 0],
               [0, 0, 1, 0, 1],
               [0, 0, 0, 1, 0]], dtype=float)

D = jnp.diag(A.sum(axis=1))
L = D - A

eigenvalues, eigenvectors = jnp.linalg.eigh(L)
print(f"Eigenvalues: {eigenvalues}")
print(f"Smallest eigenvector: {eigenvectors[:, 0]}")
print(f"Fiedler value (algebraic connectivity): {eigenvalues[1]:.4f}")

# Verify: x^T L x measures smoothness
x = jnp.array([1.0, 1.0, 1.0, -1.0, -1.0])  # two groups
smoothness = x @ L @ x
print(f"Smoothness of two-group signal: {smoothness:.2f}")
```

3. 对含有两个社区的图进行谱聚类。用 Fiedler 向量表示节点，并按向量分量的正负号将节点分组。

**PyTorch**

```python
import torch
import matplotlib.pyplot as plt

# Two communities of 5 nodes each, weakly connected
A = torch.zeros((10, 10))
# Community 1: nodes 0-4 (dense)
for i in range(5):
    for j in range(i + 1, 5):
        A[i, j] = A[j, i] = 1.0
# Community 2: nodes 5-9 (dense)
for i in range(5, 10):
    for j in range(i + 1, 10):
        A[i, j] = A[j, i] = 1.0
# One bridge edge
A[2, 7] = A[7, 2] = 1.0

D = torch.diag(A.sum(dim=1))
L = D - A
eigenvalues, eigenvectors = torch.linalg.eigh(L)

# Fiedler vector (2nd smallest eigenvalue)
fiedler = eigenvectors[:, 1]
communities = (fiedler > 0).to(torch.int32)

print(f"Fiedler vector: {fiedler}")
print(f"Clusters: {communities}")

plt.bar(range(10), fiedler.numpy(), color=["#3498db" if c == 0 else "#e74c3c" for c in communities.tolist()])
plt.xlabel("Node"); plt.ylabel("Fiedler vector value")
plt.title("Spectral Clustering via Fiedler Vector")
plt.show()
```

**JAX**

```python
import jax.numpy as jnp
import matplotlib.pyplot as plt

# Two communities of 5 nodes each, weakly connected
A = jnp.zeros((10, 10))
# Community 1: nodes 0-4 (dense)
for i in range(5):
    for j in range(i+1, 5):
        A = A.at[i, j].set(1).at[j, i].set(1)
# Community 2: nodes 5-9 (dense)
for i in range(5, 10):
    for j in range(i+1, 10):
        A = A.at[i, j].set(1).at[j, i].set(1)
# One bridge edge
A = A.at[2, 7].set(1).at[7, 2].set(1)

D = jnp.diag(A.sum(axis=1))
L = D - A
eigenvalues, eigenvectors = jnp.linalg.eigh(L)

# Fiedler vector (2nd smallest eigenvalue)
fiedler = eigenvectors[:, 1]
communities = (fiedler > 0).astype(int)

print(f"Fiedler vector: {fiedler}")
print(f"Clusters: {communities}")

plt.bar(range(10), fiedler, color=["#3498db" if c == 0 else "#e74c3c" for c in communities])
plt.xlabel("Node"); plt.ylabel("Fiedler vector value")
plt.title("Spectral Clustering via Fiedler Vector")
plt.show()
```

**说明：**Fiedler 向量的整体符号可以翻转，因此两组的标签 0 和 1 也可能互换；这不影响分组结果。

> 非 Python 实现不在本地学习路径中维护；可在[上游原文的 Jacobi（Rust）示例](https://github.com/HenryNdubuaku/intelligent-systems-compendium/blob/main/chapter%2015%20-%20graph%20neural%20networks/02.%20graph%20theory.md)中追溯。
