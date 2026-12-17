# U3 逐篇语义预审记录

日期：2026-12-14。审核者：Codex。此文件记录实际读取英文 target 与中文候选后的发现与判断，不是项目维护者签核，不改变 `draft`，不授权理论关联批准。自动结构检查与这里的内容判断分开记录；没有记录的条目不能据此推定已审。

现有逐篇预审覆盖 35 / 95 篇目标候选（向量、矩阵、微积分、统计、概率各五篇，加机器学习五篇和计算语言学五篇），关联预审覆盖 42 / 311 条（原有六条和十条，加统计/概率二十六条）。覆盖数包含发现证据不足、仍待修改或确认的条目，不是验收通过数；9 篇历史归档的逐项兼容确认仍待完成。当前最终包为 `/tmp/atlas-u3-review-20261214-final2`，`inventory.json` SHA-256 为 `b37972be9ee3369031085a0d63c9689a740a4097b75c5bfa0fcd71b391f0cbc8`，`associations.json` SHA-256 为 `d12a23c84352066c951ba87c4194ab34e5d9761077511047b3af371d9f4a2472`。下文批次描述中的 r28–r42 / r31–r35 是当时预审绑定的历史快照；结论只在对应候选与来源摘要匹配时适用于 final2，摘要不匹配须重新审核。覆盖数不自动迁移为最终包验收数。

## 第一批：向量五篇

范围：读取 r28 隔离包中五篇的完整 `target.md` 与 `candidate-zh.md`，包括公式、图示引用及全部 PyTorch/JAX 代码文本；发现修复写入 `translation-batches/01-vectors.json`。2026-12-13 的 r31 重建重新核对来源、结构及候选，五篇 `candidate-zh.md` 的 SHA-256 分别为：`01-vector-spaces` = `9b4c031d7eb98c5d75439fe6b81b7761b39e7510f0986f193e54c0891b5acf3a`，`02-vector-properties` = `7cf85a2647c9604b4b65508a3193d10760c35eabfbed29411c27fc62b74510e6`，`03-norms-and-metrics` = `00c14fa0dcfa51eee5655532a785336d1bc5fb35a8b21d7fb0644b1cb11f4ba1`，`04-products` = `f7cae449e69fa2b265fcc49d12dd57d1a40d9e4bb97bc69bdf829ac0bde0cddb`，`05-basis-and-duality` = `caf6a52fcc102bfcbef32f56d874e50fe79d69553a4c1698725b107ecf16258f`。未运行科学计算示例，也未视觉打开 SVG；这两项不得记作已验证。

### 向量空间

- ID：`theory/chapter-01-vectors/01-vector-spaces`。
- 英文定义、整数乘以 0.5 的反例、身高/体重/年龄表示、加法/缩放、封闭性、交换律、零元、逆元、两条分配律、标量结合律及单位元均有对应中文，教学顺序保持。
- 修复中文把向量加法说成放在另一向量的“尾部”的歧义。明确第二向量起点接第一向量终点，并以编者注标记原文 tail 问题。
- 修复“标量乘法方向保持不变”的无条件结论；编者注区分正标量、负标量与零标量，避免与同页反向缩放图和前文矛盾。
- 对人体观测、有限强度图像和音频的向量空间说法补充边界：数据嵌入环境空间，不代表合法数据集合本身对任意加法和缩放封闭。
- 修复分配律图后的“分量缩放”误译：原文是缩放两个向量之和，等于分别缩放再相加，而不是逐坐标的标量和。
- Python 两个任务各有 PyTorch/JAX 版本：分配律双方都是 `[8, 4]`；三维示例坐标与图注中的向量一致。只是手工推算和代码阅读，不声称运行或视觉验收。
- 数学符号表保留全部 19 行。`x = 2 ⇔ x² = 4` 依然依赖附加条件；中文显式保留该限制，不把它当作无条件等价。
- 结论：修复后继续等待维护者逐篇确认、图示与渲染验收；不标记 reviewed。

### 向量性质

- ID：`theory/chapter-01-vectors/02-vector-properties`。
- 模长公式、分量相等、平行系数正负、正交、线性相关/无关、稀疏与稠密、归一化及标准基的中文与 target 教学顺序对应。
- 既有中文编者注正确保留非零条件，指出正交不蕴含统计独立、线性相关不蕴含过采样、零向量不能归一化；这些不是本轮新增的来源变化。
- 发现逐分量相除判平行的代码只对给定的无零分母示例适用。新增紧邻任务的编者注，说明无穷/NaN 与零向量边界；保留上游代码逐字不变。
- 手工核对示例：`[3, 4]` 模长为 5；`[2, 4, 6] / [1, 2, 3]` 均为 2。未验证运行环境与库 API 的实际执行。
- 结论：需维护者确认和图示/渲染验收；不标记 reviewed。

### 度量与范数

- ID：`theory/chapter-01-vectors/03-norms-and-metrics`。
- $L_1$、$L_2$、$L_\infty$、一般 $L_p$、范数三性质、诱导距离、度量四性质和两个编程任务均有对应中文；中文补出 $p \geq 1$ 的必要范围。
- 简介声称介绍余弦距离但正文没有；既有编者注已明确此边界，没有补造来源内容。
- 汉明距离段的原文称其不能由任何范数导出；中文明确限制到二进制向量，指出此时等于差向量的 $L_1$ 范数，并标注原文错误。该限制不推及任意字母表或实向量。
- 手工核对例值：`[3, -4, 1]` 的 $L_1 = 8$、$L_2 = \sqrt{26}$；两向量差为 `[-3, 2, 2]`，欧氏距离为 $\sqrt{17}$、曼哈顿距离为 7。Python/JAX 文本分别实现这些表达式，未运行。
- 此篇无图片或 Mermaid；无需伪造图示验收。代码、公式实际渲染和维护者确认仍待完成。
- 结论：本轮未发现需要新增的正文编辑；不标记 reviewed，也不据此批准使用这篇的任何关联。

### 向量乘积

- ID：`theory/chapter-01-vectors/04-products`。
- 核对实内积三性质、点积的分量/几何定义、投影、余弦相似度、三维叉积、面积、右手定则、反交换、两个三重积及循环置换的公式和中文解释。
- 简介提及外积而正文没有；补充编者注说明实际范围，不编造外积正文。
- 补充实内积与复内积边界、固定模长才有同向最大点积、投影和余弦分母的非零前提。
- 既有中文已将标量三重积改为绝对值等于几何体积；补充明确编者注，避免把这一纠错伪装为来源原话。
- 保留上游代码，补注反余弦输入需限幅、零模长需排除、一般浮点正交不能精确等零。手工检查第一任务点积为 8，余弦为 $8/\sqrt{294}$；第二任务叉积为 `[0, 0, 1]`，确实分别与两个轴向量点积为零。未执行库代码。
- 一张点积 SVG 仅检查引用与图注文本，未视觉验收；结论为修复后继续待维护者确认。

### 基与对偶性

- ID：`theory/chapter-01-vectors/05-basis-and-duality`。
- 基的独立性与张成条件、维度、标准基、咖啡馆两套坐标、线性泛函两性质、对偶空间、Kronecker delta 校准、逆矩阵行作为对偶基等均有中文对应。
- 发现第一句基变换说明把 $P$ 与 $P^{-1}$ 的方向说反，而后续公式和代码正确。修复为 $P$ 将新基坐标映到旧基坐标，$P^{-1}$ 反向，并明确标记来源表述的歧义。
- 手工核对 $P$ 的行列式为 2，逆矩阵为半倍 `[[1, 1], [-1, 1]]`。新坐标 `[2.5, -0.5]` 重构 `[3, 2]`；两个逆矩阵行分别读取 2.5 与 -0.5，并与基向量满足单位矩阵校准。直接与 `[1, 1]` 点积得到 5，确实不是新坐标。
- 正交归一基的简化条件与两个任务的 PyTorch/JAX 文本一致；未执行。此篇没有图片或 Mermaid，不宣称完成真实代码/公式渲染验收。
- 结论：修复明确的方向错误，继续保留 draft，等待维护者逐篇确认。

## 第二批：矩阵五篇

范围：完整读取 r30 的五篇 target 与中文候选，覆盖全部数学块、图片引用、文字、PyTorch/JAX 及上游非 Python 链接。实际修订写入 `translation-batches/02-matrices.json`，并生成 r31 候选。`01-matrix-properties`、`02-matrix-types`、`03-operations`、`04-linear-transformations`、`05-decompositions` 的候选 SHA-256 依次为 `d1fae3f90ff5a125a1f86b00ea607d25274fcc5127a2da0944fec5117eab47a3`、`726b63d15b13072b2bd36dd54dc43111f404bc492d74b9c611d8eb989b602dc8`、`7fd44d2e2cbf47e6ff3d3178698bbadfe6becf59a99782fd3412ed74c9880165`、`82d2c9f4aba820822858c8669ec701c83d8850f1a2edade465384c9cbcc6c69e`、`40ef0e5a42b0b304d1b2f3bfb6672e05a41c7f1020894dd3703dd1e9ee392590`。只做了手工数学推导与代码文本核对；没有运行科学库、绘图程序、链接外部资源或打开 SVG 做视觉验收。r31 的结构校验与 Python AST 通过不证明这些事项。

### 矩阵性质

- ID：`theory/chapter-02-matrices/01-matrix-properties`。维度、元素、转置、迹、秩与秩-零度、列空间、行列式、余子式、逆、条件数、范数、正定性及两个任务均按 target 顺序对应。
- 保留既有迹示例的编者注：展示的是 $2\times3$ 矩阵，不能定义迹，也没有 $9$ 这个元素。新增迹须按代数重数计特征值之和；实矩阵可含复特征值。
- 手工核对：两个秩示例分别为 2 和 1；行列式例为 6；Frobenius 范数平方为 30；正定例在 $[1,-1]^T$ 处的二次型为 3。该单个样例不是正定性的证明，还需行列式 $2\times3-1=5>0$ 或等价判据。
- 条件数改为明确依赖范数，谱范数下正交矩阵为 1、$diag(1,10^{-8})$ 为 $10^8$。将“正定保证优化唯一最小值”限定到对称正定的二次目标；将 PSD 的零曲率与真正的平坦方向分开，并注明核矩阵需要满足相应核条件。
- 五张 SVG 只检查路径、图注及正文引用；没有视觉打开。两项 PyTorch/JAX 代码保留 target，没有声称执行奇异矩阵逆或实际结果。结论：Codex 预审发现已修复，仍不标记 reviewed。

### 矩阵类型

- ID：`theory/chapter-02-matrices/02-matrix-types`。方阵、单位、零、对角、对称、三角、正交、稀疏、置换、Toeplitz、循环、Hermitian、酉、幂等、幂零、布尔、Vandermonde、Hessenberg 和两项代码均与 target 对应。
- 简介列出而正文缺少的正定和随机转移矩阵明确标为范围边界。方阵“逆”补充双侧逆与长方矩阵单侧逆/伪逆的区别；幂等投影明确不自动是正交投影。
- 将对称矩阵“所有特征向量总是垂直”的误述限定为实对称矩阵存在正交归一特征向量基；重根下的任意选择不必正交。Vandermonde 插值补上节点互异及次数至多 $n-1$ 的前提。
- 置换矩阵例按左乘 $P[x_1,x_2,x_3]^T=[x_3,x_1,x_2]^T$ 手工核对；Toeplitz、循环与幂零示例对应。$Q$ 为 $45^\circ$ 旋转，代码的对称矩阵与正文数值不同但任务自洽。
- 两张 SVG 未视觉验收；代码未执行，浮点 `Q Q^T` 只应近似单位矩阵。结论：保留 draft 与维护者签核要求。

### 矩阵运算

- ID：`theory/chapter-02-matrices/03-operations`。加法、标量、矩阵-向量、矩阵乘法、Hadamard、外积、复杂度、CSR、线性方程、伪逆、前代/回代和两项任务均有对应。
- 把“每个神经网络层”的过度概括改为全连接层与注意力投影的常见形式；经典 $O(n^3)$ 与十亿次乘法限定为朴素算法。CSR 数值及 `[0,2,3,4]` 行偏移与 $3\times4$ 矩阵逐项一致，补充并不普遍更快的实现边界。
- 在外积既有注记中补上任一向量为零时秩为 0；SVD 的外积包含奇异值缩放，不把一般外积都误写成秩必为 1。保留伪逆满列秩条件，补充不应显式求正规方程的逆。前代和回代补非零主元条件。
- 手工核对：矩阵向量积为 $[17,39]^T$，$AA^T=[[14,32],[32,77]]$，苹果与香蕉价格分别为 1 和 3；任务二的行列式为 1，$x=[5,-6]^T$ 可还原 $[4,7]^T$。未执行 PyTorch/JAX。
- 此篇没有图片或 Mermaid；简介中的 Kronecker 积和广播仍只有简介提及，未新增正文冒充完整教程。结论：修复后待维护者确认。

### 线性变换

- ID：`theory/chapter-02-matrices/04-linear-transformations`。两条线性公理、标准基列、复合、旋转、缩放、反射、剪切、齐次坐标、退化、神经网络说明及两个绘图任务均有中文对应。
- 简介提及而正文缺少的投影、核与像已明确范围；线性映射的矩阵表示补有限维与双端基底约定。$ABx=A(Bx)$ 的顺序已写清，游戏平移例子注明需要齐次坐标的仿射表示，不能用普通二维线性矩阵代替。
- 正交矩阵行列式为 $\pm1$ 是必要而非旋转/反射的充分判据。退化矩阵补一般不可逆含义，避免把“任意特定向量的信息都不可恢复”绝对化。Transformer 注记补输入依赖注意力、softmax、残差、归一化，并限定模型名称举例的时间性。
- 手工核对 $90^\circ$ 旋转与两个反射/剪切公式。两个 PyTorch/JAX 任务对应绘制旋转向量和 $k=0.5$ 剪切正方形；未运行、未打开生成图，五张引用 SVG 也未视觉验收。
- 结论：候选已修复明显语义边界，不标记 reviewed。

### 矩阵分解

- ID：`theory/chapter-02-matrices/05-decompositions`。高斯消元、LU、Cholesky、特征分解、幂/逆/QR/Arnoldi/Lanczos、QR、SVD、PCA、核 PCA、Schur、NMF、谱定理及三项代码均覆盖。
- 三角求解补主元和相容性边界；LU 使用常见的 $PA=LU$ 约定，并明确求解时要对 $b$ 同步置换，避免沿用 $A=PLU$ 却只写 $Ly=b$ 的符号错位。
- Cholesky 的条件与浮点边界、非零特征向量、重根特征向量选择、幂迭代的严格主导模特征值、逆迭代的移位形式、QR 迭代的块收敛及秩亏 Gram–Schmidt 均已注明。
- SVD 的“旋转”改为可含反射的正交变换；低秩最优限定到谱范数和 Frobenius 范数。PCA 区分最大方差与任务重要性、平方重构损失与下游损失，标准化不再被写成无条件必需或贡献相等的保证。核 PCA 和 NMF 补隐式特征空间、pre-image、非负输入与唯一性边界。
- 手工核对消元例：第三步 $R_3-2R_2$ 会得到全零第三行；Cholesky 例乘积正确；特征值例 $[1,0]^T$ 对应 3。矩阵 $[[4,2],[2,3]]$ 的特征值为 $(7\pm\sqrt{17})/2$，正定时幂迭代趋近最大、逆迭代趋近最小。SVD 任务矩阵秩为 2，因此 $k=3$ 不应被误读为提供新的非零秩方向。没有执行这些代码或打开六张 SVG。
- 结论：编辑落实后仍是 draft；不能据此批准使用此篇的关联或宣称数值/视觉完成验收。

## 第三批：微积分五篇

范围：读取 r32 中 `chapter-03-calculus/01–05` 五篇的完整 target 与中文候选，覆盖全部正文、公式、图示引用和 PyTorch/JAX/Rust 代码。只做手工数学核对、代码文本和引用检查；没有运行代码、打开 SVG 或执行公式/图片渲染验收。

### 微分学

- ID：`theory/chapter-03-calculus/01-differential-calculus`。候选 SHA `587ba1b8b4376320292d53dc1cc27a3c560c1e5a1753f3b220031d5cde09405e`。斜率、极限、差商、求导法则、链式法则、常用导数表、洛必达法则及编程任务均按 target 顺序对应。
- 编者注覆盖可微性不要求整个邻域处处光滑、$f'=f$ 的函数族为 $Ce^x$ 而非唯一、洛必达还需检查导数之比极限存在，以及幂法则须限定在定义且可微区间。
- 上游把两个代码任务都编号为 2；候选按位置区分后续任务，未隐去或伪造重复编号。Rust/Jacobi 代码保留为链接性内容，不按 Python 工作区承诺维护。
- 手工核对 $f(x)=x^2$ 在 $x=3$ 的导数为 6；$(3x+1)^5$ 的导数为 $15(3x+1)^4$；$\sin(x^2)$ 的导数为 $2x\cos(x^2)$。未执行 PyTorch/JAX。
- 结论：继续 draft，待维护者逐篇确认、公式/代码渲染和图示验收；不标记 reviewed。

### 积分学

- ID：`theory/chapter-03-calculus/02-integral-calculus`。候选 SHA `724dbce7e7a79443bde8d04fa28829936543a80ca21400054e5ed277fcbb247f`。积分、Riemann 和、FTC、换元、分部、积分表及编程任务对应。
- 编者注补出 FTC 第二部分对连续性的要求，以及积分表中 $x\neq0$、$a>0$ 且 $a\neq1$ 等适用条件；未把这些纠错伪装成上游原话。
- Riemann 和编程任务的结构、区间、函数名与正文解释一致；任务保留 PyTorch/JAX 双版本。只做文本核对，未运行数值积分或绘图。
- 手工核对示例：$\int_0^1 x^2\,dx=1/3$；$\int_1^e 1/x\,dx=1$。未打开图像或执行代码。
- 结论：继续 draft，维护者签核仍是必要条件；不能据此批准使用此篇的关联。

### 多元微积分

- ID：`theory/chapter-03-calculus/03-multivariate-calculus`。候选 SHA `6c120265aff67b662004947c1d84997bae7136dbb2cd5dd018ecd73689086a08`。偏导、方向导数、梯度、Jacobian、Hessian、多元链式法则、三种微分和编程任务对应。
- 编者注覆盖非方阵 Jacobian 无行列式、示例实际接受两个标量参数、梯度垂直等高线需要梯度非零，以及 NumPy 本身不提供自动微分。
- 候选补出方向导数须使用单位向量；自动微分误差受浮点舍入影响，不宣称数学精确。`jax.grad` 的 `argnums` 与标量参数匹配；最小 autodiff 引擎任务保留链式法则和累加语义。
- 手工核对：$f(x,y)=x^2y+3x-2y$ 在 $(1,2)$ 的梯度为 $(7,0)$；示例最小引擎中 $f=21$，$df/dx=13$，$df/dy=9$。未运行代码。
- 结论：继续 draft，待维护者确认、渲染和图示验收；不标记 reviewed。

### 函数逼近

- ID：`theory/chapter-03-calculus/04-function-approximation`。候选 SHA `f6b9110d554dc20076caa3ef08e27d2cc21feee0d795db9db829ffaa3606bd68`。Taylor 展开、幂级数、收敛、Fourier 级数简介、多项式逼近及编程任务对应。
- 编者注指出 $e^{0.5}$ 只有前两位小数可靠、收敛半径内级数不一定逐点等于原函数、比值判别法要求极限存在、Lagrange 余项要求足够阶导数；通用逼近定理限定紧致定义域。
- 上游对 Fourier 级数只有简介提及；候选保留范围边界，不补造完整教程。三个编程任务的 PyTorch/JAX 文本与 target 对应。
- 手工核对：$\sin x$ 在 0 的一阶 Taylor 展开为 $x$；$e^{0.5}=1.6487\ldots$。级数截断误差和收敛条件未做程序化验证。
- 结论：继续 draft；渲染验收和维护者逐篇签核仍缺，不标记 reviewed。

### 优化

- ID：`theory/chapter-03-calculus/05-optimisation`。候选 SHA `159010024052aa7eb0f3eda943b5823689a6426eae06db6b9bb963ae5b7d7938`。零点、临界点、二阶判别、凸性、牛顿法、拉格朗日乘子、KKT、一阶/二阶方法及编程任务对应。
- 编者注覆盖凸函数全局最小值不一定唯一、牛顿法驻点不一定是极小值、KKT 还包括驻点/可行性/互补松弛等条件，以及固定学习率只迭代 20 次不会精确到达 $(5,5)$。
- 手工核对：$f(x)=x^3-3x$ 的临界点为 $\pm1$，二阶导数分别为 $-6$ 和 $6$；牛顿法求 $\sqrt5$ 时 $x_1=2.25$；拉格朗日示例得 $x^2=2y^2$ 并满足单位圆约束。未执行 PyTorch/JAX。
- 五张 SVG 只检查正文引用和路径文本，未视觉验收；结论为继续 draft，不据此批准使用此篇的任何关联。

## 第四批：统计五篇

范围：完整读取英文 target 与中文 candidate，修订后以 r35 的 `candidateSha256` 绑定以下五篇。覆盖正文、公式、数值例子、PyTorch/JAX 代码文本、图片与章节引用；修复写入 `translation-batches/04-statistics.json`。Python 保留冻结 target 的原始内容，未运行代码或模拟，也未真实打开 SVG、执行浏览器公式与图片渲染验收。五篇均无 Mermaid，不能据此推定其他篇的 Mermaid 已验收。

### 统计学基础

- ID：`theory/chapter-04-statistics/01-fundamentals`。候选 SHA `9776922663d449468784c017e028cbb9a8732dc9d9cc94d9f69b8e82e1a9b06f`。
- 核对总体/样本、经验分布与理论分布、随机变量、PMF/PDF/CDF、期望、中心矩、偏度与峰度。原有 CDF 与 CLT 编者注明确补充范围，不把简介列举当成原文已完整讲解。
- 手工核对公平骰子期望为 3.5，加载骰子为 3.9；数据 `[2,4,4,4,5,5,7,9]` 的均值为 5、总体方差为 4，标准化三阶矩为 `42/64 = 0.65625`，四阶矩为 `356/128 = 2.78125`。
- 发现代码的 `where="mid"` 把阶跃画在相邻点中间；补注严格骰子 CDF 应在整数处跳跃且右连续。六段 Python 只核对文本及上下文，不把绘图当成 CDF 定义的运行验证。三张 SVG 只检查引用。
- 结论：预审发现已记录并修复，继续 draft；数值手算不替代模拟或维护者签核。

### 统计量

- ID：`theory/chapter-04-statistics/02-measures`。候选 SHA `eab908feaaade1f09b5ca4a0bc0302baffcb0969d92b0c8000ff97a4575834dc`。
- 核对方差/标准差、平均绝对偏差、四分位数、IQR、z 分数、相关系数、几何平均与 EMA；保留协方差只在简介出现的边界，不把平均绝对偏差与中位数绝对偏差混用。
- 补注贝塞尔修正的独立同分布、有限方差与样本量条件，以及无偏方差不推出无偏标准差；区分正文的样本估计与代码的总体型方差。手工核对任务数据均值为 6、总体方差为 3、MAD 为 1.4，z 分数无单位。
- 发现两次 `argsort` 的秩实现未处理并列值；补注一般 Spearman 需平均秩，Pearson 常数输入的分母为零。八段 Python 与三张 SVG 均只做文本/引用检查，未执行或视觉验收。
- 结论：继续 draft；不能据此批准音频指标或推理 SLO 等关联的专门工程语义。

### 抽样

- ID：`theory/chapter-04-statistics/03-sampling`。候选 SHA `d1b4cde2c185a2ef2247e5e83585cc8e3c41c29c677bac722a44268ce2539073`。
- 核对抽样方法、代表性、偏差、标准误与 CLT；保留 LLN 和 bootstrap 属于显式编者补充的边界。手工核对独立同分布下样本量四倍时 `SE` 减半；CLT 对应标准化均值，而非原始观测变成正态。
- 补注有限总体无放回抽样的修正以及相关/聚类观测限制。分层方差优势限定到示例设计，一般估计须按总体层占比加权。
- 发现 JAX 在生成总体后重复消费随机键，不同面板又重复拆分同一键；另一个分层任务也复用已使用键。补注这些面板不能计作独立随机实验，不改写源代码掩盖问题。
- 六段 Python 与两张 SVG 仅文本/引用检查。结论：继续 draft；未验证随机模拟结果、图示或维护者签核。

### 假设检验

- ID：`theory/chapter-04-statistics/04-hypothesis-testing`。候选 SHA `de276e1cfc9140a82dbc89ceaac7d681a535ada2524dbd342792e1944929bf87`。
- 核对零/备择假设、显著性、p 值、两类错误、功效及常见统计量；p 值不能读作零假设为真或系统提升的概率。保留参数由样本估计时 KS 检验限制，以及交叉验证折间相关的边界。
- 手工核对螺栓例标准误为 0.15，z 为 2，双侧 p 约 0.0455，拒绝结论与 0.05 阈值一致；只核对解析结果，未执行代码。
- 发现合并方差使用总体型方差低估标准误；U 统计量未处理并列值且方向须约定。补注只打印 t/U、不计算 p 值的程序不能证明检出了显著差异。
- 六段 Python 与两张 SVG 未做运行或视觉验收。结论：继续 draft；基准卡的实验污染、基线选择等仍须实践端证据。

### 统计推断

- ID：`theory/chapter-04-statistics/05-inference`。候选 SHA `c95c443dea3791af0433efafa757d76de3f4d48ca2a2fe0a6bf7a6581985262d`。
- 核对置信区间、误差范围、功效分析、蒙特卡洛与实验设计。导语中的 MLE、矩估计与回归没有正文展开；交叉验证/消融与统计实验设计的关系只作类比。
- 手工核对身高例误差范围约 2.2175 cm，区间约 `[167.78,172.22]`；补注 t 区间精确覆盖依赖独立正态样本，未知总体方差本身不是充分条件。
- 发现功效示例把单样本公式用于两个独立等方差等样本组。按代码临界值计算为 125.44、向上取整每组 126，此时双侧 z 检验理论功效约 0.51；等组设计应乘以 2，得到 250.88、每组 251。该解析核对不声称已运行有限次随机模拟或复现其输出。
- 八段 Python 与两张 SVG 只检查文本、引用和上下文。结论：继续 draft，等待运行/视觉验收及维护者签核。

## 第五批：概率五篇

范围：完整读取五篇英文 target 与中文 candidate，初审以 r35 候选摘要绑定；概率概念的两处边界随后修订，以下更新为 r40 摘要。分布、贝叶斯、信息论与概率概念的修复写入 `translation-batches/05-probability.json`；计数未新增正文编辑。保留全部目标 PyTorch/JAX 代码文本，未运行科学库或模拟，未打开 SVG 或做真实渲染验收；五篇无 Mermaid。章节引用只核对冻结源的范围，不声称核验外部链接时效性。

### 计数

- ID：`theory/chapter-05-probability/01-counting`。候选 SHA `06ada7c5921f0ecb0b8827dde0b90378b4c6c47c218cf3c1e6aaf852bccdb2e7`。
- 核对乘法/加法规则、容斥、阶乘、排列、组合、可重复组合与概率计数；排列/组合须区分顺序和是否放回，按有利数除总数计算概率还须基本结果等可能。
- 手工核对 `P(10,3)=720`、`C(10,3)=120`、比值为 `3!=6`，委员会 `C(8,3)C(6,2)=840`，四种口味选三球有 `C(6,3)=20` 种。
- 八段 Python 的计数/枚举任务与上下文对应；既有编者注说明第一任务没有提供所要求的直接连乘实现。浮点阶乘示例不意味着任意大整数都可精确计算。两张 SVG 仅核对路径、图注与引用。
- 结论：本轮没有新增正文修复，继续 draft；不把代码阅读计作枚举运行结果。

### 概率概念

- ID：`theory/chapter-05-probability/02-probability-concepts`。候选 SHA `118b45132c0948e98a62d43614b6f186320c61a0869509fb2116579b4ad1ff70`。
- 核对样本空间、事件、互斥、加法、联合/边际/条件概率、独立性、Bayes、全概率及链式法则。条件概率的分母须正，非零概率的互斥事件不能独立；`p^n` 要求各步独立且成功概率相同。
- 手工核对至少一次正面为 `31/32=0.96875`；医疗例阳性率为 0.1085，阳性后患病概率约 0.08756。既有编者注明确 95% 是敏感度，总准确率约 90.05%。
- 已修订两处边界：将开头的概率 0/1 描述限于本篇有限离散示例，并明确一般概率空间中零概率事件未必为空、概率 1 为几乎必然；不再把频率主义与贝叶斯推断概括为“只给点估计”与“完整分布”的输出分类，说明二者都可报告点估计、频率主义也可给区间或分布。
- 八段 Python 仅核对源文与上下文，三张 SVG 未视觉验收。结论：上述残留问题已落实到候选，继续 draft，等待运行/视觉验收与维护者确认。

### 概率分布

- ID：`theory/chapter-05-probability/03-distributions`。候选 SHA `44daecf38b3b6e8c468c925f95354cea84a6270fc1ccd8c3ee77705e3b303fc9`。
- 核对分布公式、支持集、参数、均值/方差及代码任务。补注离散/有 PDF 的连续分布不是穷尽分类、均匀分布的等长区间解释、正态参数范围、标准化 CLT 和 MSE 概率解释。
- 负二项区分总试验次数 `X` 与失败次数 `Y=X-r`；前者方差/均值为 `(1-p)/p`，不恒大于 1。Gamma 的“第 α 个事件”解释限定整数形状参数。
- 手工核对二项例 `C(8,6)0.7^6·0.3²≈0.29648`，Beta(2,5) 均值 `2/7`、方差 `10/392`、右偏，Beta(5,2) 左偏。保留代码里反向图例并以编者注纠错；JAX 在 `[0.01,0.99]` 上积分归一化，不能当作完整 Beta 密度，端点附近质量可能显著。
- 八段 Python 与三张 SVG 未执行/视觉验收。结论：继续 draft；GMM 的 EM 迭代与异常阈值不因高斯基础而成为本篇已展开内容。

### 贝叶斯方法与序列模型

- ID：`theory/chapter-05-probability/04-bayesian`。候选 SHA `3c883e9543cdcfb5c7eb79558c5f36a43b5e466543d8517c3bcf1dd47d4d44a2`。
- 核对 MLE、MAP、Beta 共轭、完整后验、Markov、HMM、Viterbi、前向后向、Baum–Welch 与 CRF。补注高斯先验对应 L2 惩罚的系数约定，权重衰减的更新等价性不能泛化到一般自适应优化器。
- 手工核对硬币 MLE 为 0.7、MAP 为 `8/12`，后验 Beta(9,5) 均值为 `9/14`；MAP 的内部众数公式保留参数条件。
- Markov 矩阵示例限定有限状态且时间齐次，核对各行非负且和为 1、行向量右乘约定与平稳方程；修正“第 1 章矩阵乘法”的章节引用。Viterbi 雨伞例最优路径为雨/雨/晴、联合概率 0.06804，不能读成整段观测似然。
- 补注非空序列及长序列应在对数域避免下溢；八段 Python 与三张 SVG 未执行/视觉验收。结论：继续 draft；MCMC 在正文中是用途介绍，不等于给出了 MH 接受率与混合诊断推导。

### 信息论

- ID：`theory/chapter-05-probability/05-information-theory`。候选 SHA `cec48ec78b257f69ec326ba20e7fa8c5656a0004739bc4676efd74a93e9309ce`。
- 核对自信息、熵、差分熵、互信息、交叉熵、KL、压缩和 VAE；保留比特/纳特换底、像素相关性、模式覆盖/寻求依赖近似族等已有边界。
- 手工核对公平硬币熵为 1 bit、有偏硬币 `p=0.9` 约 0.469 bit、公平骰子约 2.585 bit，固定真实分布下 `H(p,q)=H(p)+KL(p∥q)`；one-hot 交叉熵化为真类负对数。
- 补注差分熵可负且依赖坐标尺度；KL 中 `p>0,q=0` 为无穷，对 `q` 数值截断不等于精确 KL，也不自动重新归一化。
- VAE 重建项应是观测模型负对数似然，Bernoulli 对应 BCE，固定方差 Gaussian 对应平方误差加常数；先验不必是标准正态，不能把一般重建项一概称为交叉熵。
- 八段 Python 与两张 SVG 未执行/视觉验收。结论：继续 draft；log-sum-exp、标签平滑、β 扫描等实现细节须分别从实践端取证。

## 第六批：机器学习前两篇

范围：完整读取两篇冻结英文 target 与中文候选，核对正文、公式、数值例子、Python 文本及图片引用。修订在 r38 重建后通过普通结构校验，r40 保持相同候选摘要。传统机器学习编辑写入 `translation-batches/06-machine-learning.json`，基于梯度的机器学习编辑统一登记于主文件 `translation-edits.json`，避免同一 ID 在两个批次重复登记。没有运行科学计算或训练代码，没有视觉打开 SVG、验收浏览器公式渲染；两篇无 Mermaid。

### 传统机器学习

- ID：`theory/chapter-06-machine-learning/01-classical-machine-learning`。候选 SHA `cee55eef52ee9cb4d6abab177eef715214381bfb3c486b1e5057fe592b019c81`。
- 核对监督/无监督/强化学习、生成/判别、朴素贝叶斯条件独立与平滑、决策树/集成、K-Means/GMM 以及硬/软间隔 SVM 和核技巧。导语的 k-NN/PCA 未展开，既有编者注保留；GMM 与 K-Means 的小方差极限、EM 似然不下降及 SVM 凸性/唯一性边界也保留。
- 手工核对二类各半的基尼不纯度为 `1-2·0.5²=0.5`、熵为 1 bit，信息增益按子节点样本比例加权；AdaBoost 的二分类弱学习器错误率为 0.5 时权重为 0。不能把这些特例推广为任意类别数的结论。
- 新增三项任务边界：高斯朴素贝叶斯例没有与 scikit-learn 分类器对比，训练准确率不代表泛化；树例只搜索单次分裂，没有递归建树，代码的 `information_gain` 实为基尼下降；K-Means 只画最终结果，未逐次可视化且没有空簇处理。
- 八段 PyTorch/JAX 与五张 SVG 均只做文本/引用检查；Python 与 target 逐字一致并通过 AST，不表示实际训练、绘图或数值验收通过。结论：继续 draft，待维护者逐篇签核与运行/视觉验证。

### 基于梯度的机器学习

- ID：`theory/chapter-06-machine-learning/02-gradient-machine-learning`。候选 SHA `afcdbc2dc2310fba15de84005dc6dcbc244ac1faea1289132f66824c98bf0086`。
- 核对线性/逻辑回归、MSE/BCE、反向传播、SGD/Nesterov/Adagrad/RMSprop/Adam/AdamW/LION/Muon、正则化、分类指标、交叉验证、学习率调度与调参。Muon 短程正交化、WSD 与 Schedule-Free AdamW 的收益仍限定在源文条件和实验描述，不把它们写为任意非凸问题的收敛保证。
- 新增导语边界：正文未展开 softmax 分类。正规方程维度按设计矩阵列数计算，追加偏置列后为 `d+1`；保留满列秩与数值条件约束。梯度下降的山谷直觉改为“尝试抵达”，明确驻点、初始化、学习率及停止准则限制。
- 手工核对平方误差梯度的维数与正规方程一致，`σ(0)=0.5`、`σ'(0)=0.25`；固定真实分布时 `H(p,q)=H(p)+KL(p∥q)`，one-hot 真类概率 0.8 的自然对数交叉熵约为 0.2231。修订“交叉熵是额外信息量”的表述，避免与 KL 混淆；偏差–方差分解限定为回归平方误差。
- 八段 PyTorch/JAX 与六张 SVG 未做运行/视觉验收；随机数据、优化收敛、优化器内存与性能均没有实测结论。结论：继续 draft，不因公式手核或结构通过而批准其关联。

## 第七批：机器学习后三篇

范围：完整读取三篇冻结英文 target 与中文候选，核对正文、公式、边界表述、Python 文本及图片/章节引用；全部候选绑定 r42 `candidateSha256`。修订统一登记于 `translation-edits.json`，r42 制作与普通来源/结构校验通过。没有安装或运行 PyTorch、JAX、科学库、模拟或训练程序，没有打开 SVG、验收浏览器公式渲染；三篇无 Mermaid。

### 深度学习

- ID：`theory/chapter-06-machine-learning/03-deep-learning`。候选 SHA `78171fedc1c832e7145fd0703068892ebb005c8e8b13f4e968a1090c5abcac87`。
- 核对感知机、MLP、激活函数、损失/优化、正则化、CNN、RNN/Transformer、训练诊断、自编码器与生成模型，以及目标新增 SwiGLU、RMSNorm、DEQ 等内容的中文对应。
- 补注通用逼近定理需满足激活函数等定理条件；“指数级更少参数”只针对特定函数族与比较条件，不能泛化为表示任意同一函数都必然更省参数，也不保证有限样本训练能找到该表示。归一化后的零均值/单位方差不是所有方法的保证，尤其 RMSNorm 不减均值。
- 澄清自注意力置换等变性是重排输入对应重排输出，不是不同词序在任何位置都得到相同表示；位置编码、顺序相关掩码和置换不变聚合会改变这一结论。FlashAttention 分块重算以减少内存访问和中间矩阵存储，但不消除固定隐藏维度下标准稠密注意力的二次算术量。
- VAE 的平方重建项对应固定方差高斯观测模型的负对数似然；其他观测模型不同，任务中的确定性自编码器不是 VAE。JAX 手写卷积未翻转卷积核，实为互相关；`jnp.convolve` 会翻转核，在反对称核 `[-1,0,1]` 下符号相反，候选不再把 `Outputs match` 说成应然结果。
- PyTorch/JAX 代码仅做文本和上下文核对，通过制作器的 AST 门禁不代表执行或数值验收；激活函数 SVG 未视觉验收。结论：继续 draft，待维护者逐篇签核。

### 强化学习

- ID：`theory/chapter-06-machine-learning/04-reinforcement-learning`。候选 SHA `0ce089aae34ff2f5789455c8ce818ecf07db70e761667841ad7503b8a9c468e0`。
- 核对 MDP、动态规划、TD、SARSA/Q-learning、REINFORCE、Actor-Critic、PPO/DPO 及目标新增 SimPO、KTO、GRPO、RLVR 内容。MDP 五元组的既有编者注保留。
- 补注策略迭代最优收敛需要有限状态/动作、有界奖励、折扣因子小于 1 和准确策略评估；近似评估与函数近似不直接继承保证。真正终止时的 TD、Q-learning、SARSA、DQN 和 Actor-Critic 目标应移除下一状态自举项。
- Q-learning 的收敛条件补充覆盖和学习率序列等前提，不保证有限训练或神经网络近似收敛，也不保证总是比 SARSA 快；取最大值仍可能高估。REINFORCE 基线保持无偏需要不依赖当前采样动作并在策略梯度项中视为常量。PPO 公式是要最大化的 surrogate objective，用梯度下降实现通常取负号；clipping 不硬限制真实概率比，也不保证每次更新稳定或性能单调提升。
- 任务边界补充：Q-learning 示例终止时仍写出下一状态项，本例因目标 Q 为零而恰为零，不能推广；学习曲线窗口满后 21 项除以 20。JAX REINFORCE 的 `grad_log_pi` 实为 `-probs - one_hot(action)`，与注释相反，正奖励时会降低所选动作相对 logit；奖励平滑满窗后 51 项除以 50。保留源代码以便追溯，不把它记作正确训练结果。
- 六段 PyTorch/JAX 与新增 GRPO SVG 仅做文本、AST 和引用检查，未运行或视觉验收。结论：继续 draft，待维护者逐篇签核。

### 分布式深度学习

- ID：`theory/chapter-06-machine-learning/05-distributed-deep-learning`。候选 SHA `d871445b4a6fcb2f3a57bc5b6b657180a388fa4cec17f6c9de1c30b8ccc8bdb8`。
- 核对内存/精度、数据/张量/流水线/上下文/专家并行、通信、缩放定律、MoE、容错与梯度累积，以及目标新增 FP8、Zero-Bubble、Ring Attention、推理/测试时缩放和专家并行内容。
- 修正全连接层 FLOPs 的解释：每个输出元素沿输入维度做约 `d_in` 次乘加，不是各一次乘法和加法；总公式按 2 FLOPs/乘加近似。混合精度不表示所有参数、梯度和激活都低精度，梯度内存减半取决于实现；FP8 收益也限于格式和硬件条件。
- 明确同步数据并行等价于完整大批量需要可加损失、正确样本加权等条件；BatchNorm、不等分片和浮点归约顺序会破坏完全等价。梯度累积需按总样本数归一化，BatchNorm 与更新/裁剪时机也影响等价性。
- Ring all-reduce 的 `2(N-1)/N` 是单设备发送量，接收量相同；发送与接收合计要加倍，通信时间仍受阶段、延迟、拓扑和带宽影响。MoE 的“约 13B 参数”区分单 token 与整批；整批可能访问全部专家，且有路由/通信成本。Gradient checkpointing 约 33% 训练计算增加的推导来自反向重算前向激活，收益依赖分段与实现，不是固定值。
- 数据并行任务只是单进程虚拟分片，不是真实多 GPU all-reduce；JAX 复用同一随机键生成特征和噪声。MoE 任务先计算全部专家再 gather Top-K，只演示加权选择语义，`Expert usage` 是平均门控概率，不是稀疏计算或实际调用负载。三段 PyTorch/JAX 和相关 SVG 未执行/视觉验收。结论：继续 draft，待维护者逐篇签核。

## 第八批：计算语言学五篇

范围：完整读取 r42 中第 07 章五篇冻结英文 target 与中文候选，核对正文、公式、边界表述、Python 文本及图片/章节引用；候选均绑定 r42 `candidateSha256`。修订统一登记于 `translation-edits.json`，重复的 `translation-batches/07-computational-linguistics.json` 已删除。没有安装或运行 PyTorch、JAX、科学库、模拟或训练程序，没有打开 SVG、验收浏览器公式渲染；五篇无 Mermaid。

### 语言学基础

- ID：`theory/chapter-07-computational-linguistics/01-linguistic-foundations`。候选 SHA `b81da62bf757c365f60398462e4b4a85af5b08d91ea0085ead4617cf924e5097`。
- 词素树图注改为英文 `unhappiness` 的 `un-`、`happy` 与 `-ness`，并核对图示引用；黏着语和模板形态补充这是相对概括，具体语言或词形可以混合多种机制。
- 依存树有助于分析语义角色，但句法关系与语义角色并非一一对应。WSD 的上下文嵌入能改善消歧，不保证所有语境都完全消歧。
- 只做文本、结构、公式和 AST 级预审，图示与渲染仍待维护者验收；结论继续为 `draft`。

### 文本处理与经典 NLP

- ID：`theory/chapter-07-computational-linguistics/02-text-processing-and-classic-nlp`。候选 SHA `341f6f1fecce745e36b075644c7752ae46368059bc655f304a651b44913820cf`。
- 编辑距离公式改为正常数学块，并修正章节引用；词表规模保留 30,000–50,000、100,000–256,000 等经验范围，同时明确它取决于模型、语言和词元器，推理速度不能只由词表大小推断。
- HMM 标签序列公式补初始和终止边界项。BIO 约束不是普通 CRF 自动硬编码的绝对规则，若要解码时排除非法序列需显式施加转移约束。
- 只做文本、结构、公式和 AST 级预审，未运行代码或验收渲染；结论继续为 `draft`。

### 嵌入与序列模型

- ID：`theory/chapter-07-computational-linguistics/03-embeddings-and-sequence-models`。候选 SHA `8c90653d8dcce21bbcaf2fba42fd325199c6f807b35aa92c2e4b44eaea5f9361`。
- CBOW/Skip-gram 补充完整训练目标应对局部条件概率取对数并对窗口求和；Word2Vec 类比明确为依赖语料、训练设置和评价方式的经验现象，不是普遍保证。
- 双向 RNN 不能直接用于标准左到右自回归建模，但可用于掩码建模、离线编码和序列标注。ELMo 的低层句法、高层语义是经验倾向，不是所有任务的严格层级定律。
- 本篇没有新增正文差异，仍完成文本、结构、公式和 AST 级预审；未运行代码或验收渲染，结论继续为 `draft`。

### Transformer 与语言模型

- ID：`theory/chapter-07-computational-linguistics/04-transformers-and-language-models`。候选 SHA `db4293cda69babacd8e235725b50fac406f2530280fcbe918f64e2f29f593dd4`。
- RoPE 旋转式依赖位置索引、偶数维配对和频率定义，位置差的相对性质依赖对应的点积结构与共享旋转约定，不能脱离这些条件泛化。
- Chinchilla 的约 20 tokens/parameter 是计算最优预训练的经验范围，不能当作所有部署目标的固定规则。MoE 的计算与负载均衡说明补上路由、通信、容量和离散 top-k 前提。`pass@k` 估计限定生成样本独立同分布且从 `n` 个样本无放回抽取 `k` 个。
- 只做文本、结构、公式和 AST 级预审，未运行训练/评估代码或验收渲染；结论继续为 `draft`。

### 高级文本生成

- ID：`theory/chapter-07-computational-linguistics/05-advanced-text-generation`。候选 SHA `bf5d892277e1a8804a7d92d34f6aacc9844816a76c2bfd98aa004574170f42a9`。
- D3PM 行向量乘法约定已明确；DPO 的等价说明限定在相同参考模型、温度和奖励参数化等条件下。RoPE 插值只在特定缩放和训练/推理条件下有效，不能作为任意长上下文保证。
- SSM/SSD 的展开式补上奇异状态转移矩阵边界，Mamba 的 `Δ` 解释限定为离散化步长或时间尺度参数。Gated DeltaNet 展开式修正为 `S_{t-1}[α_t I - α_t β_t k_t k_t^T] + β_t v_t k_t^T`，并明确这是对冻结来源公式的编者修正。
- 推测解码的分布保持结论限定接受规则和 draft/target 条件；MLA 的缓存比例限定具体压缩布局。循环深度的泛化收益依赖训练、停止和评估条件。FP8 结论限定到 DeepSeek-V3 的具体格式、缩放和硬件实验条件。
- 只做文本、结构、公式和 AST 级预审，未运行科学代码或验收 SVG/浏览器渲染；结论继续为 `draft`。

## 关联预审：向量与矩阵前六条

范围：读取 r31 关联包中六条关联的完整 `candidate.yaml`、`practice-target.md`、`practice-zh.md` 与 `theory-target.md`，核对实践锚点、理论锚点、双端 revision/SHA-256，以及候选的 `context`、`intuition`、`key_points`、`application` 和 `check_question`。下列结论只区分实践证据与理论证据，不改变候选的 `status: draft`、`semanticReview: pending`、`associationApproved: false` 或 `pending-two-source-review`。实践课程对其整张卡的正确性不构成该理论篇的证据；关联批准仍须维护者双来源签核。

### `01-math-foundations/01-linear-algebra-intuition/vector-products.yaml`

- r31 指纹：候选 YAML `21de08d4e7216dba56c08894435a07d079f85ef584b73329eabab37e3dd75ff1`；实践英文 `f8bd6e7a8cd337ba0cb2d90a8acddb60b32c58d4dd5d27ae451181772267410c`；实践中文 `9e17fefe112c3cd68a3d16bc0a16ef2c65001d531b904d965d38b08e317d2f92`；理论 target `4a1adfa4f92597f94e58288e30d90dc5c6a370df56667ba1185ed4da8f091657`。
- 实践锚点“点积衡量相似度”及其上下文由点积、投影、余弦相似度组成；理论 `04-products` 的分量/几何点积、投影、余弦相似度和零点积正交判据可直接支持候选中对应要点。
- 理论正文补出了复内积、零向量、投影与余弦分母非零等边界；实践课程另含向量空间、矩阵变换、线性无关、秩、Gram-Schmidt 与 LoRA 等内容，这些不应记作本条理论证据。
- 理论简介提及外积但正文没有完整外积教程，候选也未把外积计作证据；不能把简介扩展成完整落点语义。
- 结论：主题绑定合理、候选要点在理论支持范围内，但仍是待维护者双来源签核，不批准。

### `01-math-foundations/01-linear-algebra-intuition/vector-spaces.yaml`

- r31 指纹：候选 YAML `0054967c1a77872e3016a3333674e00353515a902995fa19f10588f7c3a3b09c`；实践英文 `f8bd6e7a8cd337ba0cb2d90a8acddb60b32c58d4dd5d27ae451181772267410c`；实践中文 `9e17fefe112c3cd68a3d16bc0a16ef2c65001d531b904d965d38b08e317d2f92`；理论 target `22aa4ba123b765fa50ed2df63aa7c5ac70888a4b061866a7fe1f6d0d1cb7250a`。
- 实践锚点“向量既是点，也是方向”对应理论中坐标表示、特征向量、向量空间、加法/缩放、基与维度；候选将 AI 表示、空间结构与坐标依赖作为核心语义，与理论正文一致。
- 理论中文候选已对“数据集合是否一定封闭”补边界：把对象编码成向量不等于该数据集合对任意加法和缩放封闭。这条边界应在签核时保留。
- 实践课程后续的矩阵变换、线性无关、秩、投影、Gram-Schmidt、注意力与 LoRA 属于实践整篇范围；理论 `01-vector-spaces` 不能作为这些主题的完整证据。
- 结论：候选保留为待维护者双来源签核；签核应限定在向量空间与向量表示基础，不应扩展为整篇实践课程覆盖。

### `01-math-foundations/14-norms-and-distances/norms-and-metrics.yaml`

- r31 指纹：候选 YAML `9ad5194af1ca0282eaafd735a0e9c437c1ac9fc52f741e577d81d0a49aa3869f`；实践英文 `b680d4daed465667166c76e5cc1b4e2a1b2ab2332ee584b2562d495e8adeb7d7`；实践中文 `e173c1f66882c5b58fa295d17b485109982eb9aa5fc79a16a932aafdcb2e7bec`；理论 target `f64631d6362627a59b5267bc68dc1b15725b606d64a51055d7411800c9888d93`。
- 理论 `03-norms-and-metrics` 直接支持 $L_1$、$L_2$、$L_\infty$、一般 $L_p$、范数性质、范数诱导距离与度量性质；候选围绕这些基础展开是合理的。
- 实践课程另含余弦、Mahalanobis、Jaccard、编辑距离、KL、Wasserstein、近似最近邻等大量内容。理论正文没有逐项展开这些主题，不能宣称理论篇完整支持整张实践卡。
- 理论简介提到余弦距离，但正文主要覆盖范数与度量，并未完整展开余弦距离；关联证据范围不应从简介推定。汉明距离的正文边界也只应按候选中的限定理解。
- 结论：受限支持/需确认。可作为候选保留，但签核时必须把理论证据限定到范数与度量基础；不批准为整卡完整绑定。

### `02-ml-fundamentals/05-support-vector-machines/margins-and-norms.yaml`

- r31 指纹：候选 YAML `49c59ca9de651611af45911b2dee0753a3bd3ce92ce13db84655e17a0c311033`；实践英文 `ffd0796857de5f9cfbcb5e5c5396f3d07c8379585fc271502d2b06a285b7999e`；实践中文 `b1ff083742d806e723254057ca78434bf428c33fa652c412afa8f0700e70998e`；理论 target `f64631d6362627a59b5267bc68dc1b15725b606d64a51055d7411800c9888d93`。
- 实践锚点“最大间隔分类器”主要来自实践源，覆盖 SVM margin、支持向量、hinge loss、软间隔、核技巧等；这些主题不在理论 `03-norms-and-metrics` 正文中。
- 理论篇只支持候选中涉及的范数、归一化和几何距离基础，可帮助解释“点到边界的距离”这一局部概念；它不支持 SVM 分类器本身的推导或实现语义。
- 结论：理论支撑范围有限但主题关联合理。候选保持待双来源签核；签核必须明确局部支持，不得记作理论对整张 SVM 卡的完整支持。

### `02-ml-fundamentals/06-knn-and-distances/distance-metrics.yaml`

- r31 指纹：候选 YAML `fafdc03ee503d549898a4c8e0c7a86815c4b56c758c8513b97f6fdf2da4f1fe3`；实践英文 `0fff81d1a1ae2029c4c8db7a20f11c7b5711c24ba25ce4e23bfb70ab450a82d4`；实践中文 `fc1eb29f058b704f8ecf09047885a9aa55df3aa8523a58cfe9bf34e1efc93997`；理论 target `f64631d6362627a59b5267bc68dc1b15725b606d64a51055d7411800c9888d93`。
- 理论篇支持候选中的 $L_1$、$L_2$、$L_p$、范数诱导距离、度量性质和归一化/尺度影响的基础；这些可作为距离度量的理论依据。
- 实践课程另含 KNN 算法、$k$ 选择、余弦距离、KD-tree/Ball-tree、维度灾难、加权邻居和基准/性能取舍；理论 target 不逐项覆盖这些内容，尤其没有完整余弦距离正文。
- 结论：受限支持/需确认。不能让理论落点覆盖整张 KNN 卡；候选保持待维护者双来源签核，签核须限定理论证据范围。

### `11-llm-engineering/04-embeddings/vector-representations.yaml`

- r31 指纹：候选 YAML `a7e8386201be78daa411709d024583a0f94ccb784ce1291babdf2a29265feef1`；实践英文 `21b2da56b70c914026936fce930ef6bf7a3a6319b13c5362a6ffcb7d60affaff`；实践中文 `72b832bcd78c0bad4bc07b0fc8e6b47552d86be104021dbed9096b06d8041c87`；理论 target `22aa4ba123b765fa50ed2df63aa7c5ac70888a4b061866a7fe1f6d0d1cb7250a`。
- 理论 `01-vector-spaces` 支持候选中“嵌入是空间中的向量表示”、坐标/维度、空间结构与表示基础等语义。
- 实践课程还覆盖 Word2Vec、Sentence-BERT、指令微调模型、余弦/点积/L2 选择、归一化、HNSW、向量数据库、Matryoshka、二值量化、召回与成本等；这些超出该理论篇，不构成 `vector-spaces` 的证据。
- 候选应避免把整张嵌入卡都说成由理论篇支持；理论证据只到向量空间和向量表示基础为止。
- 结论：弱绑定/不应直接批准。保留 `pending-two-source-review`，若维护者确认，也只能作为受限理论支持关联。

## 关联预审：微积分、优化与奖励十条

范围：读取 r32 中下列十条关联的完整 `candidate.yaml`、`practice-target.md`、`practice-zh.md` 与 `theory-target.md`，核对双端 revision、SHA-256、锚点标题与候选扩展字段。以下只区分实践证据与理论证据，不改变任何候选状态，不构成维护者双来源签核。2026-12-14 核对小节数量，修正原先“八条”的计数错误。

### `01-math-foundations/04-calculus-for-ml/differential-calculus.yaml`

- r32 指纹：候选 YAML `fa1a4f5d4bfa88a18918c3773a24f952f7c89756d51684908420d5436728e684`；实践英文/中文 `026ef098b0d57e79d611ba10046c2c2db884e71e3349e4bf6c2f199050325b4d` / `ee180c3bd40ce7ae2a1a634a823ea52f2c6f6058f3ba77b1a70b9081a2488d20`；理论 target `1b4cbb79e5ebe57fced0136edf9b56dd008869129e6082f2919fdf6d6bc7ec70`。
- 实践锚点“什么是导数”及双端中文一致给出局部变化率、切线斜率、$x^2$ 表值和差商极限；理论正文直接支持这些语义。
- 理论候选的边界（局部线性近似、差商、局部导数）与候选一致；实践整课另含积分、优化、计算图、Jacobian、Hessian 等内容，不属于本篇理论证据。
- 结论：主题绑定合理，但仍是待双来源签核；不批准。

### `01-math-foundations/04-calculus-for-ml/multivariate-calculus.yaml`

- r32 指纹：候选 YAML `91c3806719a1a1d7976430709b6a379a460ea7e00e992b53398ecb1d228cd860`；实践英文/中文 SHA 同上一条；理论 target `2a2364507359cdeea0356943eac79ab64df7ec2377cf6da041c8d5927e7451bc`。
- 实践锚点“梯度：所有偏导数组成的向量”及中文上下文覆盖偏导数、梯度、等高线示例、梯度下降和优化连接；理论正文支持偏导、梯度方向/模长、负梯度下降和 Jacobian/Hessian 组织方式。
- 实践锚点附近说“最小值位于 (0,0)”适合给定碗形示例；理论候选已把垂直等高线限定在梯度非零处。实践整课的数值导数、Hessian、Taylor、积分和神经网络训练超出理论篇直接证据。
- 结论：核心语义可由理论支持，但保留待双来源签核；不批准。

### `01-math-foundations/04-calculus-for-ml/optimisation.yaml`

- r32 指纹：候选 YAML `618661d8980b93d785217b22a8e32b00e8975ddc607e159ca30bf533fa1ed4ce`；实践英文/中文 SHA 同上一条；理论 target `519a8a26e4a4422c7df7cdd432b313316f7d881bcd1d9a836f12596bcd94eb6f`。
- 实践锚点“与优化的联系”覆盖损失最小化、负梯度更新、学习率与局部/全局低谷；理论正文支持临界点、二阶判别、凸性局部最小即全局、梯度下降和 Adam 等一阶/二阶方法框架。
- 理论候选已补凸解不唯一、牛顿驻点不一定极小、KKT 完整性和 20 次迭代不精确到 $(5,5)$；这些边界应随关联一起理解。实践整课的线性回归实现、Hessian、Taylor、积分和计算图不是本篇理论证据。
- 结论：主题绑定合理，但仍是待双来源签核；不批准。

### `01-math-foundations/05-chain-rule-and-autodiff/differential-calculus.yaml`

- r32 指纹：候选 YAML `2ca5880d6398558cddd014261ee1934ceeaf3e21d034cb950a6859687ea31b45`；实践英文/中文 `0ec6ec8f8e98d36719b21d5fe1a78c787261864eb5689b776a8d76391b04fc3f` / `bf49bbf80f913ca7ade48bff330c8a725832eff06b1af7dd5677d62d039ce469`；理论 target 同 `01-differential-calculus`。
- 实践锚点“The Chain Rule”及中文段落覆盖 $f(g(x))$ 的乘积规则、$\sin(x^2)$ 示例和更深复合；理论正文同样给出链式法则、局部导数和反向传播基础。
- 实践整课还包括计算图、前向/反向模式、对偶数、Value autograd 引擎和 PyTorch 实现；理论 target 不支持这些工程语义。
- 结论：标量链式法则局部绑定合理；候选保持待双来源签核，不批准。

### `01-math-foundations/05-chain-rule-and-autodiff/multivariate-calculus.yaml`

- r32 指纹：候选 YAML `517b867117b1354f5951de456afa3982abf8204d88a90ba2e9e64bc74ec3681e`；实践英文/中文 SHA 同上一条；理论 target 同 `03-multivariate-calculus`。
- 实践锚点“Computational Graphs”及中文段落强调节点前向/反向、局部导数传播和共享值必须 `+=` 累加；理论正文的多元链式法则支持每条路径贡献相加，Jacobian 也支持维度匹配。
- 理论正文没有逆拓扑遍历、每个节点保存父节点/局部反向规则、autograd 引擎实现或梯度检查；这些主要来自实践源，不应说成理论篇完整支持。
- 结论：局部主题支持合理但受限，保留待双来源签核；不批准。

### `01-math-foundations/08-optimization/gradient-descent.yaml`

- r32 指纹：候选 YAML `aa77cab060d694e6130ada850d37d67e2ca368aa5eacf33958683c249facbdc3`；实践英文/中文 `37a97829f21025866d4bd4349478fcd6572dcc734154b836ce3e69f4813cb278` / `e6bbfb9610031d260e04b4aa4749b8dc06a91a7697e9fe6e26732ca45fdc150b`；理论 target 同 `05-optimisation`。
- 实践锚点“Gradient descent (vanilla)”直接给出负梯度乘学习率；理论正文介绍梯度下降、凸性、局部/全局关系和 SGD/Adam，可支持候选的基础更新与一阶方法框架。
- 实践整课还覆盖学习率策略、批量类型、动量、Adam 实现、损失曲面可视化等；理论只有算法族和成本边界，不逐项支持实现细节。
- 结论：受限支持/需确认；保留待双来源签核，不批准。

### `01-math-foundations/18-convex-optimization/convexity-kkt.yaml`

- r32 指纹：候选 YAML `6f4c75006647eb507416fff7f044f8d879cda93990bc98593e9ed09f98fa1396`；实践英文/中文 `b85edfa04ef99dc140cfdece3fccae676a13b7d2d9fbbc900d3f94c29430f804` / `1e629334007bbfe05040487190e9c1f1b62823ae1b4871980826fc8489a3c649`；理论 target 同 `05-optimisation`。
- 实践锚点“Convex sets”覆盖线段包含定义与示例；理论正文支持凸函数线段上界、局部最小即全局、Hessian 半正定判凸、牛顿法、拉格朗日乘子和 KKT 简介。
- 理论候选明确 KKT 需驻点、可行性、互补松弛等完整条件；实践整课的对偶、正则化、深度学习非凸讨论与实现细节超出该理论篇。
- 结论：核心概念可受限支持，但候选保持待双来源签核；不批准。

### `02-ml-fundamentals/02-linear-regression/gradient-descent.yaml`

- r32 指纹：候选 YAML `31718c3dccd79b190f6c20f0d1eff51a193b37ced1fcc756e81a831837357ea1`；实践英文/中文 `1a0efda804690ae0a9d695c39f01f3f5a13e8f970e32d2ae8f767ce13019744c` / `f6e954903806778ba237115c47ee052c7b17093c316155fd0c21b853426ad40f`；理论 target `2edc6dedbbbce51d68d4e4e27b229e3ff61a099e174fcef83420717d6ea3a181`。
- 实践锚点“Gradient Descent”位于线性回归课程，训练循环和参数更新主要属于实践证据；候选的优化概念部分可由相关理论支持。
- 理论 `02-gradient-machine-learning` 需按其正文确定支持范围；本条尚未完成该理论篇逐段预审，不能把整张线性回归卡记作理论篇完整绑定。
- 结论：弱绑定/待确认；不批准。

### `03-deep-learning-core/03-backpropagation/chain-rule-and-gradients.yaml`

- r32 指纹：候选 YAML `6a1c0b170d8d6afc8c46ca58a8d8c907597f0041e997f93abb9df8b5d5a058ca`；实践英文/中文 `3650022765dfdfeb508f1cf8571dcca07c834f514efb14f202395caa6e15fba0` / `1b121ea608b87880f3ef87be8237c54f3d3a1b19bac6dc3b4602add23874df91`；理论 target 同 `03-multivariate-calculus`。
- 实践锚点“The Chain Rule, Applied to Networks”连接网络层、局部导数与反向梯度；理论多元链式法则支持路径贡献相加和 Jacobian 相乘，但不覆盖具体网络实现、缓存、激活/权重梯度或代码。
- 实践整课的后向实现和调试细节主要来自实践源；理论证据只到多元链式法则、Jacobian、Hessian 和自动微分概念边界。
- 结论：受限支持/待确认；保留待双来源签核，不批准。

### `15-autonomous-systems/02-star-family-reasoning/outcome-reward-and-policy-optimization.yaml`

- r32 指纹：候选 YAML `413b3070a8fc2f4ba52217bed0c6cae496c22328af8038044541e2799e062d86`；实践英文/中文 `5a1d29f1d36186b0aa5319b7887def3ee88afe7661cd5ec2f4935f8cf8a48258` / `fa9816ddba22e2d98fa86ab60834ddfc517df1eb8ec2d4d86d0870072d23c02b`；理论 target `3ade52a8686bc50f65dbd367359ad9e6ea9a703c09d5e850cb4d285dc12a86e4`。
- 实践锚点“Why all three share a safety concern”讲 outcome-based 方法的安全/策略语义，属于实践源；候选理论落点为强化学习，但该具体实践框架不在理论正文中。
- 理论 target 尚未完成逐段正文预审；不能从 RL 章标题推定理论支持奖励、策略优化或 outcome-based 安全讨论。
- 结论：弱绑定/待确认；保留待双来源签核，不批准。

## 关联预审：统计与概率二十六条

范围：读取以下每条关联的完整 `candidate.yaml`、实践英文 `practice-target.md`、实践中文 `practice-zh.md` 与理论英文 `theory-target.md`，核对实践/理论锚点及 `context`、`intuition`、`key_points`、`application`、`check_question`。理论中文的逐篇发现见第四、第五批；不把中文编者补充冒充英文 target 已有的证据。

本批绑定 r35 的 `associations.json`，SHA-256 为 `13bcb1ac48cd3d22378ac0cd15a0268027b371c82f45f6a9e2da54145133cfb4`。以下以唯一 `path` 定位该清单记录，并逐条列出候选 YAML 摘要；双端 revision 分别为实践 `765c686696f161b328a846a91bceab24e84211d6`、理论 `106eb29316ccc119d56becef3eba1d23dd107cae`。每条的 `practice.sha256`、`practiceTranslationSha256`、`theory.sha256`、双端路径及锚点由这个完整清单摘要共同绑定，不能仅替换候选 YAML 摘要沿用结论。该绑定用于复现预审范围，不构成机器或维护者语义验收。

下列“支持”均指局部证据范围，不是整卡批准；26 条全部保留 `status: draft`、`semanticReview: pending`、`associationApproved: false` 与 `pending-two-source-review`。没有运行实践程序、打开图片或验证渲染。两条 LangGraph 不在本批，继续保持 `exclude-from-u5`。

### `00-setup-and-tooling/09-data-management/representative-data-splits.yaml`

- 候选 SHA `fd07f244ad3794a8cb3212f466a173701ecedd2b7ebfa9f5015e3f8e490ca7c5`。实践落点 `Step 5: Data splits`，理论落点 `Sampling`。
- 理论支持总体、样本、代表性与抽样偏差；验证/测试职责、固定种子、用户分组、时间切分与重复数据泄漏来自实践，不能由抽样篇主标题代替证据。
- 结论：受限支持，维护者需逐项确认工程扩展字段的实践依据，不批准。

### `01-math-foundations/06-probability-and-distributions/distributions.yaml`

- 候选 SHA `87dfe4a690ec6620f6f4af632d39f311b0fa6894f3dd72d22199ddae7c0df23e`。实践落点 `Probability Mass Functions vs Probability Density Functions`，理论落点 `Probability Distributions`。
- PMF 求和、PDF 积分、连续单点概率为零及 Bernoulli/Poisson/Uniform/Normal 参数有直接对应。归一化的数值实现与模拟精度仍须实践端和实际运行验证；“连续”须按具有密度的范围理解。
- 结论：核心主题支持合理，保留待双来源签核，不批准。

### `01-math-foundations/06-probability-and-distributions/probability-concepts.yaml`

- 候选 SHA `7aa5c02d86b9b8ab16fb01fc530d243cef3bc3a95e3f96c6942ee412d506ca9b`。实践落点 `Events, Sample Spaces, and Probability`，理论落点 `Probability Concepts`。
- 事件、公理、交集、条件概率和独立等式直接对应；条件概率须保留正分母。互斥且均非零的事件不独立，可由交集为零手工核对。
- 结论：局部主题合理，仍需处理理论候选开头的 0/1 概率表述边界，不批准。

### `01-math-foundations/07-bayes-theorem/bayesian-inference.yaml`

- 候选 SHA `7e1b181f179b38f83f63db051d6a06f54ad0716c008c1311308bf0d53d860795`。实践落点 `From joint probability to Bayes`，理论落点 `Bayesian Methods and Sequential Models`。
- 理论支持 MLE/MAP/完整后验、Beta 共轭与顺序参数更新；医疗检测敏感度、假阳性率和类别基率的具体算例从实践取证，不能把理论的硬币例当成医疗例。
- 结论：主题合理但需区分两端算例和证据职责，继续待签核，不批准。

### `01-math-foundations/09-information-theory/cross-entropy.yaml`

- 候选 SHA `ff80a3ed301e901258fd0d2147fc08309801b2ebfafb9ea29e8a39a495a9ecb2`。实践落点 `Cross-Entropy (The Loss Function You Use Every Day)`，理论落点 `Information Theory`。
- 熵、交叉熵、KL 恒等式和 one-hot 负对数直接对应；困惑度与 logits 实现来自实践，须统一自然对数或底数 2 的换算。真类概率从 0.1 到 0.2 的损失下降大于从 0.8 到 0.9，可手工由概率比核对。
- 结论：交叉熵核心支持合理，困惑度等扩展仍需实践证据，未批准。

### `01-math-foundations/13-numerical-stability/logsumexp-cross-entropy.yaml`

- 候选 SHA `3828b52c89d740458b1b88686431e0e9112088117d2385391ff1e2a26c47b76d`。实践落点 `The Log-Sum-Exp Trick`，理论落点 `Information Theory`。
- 理论给交叉熵/负对数的目标含义，没有给出 log-sum-exp 恒等式、softmax 平移不变性和避免溢出的实现推导；这些关键点须在实践端核对。
- 结论：受限理论背景关联，不能将“数值稳定实现正确”归功于该理论篇；不批准。

### `01-math-foundations/15-statistics-for-ml/central-limit-distributions.yaml`

- 候选 SHA `a00ddd17ae2ca25ba74aa1b7fd31da19d67bbc942843ab0c82441b312a0e810a`。实践落点 `Central Limit Theorem: Practical Implications`，理论落点 `Sampling`。
- 标准化均值、独立同分布与有限方差条件、`SE=σ/√n` 直接支持；样本量 25 到 100 时标准误减半。mini-batch、t 检验与置信区间应用不可仅由 CLT 标题推定。
- 结论：核心绑定合理，但原始数据不因 CLT 变正态；未批准。

### `01-math-foundations/16-sampling-methods/mcmc-stationary-distribution.yaml`

- 候选 SHA `439d8b57215db935867634efa71e1283c4a3af60e9f3d0be365ac42d319ccd9b`。实践落点 `Markov Chain Monte Carlo (MCMC): Metropolis-Hastings`，理论落点 `Bayesian Methods and Sequential Models`。
- 理论支持 Markov 性质、转移矩阵、平稳方程及 MCMC 用途；MH 接受率、提议比、burn-in、混合与自相关诊断不是该理论篇展开的内容。平稳分布存在不自动保证从任意初值收敛。
- 结论：受限支持，关键算法和诊断依赖实践端，不批准。

### `01-math-foundations/22-stochastic-processes/markov-stationary-distribution.yaml`

- 候选 SHA `7e45df1f2e3e32921cf5dd9ec2b69a43ad78619db8b36201716c10fd394c8080`。实践落点 `Markov Chains`，理论落点 `Bayesian Methods and Sequential Models`。
- 理论给行随机矩阵、行向量右乘与 `πP=π`，支持核心语义；从 `Pᵀ` 的特征值 1 右特征向量求解和多初值模拟是实践实现。需要保留不可约、非周期等收敛条件，不能把平稳等同于所有链都收敛。
- 结论：核心主题合理、实现证据分端，未批准。

### `02-ml-fundamentals/03-logistic-regression/cross-entropy.yaml`

- 候选 SHA `850b2c25faa478283e8a5533878103661286abc108fe4ebd7688f17905bd3ed5`。实践落点 `Binary Cross-Entropy Loss`，理论落点 `Information Theory`。
- 理论的交叉熵和 one-hot 负对数支持 BCE 的概率代价解释；线性 logit、sigmoid、稳定 logits 形式及梯度实现来自实践。负对数惩罚无固定上界须区分精确公式与截断后的数值实现。
- 结论：受限支持，不能把完整分类器实现记作理论证据；未批准。

### `02-ml-fundamentals/04-decision-trees/impurity-and-information.yaml`

- 候选 SHA `72d80af27c44fbaab27913d805fe3615a9b01f7f430a98f303fca500db554163`。实践落点 `Split criteria: measuring impurity`，理论落点 `Information Theory`。
- 理论支持熵的零值、有限类别下均匀分布最大熵及条件熵关系；Gini、按子节点样本数加权、阈值枚举和树切分策略来自实践，不应由信息论主标题覆盖。
- 结论：熵基础支持合理，整卡仍待双来源签核；不批准。

### `02-ml-fundamentals/07-unsupervised-learning/clustering-and-mixtures.yaml`

- 候选 SHA `f311e3c343d09846959d917b76245c7c01fe10ac53e87aee713593b756c43ded`。实践落点 `Gaussian Mixture Models (GMM)`，理论落点 `Probability Distributions`。
- 理论仅支持高斯分量、均值和方差等分布基础；混合密度、后验责任度、E/M 步、协方差更新及似然监控不在该篇完整展开。
- 结论：弱绑定，不能把普通分布介绍作为整张 GMM 卡的证据，未批准。

### `02-ml-fundamentals/09-model-evaluation/validation-sampling.yaml`

- 候选 SHA `51ef096b74c6de0dedd9ca1aea2701b24f0eb11348725a598b57dea9352259bb`。实践落点 `K-Fold Cross-Validation`，理论落点 `Sampling`。
- 理论支持代表性、抽样波动和分层基础；K 折训练/验证轮换、每个样本验证一次以及时间/实体防泄漏是实践协议。折间分数不是独立重复实验，不可把折间标准差直接当成独立样本标准误。
- 结论：受限支持，维护者需确认扩展字段的实践证据和统计解释；未批准。

### `02-ml-fundamentals/14-naive-bayes/bayes-and-log-probabilities.yaml`

- 候选 SHA `8203dfc0ead62090342bfcc3022a4761d8c6a3f93608f342694d5b42f8e983e7`。实践落点 `Bayes' Theorem (Quick Review)`，理论落点 `Bayesian Methods and Sequential Models`。
- 理论支持先验、似然、后验、对数似然的乘积变求和；朴素特征条件独立、平滑及用 log-sum-exp 恢复类别后验主要来自实践。理论篇提到朴素贝叶斯不等于提供算法全流程。
- 结论：受限支持，未批准。

### `02-ml-fundamentals/15-time-series/sequential-dependence.yaml`

- 候选 SHA `8d7d5b749b6237a15c1390164c47b0eb4574f2238d034d41c84a5d94ebf12a97`。实践选择 `Time Series Fundamentals → The Concept → Autocorrelation`；不选 `Build It` 下同名实现。该选择仍绑定双语全文和稳定中文 slug。
- 理论仅提供 Markov/HMM 的序列依赖背景；自相关、滞后特征、滚动/扩展验证、标准化泄漏等不在理论篇展开。解决重名锚点没有解决整卡理论证据不足。
- 结论：弱绑定/待确认，继续 pending，不批准。

### `02-ml-fundamentals/16-anomaly-detection/distributional-outliers.yaml`

- 候选 SHA `eac657f8e55573bb85b6f85668c88272005c525ff24b634c2f27e411cf0fc0d7`。实践落点 `Z-Score Method`，理论落点 `Probability Distributions`。
- 理论支持正态均值/方差、标准化和正态经验法则；IQR、检测器实现、阈值工作点与业务异常解释不能仅由该理论篇证明，统计量篇的内容也不能未经记录借给本篇。
- 结论：受限支持，保持当前落点待维护者确认，不擅自改绑或批准。

### `02-ml-fundamentals/17-imbalanced-data/stratified-evaluation.yaml`

- 候选 SHA `46381e0e9d87abf45c8e3c9faed37a025abae1d6fd418c22b4a0e52695c2e001`。实践落点 `Better Metrics`，理论落点 `Sampling`。
- 理论支持按层抽样与代表性；只在训练折重采样、防重复样本泄漏、精确率/召回率及阈值权衡由实践取证。分层不保证任意稀有类/折数配置都能满足要求，也不保证任意设计方差更低。
- 结论：受限支持，未批准。

### `02-ml-fundamentals/18-feature-selection/feature-information.yaml`

- 候选 SHA `d35283ed368d7ef7af5a6bbd0561a082cac07b3487dd20efa512fdc217bbcf3d`。实践落点 `Mutual Information`，理论落点 `Information Theory`。
- 理论直接给互信息的熵差与联合/边缘比公式，支持非线性统计依赖与特征选择用途；列联表、分箱、稀疏估计不稳和只用训练集选特征来自实践。
- 结论：核心主题支持合理，估计/选择程序仍待双来源确认；未批准。

### `03-deep-learning-core/05-loss-functions/cross-entropy-interpretation.yaml`

- 候选 SHA `3b51209991a9d789926d6050bf090d6dbff13153c90850692fdc7270588823a7`。实践落点 `Cross-Entropy Loss`，理论落点 `Information Theory`。
- 理论支持分布加权负对数与 one-hot 化简；softmax 平移不变性、稳定实现与标签平滑构造来自实践。平滑标签需对所有类别加权，不能仍只取真类一项。
- 结论：核心交叉熵支持合理，扩展字段仍需实践证据；未批准。

### `06-speech-and-audio/17-audio-evaluation-metrics/audio-metrics-statistical-measures.yaml`

- 候选 SHA `b4e44f2c147e96994693f6b936d197785c7cb0a8ff72a0429cdba273bfa9fedd`。实践落点 `The Concept`，理论落点 `Statistical Measures`。
- 理论支持位置/离散程度、分位数、偏斜与分布摘要；WER 微/句平均、MOS 主观等级与评审不确定性、EER 阈值曲线及音频专门指标来自实践。
- 结论：受限统计背景，不能把 WER/MOS/EER 的定义或置信推断都记作该理论篇证据；未批准。

### `08-generative-ai/02-autoencoders-vae/vae-gaussian-reparameterisation.yaml`

- 候选 SHA `4280bbd8e991703c568103cd871e905e8835890b17e33fabe5ae4f0260dfe42a`。实践落点 `The Concept`，理论落点 `Probability Distributions`。
- 理论支持高斯参数、标准正态与标准化，且提到 VAE 用途；可由仿射变换核对 `z=μ+σ·ε` 的均值/方差。编码器输出 log 方差、与参数独立的噪声和重参数化反传细节主要来自实践。
- 结论：受限支持，未实际采样或检查梯度；不批准。

### `08-generative-ai/02-autoencoders-vae/vae-kl-regularisation.yaml`

- 候选 SHA `8d5a7fd1032dd606aa3c7ff04ace7f02cd54f6dee9708f5558307455ded6002d`。实践落点 `The Concept`，理论落点 `Information Theory`。
- 理论支持 KL 非负、非对称与 VAE 近似后验/先验关系；β 扫描、潜空间连续性和模糊程度不是 KL 性质的无条件保证，需实践端实验与模型设定。
- 重建项随观测模型变化，不能一概写成交叉熵；增大 β 的效果也不能由一般信息论直接证明。
- 结论：受限支持，未运行重建/先验采样实验，不批准。

### `15-autonomous-systems/01-long-horizon-agents/trajectory-reliability-compounding.yaml`

- 候选 SHA `4d7d4eed817035834c718c5ecd43d223581fcb44093d6f87520fdd6bd5005129`。实践落点 `The Concept`，理论落点 `Probability Concepts`。
- 独立乘法与一般条件概率链式法则直接对应。手工核对 `0.99^70≈0.495`；相同边际成功率本身不能推出各步独立，真实 agent 错误相关性和工具失败模型来自实践。
- 结论：数学局部绑定合理，轨迹模型假设仍待确认；不批准。

### `15-autonomous-systems/21-metr-external-evaluation/bernoulli-success-probability.yaml`

- 候选 SHA `8387e2fd0d61726ae6cbc05af3822420f1e423fd6a622fe8e5c1122ba4bb53ef`。实践落点 `The Time Horizon fit`，理论落点 `Probability Distributions`。
- 理论支持 Bernoulli 的 0/1 结果、期望与方差；任务时长条件化、logistic 曲线、10%/50%/90% 交点及评估上界/不确定性来自实践。分布篇不提供外部评估方法的完整证据。
- 结论：受限分布基础，未核验外部评估机构的当前数据，也不批准。

### `16-multi-agent-and-swarms/24-evaluation-coordination-benchmarks/statistical-significance-for-benchmark-claims.yaml`

- 候选 SHA `fba6b1c6ad093435c5a1c6e721c8640e122106542926d3162bf7efee5204dc03`。实践落点 `Read benchmark claims skeptically — the 2026 checklist`，理论落点 `Hypothesis Testing`。
- 理论支持零/备择假设、p 值、显著性与错误率；基准污染、拓扑、随机基线和部署代价属于实践。候选直觉“把系统真的更好写成零假设与备择假设”仍需明确具体 H0/H1，不能把提升直接设成已成立的事实。
- 结论：局部统计支持，独立性、效应量及实际检验方案仍待维护者确认，不批准。

### `17-infrastructure-and-production/08-inference-metrics-goodput/percentiles-for-tail-latency.yaml`

- 候选 SHA `ab9d5c21f904a7b5fdc9a4a4b799f451042617e5cb85c34ce28ab8e7e7a7a97b`。实践落点 `Why mean is the wrong statistic`，理论落点 `Statistical Measures`。
- 理论支持均值、分位数和偏斜分布摘要；TTFT/TPOT/ITL、prefill/decode、生产 SLO 及多约束 goodput 的定义来自实践。P99 反映尾部而非所有请求的“典型体验”，估计稳定性还受样本量影响。
- 结论：受限支持，不能从统计量篇推出系统指标与生产闸门策略，不批准。
