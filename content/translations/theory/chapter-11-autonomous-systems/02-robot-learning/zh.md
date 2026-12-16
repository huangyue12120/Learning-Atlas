---
kind: theory-translation
source:
  repository: maths-cs-ai-compendium
  path: chapter 14 - autonomous systems/02. robot learning.md
  branch: main
  revision: 106eb29316ccc119d56becef3eba1d23dd107cae
  sha256: 3cdde641a9070cf34e185ef7c1e743aca5369ecb2f2c8b04092397a3a8d65aae
status: reviewed
---
# 机器人学习

*机器人学习把算法转化为物理行动。本文介绍运动学、动力学、经典控制、模仿学习（ACT、Diffusion Policy 和流匹配）、大规模并行 GPU 仿真、仿真到现实迁移、世界模型、操作、移动和安全，让机器人能够移动、抓取、行走并与现实世界互动。*

- 前几章介绍了如何感知世界（第 8 章和第 14 章第 1 篇），以及如何从数据中学习（第 6 章）。机器人还得把学到的东西用于行动：伸臂拿起杯子、走过崎岖地面，或在仓库里穿行。这正是机器人学习要解决的问题。

- 物理世界连续、维度高、接触复杂，机器人也无法承受太多失误。图像分类出错，可能只是标签不对；机器人控制出错，则可能摔坏设备或掉落物体，后果不同。

## 机器人运动学

- **运动学**研究运动的几何关系，不考虑作用力。机械臂由刚性连杆和关节组成。每个关节有一个自由度（DoF）：转动关节（revolute joint）绕轴旋转，移动关节（prismatic joint）沿轴滑动。

- 机器人的**构型**由所有关节角（或位移）组成：$\mathbf{q} = [q_1, q_2, \ldots, q_n]^T$。这个向量属于一个 $n$ 维的**关节空间**（也叫构型空间），空间的每个维度对应一个关节。六自由度机械臂的构型空间有六个维度。

![双连杆机械臂：关节角 q1 和 q2 通过正运动学决定末端执行器的位置](../images/robot_arm_fk.svg)

- **正运动学（FK）**根据关节角计算末端执行器（机械臂“手部”）的位置和朝向。它是一个函数 $\mathbf{x} = f(\mathbf{q})$，把关节空间映射到**任务空间**，也就是末端执行器的位置和朝向；这里的任务空间通常用三维笛卡尔位置加姿态来表示；若只讨论位置，它才是三维子空间。**编者注：**末端位姿一般包含 3 个位置和 3 个旋转自由度，具体表示还取决于任务。

- 每个关节都可用 $4 \times 4$ 齐次变换矩阵表示（第 2 章介绍过仿射变换）。**Denavit–Hartenberg（DH）参数法**用四个量描述每个关节：连杆长度 $a$、连杆扭角 $\alpha$、连杆偏距 $d$ 和关节角 $\theta$。第 $i$ 个关节对应的变换矩阵为：

$$T_i = \begin{bmatrix} \cos\theta_i & -\sin\theta_i \cos\alpha_i & \sin\theta_i \sin\alpha_i & a_i \cos\theta_i \\ \sin\theta_i & \cos\theta_i \cos\alpha_i & -\cos\theta_i \sin\alpha_i & a_i \sin\theta_i \\ 0 & \sin\alpha_i & \cos\alpha_i & d_i \\ 0 & 0 & 0 & 1 \end{bmatrix}$$


- 把各关节的变换矩阵相乘，就得到完整的正运动学：$T_{0 \to n} = T_1 T_2 \cdots T_n$。矩阵乘法会依次应用各关节的变换，使坐标系从基座逐步旋转、平移到末端执行器。

- **逆运动学（IK）**反过来求解：给定目标末端位姿 $\mathbf{x}^*$，求关节角 $\mathbf{q}$，使 $f(\mathbf{q}) = \mathbf{x}^*$。这个问题更难，原因有三点：

    - 映射是非线性的，包含正弦和余弦。
    - 同一个目标可能对应多个解，即机械臂有多种构型可以到达目标。
    - 目标可能超出机械臂的可达范围，因此无解。

- 只有特定的机械臂结构能得到解析解。一般机械臂会用**雅可比矩阵**迭代求解逆运动学。雅可比矩阵 $J(\mathbf{q})$ 把关节角的小幅变化映射为末端位置的小幅变化（第 3 章介绍过雅可比矩阵）：

$$\dot{\mathbf{x}} = J(\mathbf{q}) \dot{\mathbf{q}}$$


- 要让末端执行器移动一小段 $\Delta \mathbf{x}$，关节变化需满足 $\Delta \mathbf{q} = J^{-1} \Delta \mathbf{x}$（如果 J 不是方阵，使用伪逆 $J^+ \Delta \mathbf{x}$）。原文只提到非方阵情形；若要直接使用逆矩阵，$J$ 还必须可逆。反复执行这一步，直到末端执行器到达目标。这相当于把第 3 章的牛顿法用于运动学方程。

- 接近**奇异位形**时，雅可比矩阵会降秩，即一些列线性相关（第 2 章介绍过矩阵的秩）。直观地说，机器人会失去某个运动自由度：无论关节转得多快，末端执行器都无法沿某些方向移动。伪逆在奇异位形附近可能产生很大的关节变化，因此常用阻尼最小二乘法，在计算中加入正则项 $\lambda^2 I$：

$$\Delta \mathbf{q} = J^T(JJ^T + \lambda^2 I)^{-1} \Delta \mathbf{x}$$


## 动力学与控制

- **动力学**把作用力纳入运动分析。机械臂的运动方程称为**机械臂动力学方程**（manipulator equation）：

$$M(\mathbf{q})\ddot{\mathbf{q}} + C(\mathbf{q}, \dot{\mathbf{q}})\dot{\mathbf{q}} + \mathbf{g}(\mathbf{q}) = \boldsymbol{\tau}$$


- 其中，$M(\mathbf{q})$ 是质量（惯性）矩阵，$C(\mathbf{q}, \dot{\mathbf{q}})$ 表示科里奥利力和离心力项，$\mathbf{g}(\mathbf{q})$ 是重力向量，$\boldsymbol{\tau}$ 是关节力矩组成的控制输入。这是一个二阶微分方程组，每个关节对应一个方程。

- 惯性矩阵 $M$ 始终对称正定。对于相应的二次型目标函数，正定性保证唯一的极小值；在机械臂动力学中，它体现为关节对输入力矩具有明确的惯性响应。

- **PID 控制**是机器人中常用的控制器。它为每个关节根据误差 $e(t) = q_{\text{desired}}(t) - q_{\text{actual}}(t)$ 计算力矩：

$$\tau(t) = K_p e(t) + K_i \int_0^t e(s) \, ds + K_d \dot{e}(t)$$


- 三个项各有作用：
    - **比例项**（$K_p$）：根据当前误差调整输出。误差越大，修正越大，效果类似弹簧把关节拉向目标。
    - **积分项**（$K_i$）：累积过去的误差，以消除稳态偏差。如果关节总是达不到目标，积分项会逐渐增大，提供额外的驱动力。
    - **微分项**（$K_d$）：根据误差变化率提供阻尼。误差逐渐减小时，它会减缓响应，避免超调和振荡。

![PID 控制器调参：Kp 过大会振荡，Kd 过大会使响应迟缓，调好的 PID 能较快到达目标](../images/pid_response.svg)

- 调整 $K_p, K_i, K_d$ 时要兼顾响应速度和稳定性：$K_p$ 过大会引起振荡，$K_d$ 过大会使系统迟缓，$K_i$ 过大会导致积分饱和，即持续存在误差时积分项不断增大。

- **模型预测控制（MPC）**会向前规划。每个时间步，控制器都在有限时域内求解一个优化问题：在满足动力学模型和约束的条件下，寻找能使代价函数（例如跟踪误差与控制量之和）最小的未来控制序列。系统只执行序列中的第一个控制量，然后进入下一时间步重新计算。

$$\min_{\mathbf{u}_{0:T}} \sum_{t=0}^{T} \left[ \|\mathbf{x}_t - \mathbf{x}_t^*\|_Q^2 + \|\mathbf{u}_t\|_R^2 \right] \quad \text{subject to} \quad \mathbf{x}_{t+1} = f(\mathbf{x}_t, \mathbf{u}_t)$$


- 这里的 $\|\mathbf{x}\|_Q^2 = \mathbf{x}^T Q \mathbf{x}$ 是由正定矩阵 $Q$ 加权的范数（第 2 章介绍过）。它可以为不同的状态误差设置不同权重。MPC 会把关节限位、力矩上限和避障等条件直接写进优化问题。

- **阻抗控制**调节力与运动之间的关系，而不是让机器人严格跟踪一条轨迹。它不只命令机器人“移动到位置 $x$”，还会规定机器人像以 $x$ 为中心的弹簧—阻尼系统那样响应：

$$F = K_s(\mathbf{x}^* - \mathbf{x}) + D(\dot{\mathbf{x}}^* - \dot{\mathbf{x}})$$


- 其中，$K_s$ 是刚度矩阵，$D$ 是阻尼矩阵。机器人接触障碍物时会顺应外力，而不是硬推过去。插销入孔、把物体递给人等接触丰富的任务都需要这种控制方式。

## 模仿学习

- 我们可以从示范中学习控制策略，省去手工设计控制器的步骤。人完成任务，机器人观察，学习算法再从示范中提取策略。这种方法叫**模仿学习**，也称示教学习（learning from demonstration）。

- 最简单的方法是**行为克隆（BC）**：把示范数据当作监督学习数据集。专家示范提供观测—动作对 $\{(\mathbf{o}_t, \mathbf{a}_t)\}$，训练策略 $\pi_\theta(\mathbf{a} \mid \mathbf{o})$ 根据观测预测专家动作。它沿用第 6 章的监督学习方法，最小化以下损失：

$$\mathcal{L}(\theta) = \mathbb{E}_{(\mathbf{o}, \mathbf{a}) \sim \mathcal{D}} \left[ \| \pi_\theta(\mathbf{o}) - \mathbf{a} \|^2 \right]$$


![行为克隆中的分布偏移：小误差不断累积，使学习到的策略逐渐偏离专家轨迹](../images/distribution_shift_bc.svg)

- **分布偏移**也称误差累积问题。训练时，策略看到的是专家访问过的状态；部署时，策略自身的小误差会把它带到专家从未到过的状态。陌生状态让策略更容易选错动作，进而进入更陌生的状态，误差很快累积起来。

- 想象你跟着一位完美的司机学开车。专家从不打方向打偏，你就没见过偏离车道后会发生什么。等你第一次稍微跑偏时，可能不知道怎样修正。

- **DAgger**（数据集聚合，Dataset Aggregation）通过反复迭代处理这个问题：

    1. 用当前数据训练策略。
    2. 让策略在环境中运行，收集它到达的新状态。
    3. 请专家为这些新状态标注正确动作。
    4. 把新数据加入数据集，再次训练。

- 多次迭代后，数据集会覆盖学习策略实际访问的状态，而不只包含专家的轨迹。策略因此能学会从自己的错误中恢复。

### Transformer 动作分块（ACT）

- 即使示范质量很高，每个控制步只预测一条电机命令仍有两个难点：逐帧小误差会在长时域中累积，人类每次示范的停顿也不同，单步策略可能因此卡住。

- **Transformer 动作分块（ACT）**（Zhao 等，2023）借鉴人类运动神经科学（第 12 章）：人会执行短而协调的运动基元。ACT 用包在**条件变分自编码器（CVAE）**中的 Transformer 编码器—解码器，一次预测未来 $k$ 个动作组成的块 $\mathbf{a}_{t:t+k}$。训练时，风格潜变量 $\mathbf{z}$ 表示示范间的细微变化，例如从不同角度接近拉链，避免把不兼容轨迹混成一条。部署时，**时间集成**对最近多次预测中重叠的动作块做指数加权平均，让 ALOHA 等低成本双臂机器人动作更平滑。

### 扩散策略与流匹配动作生成

- 标准行为克隆最小化相对专家动作的均方误差。若示范中从杯子左侧和右侧绕行同样常见，平均轨迹却可能直接穿过杯子；单一回归值难以表达这种多峰性。

- **Diffusion Policy**（Chi 等，2023）把第 08 章的去噪扩散直接用于动作序列，建模给定视觉与本体感知观测时未来 $H$ 步动作块的条件分布 $p(\mathbf{a}_{t:t+H} \mid \mathbf{o}_t)$。从高斯噪声 $\mathbf{a}^K \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$ 出发，经过 $K$ 步去噪得到整段轨迹，选定左绕或右绕等连贯模式，并保留关节间的高维相关性。

- **流匹配动作策略**沿噪声（$\tau=0$）到专家动作块（$\tau=1$）的连续路径学习输运。在线性插值 $\mathbf{a}_\tau = (1 - \tau)\mathbf{a}_0 + \tau \mathbf{a}_1$ 上，神经网络预测条件速度场 $v_\theta(\mathbf{a}_\tau, \tau, \mathbf{o}_t)$，训练损失为：

$$\mathcal{L}_{\text{FM}}(\theta) = \mathbb{E}_{\tau, \mathbf{a}_0, \mathbf{a}_1} \left[ \left\| v_\theta(\mathbf{a}_\tau, \tau, \mathbf{o}_t) - (\mathbf{a}_1 - \mathbf{a}_0) \right\|_2^2 \right]$$

- 原文以近直路径上的 5–10 个欧拉积分步和 50 Hz 以上控制为例，说明少步常微分方程求解对高频动作生成的价值，也是本章第 03 篇 VLA 的动作基础。**编者注：**线性训练插值不保证学到的推理轨迹都近直；所需步数与实际控制频率取决于模型、硬件和任务。

## 仿真到现实迁移

- 在现实世界训练机器人既昂贵又耗时，还可能造成危险。机器人通过反复试抓学习，可能要尝试数千次，途中会损坏物体甚至损坏自身。仿真能提供大量快速、安全的训练经验，但仿真器并不完美：物理过程经过近似，画面由合成数据生成，接触过程也经过简化。

- **仿真到现实差距**（sim-to-real gap）指仿真环境和真实环境中的表现差异。策略即使在仿真中表现很好，部署到真实机器人上也可能彻底失效，因为它过度依赖仿真器的特定细节。

![通过域随机化实现仿真到现实迁移：在大量随机化仿真中训练，让真实世界成为分布中的一种变化](../images/sim_to_real.svg)

- **域随机化**通过改变仿真器设置来训练策略。训练时不只使用一个仿真环境，而是随机改变数千个环境中的参数：
    - 物理参数：摩擦系数、质量、阻尼
    - 视觉参数：光照、纹理、颜色、相机位置
    - 动力学参数：电机延迟、噪声水平

- 如果策略能适应这些变化，真实世界就可能落在训练分布覆盖的范围内。策略会学习对这些随机化属性不敏感的特征，这些特征也更容易迁移到现实环境。

- **系统辨识**采用另一种做法：仔细测量真实系统的物理参数，再调整仿真器，使其尽量符合实物。这能提高仿真精度，但系统未建模的效应仍会造成差距。

- 实践中常把两种方法结合起来：先用系统辨识让仿真器接近真实系统，再用域随机化覆盖剩余的不确定性。

- **仿真训练后微调**先主要在仿真中训练，再用少量真实数据微调。仿真训练提供较好的初始化，真实数据则用于修正仿真带来的偏差。与从头开始训练相比，这种方法需要的真实数据少得多。

### 大规模并行 GPU 仿真器

- 传统 CPU 仿真器在少量核心上模拟少量机器人，并反复通过 PCIe 向 GPU 传递观测；收集足够的强化学习经验可能需要数天或数周。

- **大规模并行 GPU 仿真器**将物理积分、接触求解和策略优化保留在加速器内存中。原文以单 GPU 并行 4096 个以上环境、将大量物理试错压缩到分钟级训练为例；这是特定任务下的规模与耗时，不是通用保证。

- **NVIDIA Isaac Lab**基于 Isaac Sim、PhysX 和 OpenUSD，将并行关节物理、PyTorch 强化学习和 RTX 相机渲染结合，用于视觉操作、人形全身控制及合成示范。

- **MuJoCo MJX**（Google DeepMind）用 **JAX** 实现 MuJoCo 物理，使 XLA 可编译物理步、奖励和策略更新，并减少主机与设备间的数据复制。**编者注：**编译与融合不意味着整个流程必然成为单一 GPU/TPU 内核，也不保证所有开销为零。

- 结合域随机化和**非对称演员—评论家**训练，评论家可在训练中读取准确摩擦、接触力等特权状态，部署演员则只用带噪相机和本体感知。此类方法已在四足跑酷、人形移动和灵巧操作等任务中实现零样本仿真到现实迁移；成功仍受任务分布与仿真误差限制。

## 机器人世界模型

- 上面介绍的强化学习和模仿学习方法都属于**无模型方法**：策略通过直接交互或示范学习行动，但不会显式建模世界如何变化。**基于模型的学习**则先学习环境动力学，再用模型规划或生成合成经验。

- **世界模型**学习状态转移函数 $p(s_{t+1} \mid s_t, a_t)$：给定当前状态和动作，预测下一个状态（第 13 章介绍过）。机器人可以用它预测动作后果，例如：“把这个方块向左推，它会滑动 3 厘米，后面的杯子会倒下。”

- 世界模型的优势是**样本效率**。真实机器人交互成本很高。如果机器人能用适量真实数据学到世界模型，就可以在模型中“想象”数千条轨迹，规划并改进策略，而不必真的在物理世界里反复尝试。这有点像棋手在脑中推演后续棋步。

- **DreamerV3** 是一种通用的基于模型的强化学习智能体，它联合学习三个部分：
    - **表征模型**：把观测编码成紧凑的潜在状态。
    - **转移模型**（即世界模型）：根据当前潜在状态和动作预测下一个潜在状态。
    - **奖励模型**：根据潜在状态预测奖励。

- 智能体在潜在空间中用转移模型滚动预测多步，生成“想象”的轨迹，再用这些轨迹训练策略，并将策略迁移到真实环境。所有预测都在紧凑的潜在空间中完成，而非像素空间，因此计算量可控。

$$\hat{s}_{t+1} = f_\theta(s_t, a_t), \quad \hat{r}_t = g_\theta(s_t)$$


- 转移模型 $f_\theta$ 和奖励模型 $g_\theta$ 使用真实经验训练，策略则使用想象轨迹训练。这样，数据采集和策略优化可以分开进行。

- 对机器人操作而言，世界模型可以支持**动作预演**。真正抓取之前，机器人可以在学到的模型中模拟几种接近物体的方式，再选择成功率最高的一种。对于接触丰富、真实试错缓慢且有风险的任务，这种预演很有价值。

- 用真实数据训练的世界模型也可以充当学习型仿真器，捕捉现实物理过程，从而减轻传统仿真器与现实之间的差距。不过，预测误差仍会累积，因此不能认为仿真到现实的问题就此消失。相比针对明确场景手工构建的仿真器，世界模型可能不够精确；但它有机会学到摩擦、形变和接触动力学等手工仿真器容易遗漏的效应。

- **JEPA**（联合嵌入预测架构，第 13 章介绍过）不必逐像素预测未来观测，而是在嵌入空间中预测：下一个状态的潜在表示应接近某个向量。逐像素预测未来既困难又耗费计算，决策时通常也不需要；嵌入空间预测可以把重点放在与决策有关的未来特征上。

- 世界模型的局限是**预测误差累积**。转移模型中的小误差会在长时间滚动预测中逐渐放大，使想象轨迹偏离现实。可以缩短想象时域、使用集成模型估计不确定性，并定期用新的真实数据校准模型。

## 操作

- **操作**是使用机器人的末端执行器与物体互动，例如拿取、放置、推、插入和组装。

- **抓取**是操作的基础技能。目标是找到稳定的抓取位姿，也就是夹爪能牢固握住物体的位置和朝向。

- **解析式抓取规划**根据物理规律计算抓取方式。如果接触力能抵抗外部力和力矩，抓取就稳定。对于平行夹爪，简单的判据是**力封闭**：考虑接触和摩擦后，抓取能够抵抗任意方向的扰动。实际判断要检查抓取力旋量矩阵的秩，这直接用到了第 2 章介绍的矩阵秩概念。

- **数据驱动抓取**从传感器输入中预测抓取是否成功。给定桌上物体的深度图，网络会为每个候选夹爪位姿预测抓取质量分数。**GraspNet** 等架构使用点云编码器（如第 8 章介绍的 PointNet），预测六自由度抓取位姿（位置和朝向）及其置信分数。

- **灵巧操作**不止是简单的拿取和放置。多指手有 20 多个自由度，可以在手中转动笔、使用工具或完成精细装配。它的状态空间很大，接触过程也很复杂，因此是机器人领域最难的问题之一。

- 灵巧操作通常使用强化学习（第 6 章），在经过大量域随机化的仿真环境中训练。OpenAI 曾让 Shadow 灵巧手在仿真中用 PPO 学习解魔方，再把策略迁移到真实机械手。

- 插销入孔、擦拭表面等**接触丰富任务**要求机器人持续控制与环境的接触。这类任务需要力传感和柔顺控制（例如阻抗控制），而接触物理很难准确建模，因此仿真难度也高。

## 机器人移动

- **移动**指机器人在环境中移动机身，例如行走、奔跑、攀爬和游泳。与操作不同，机器人移动时必须保持平衡，接地点也会不断变化。

- **足式运动**很难，因为机器人本身容易失稳。双足机器人（人形机器人）迈步时单脚站立，状态就像倒立摆。质心在地面的投影必须落在支撑多边形内，也就是与地面接触的脚所构成的凸包内，否则机器人会摔倒。

- **零力矩点（ZMP）**是地面上由重力和惯性力产生的净力矩为零的点。按照这一判据，只要 ZMP 留在支撑多边形内，机器人就不会倾倒。传统人形机器人控制器（如本田 ASIMO）会规划轨迹，使 ZMP 不越界。

- **中央模式发生器（CPG）**是受生物运动启发的振荡器控制器。动物通过脊髓中的神经回路产生有节律的步态，例如行走、小跑和奔跑，不需要大脑持续控制。CPG 使用一组耦合微分方程：

$$\dot{\phi}_i = \omega_i + \sum_j w_{ij} \sin(\phi_j - \phi_i - \psi_{ij})$$


- 其中，$\phi_i$ 是第 $i$ 个振荡器的相位，$\omega_i$ 是其自然频率，$w_{ij}$ 是耦合强度，$\psi_{ij}$ 是目标相位偏移。不同的相位关系会形成不同步态：所有腿同步运动形成跳跃式步态（bound），腿成对交替运动形成小跑（trot），依次迈步则形成行走（walk）。正弦耦合会让振荡器同步，类似第 3 章中傅里叶级数把运动分解为不同频率的分量。

- **用于移动的强化学习**已成为训练敏捷四足和人形机器人的主要方法。机器人在仿真中通过试错学习策略 $\pi(\mathbf{a} \mid \mathbf{o})$（第 6 章介绍过），奖励项包括前进速度、稳定性和能效，惩罚项包括摔倒、关节超限和动作抖动。

- Agility Robotics、Boston Dynamics 和多所高校实验室的近期研究表明，强化学习策略在移动时往往比手工设计的控制器更能适应变化。策略可以学会在受推后恢复、适应地形变化，并处理工程师没有预先设想的情况。训练通常使用带域随机化的 PPO（第 6 章）。

- **四足机器人**（例如 Boston Dynamics Spot 和 Unitree Go2）已成为足式机器人的常见平台。四条腿提供了天然的稳定性：移动一条腿时，其余三条腿可以支撑机身。四足机器人的强化学习策略已能实现每秒 3 米以上的奔跑、爬楼梯、穿越崎岖地面，以及被踢后恢复平衡。

- **人形机器人移动**更困难，因为双足机器人的支撑多边形更小，质心也更高。Tesla Optimus、Figure 和 Unitree H1 等项目采用经过奖励塑形的仿真强化学习。人形机器人既要学会行走，也要协调手臂摆动来保持平衡、穿越不平地面，并在受到扰动后恢复。

## 机器人学习中的安全

- 机器人在强化学习中随机探索，可能损坏自身、周围环境，或伤及附近的人。**安全机器人学习**会限制探索，避免灾难性后果。

- **受约束强化学习**为马尔可夫决策过程（MDP，第 6 章）加入安全约束。目标是在 $J_c(\pi) \leq d$ 的条件下最大化奖励。其中，$J_c$ 是期望累计成本，例如碰撞次数；$d$ 是允许的成本上限。受约束策略优化（CPO）等算法在 PPO 的基础上处理这些约束。

- **安全包络**为机器人划出硬性边界，学习到的策略也不能越过。安全控制器会监测机器人状态；如果系统即将违反约束，控制器就覆盖学习策略，例如机器人接近关节限位、在人附近移动过快，或施力超过阈值时。这样分层后，学习算法负责完成任务，安全层负责守住约束。

- **风险感知规划**会显式建模环境中的不确定性和机器人自身状态估计的不确定性。规划时不只考虑最可能出现的结果，还要在置信界内考虑最坏情况。这与第 2 章介绍的条件数有关：条件良好的系统能承受扰动；风险感知规划也会寻找在扰动下仍能保持安全的控制策略。

## 编程任务（使用 Colab 或 notebook）

1. 为简单的平面双连杆机械臂实现正运动学，并计算、绘制不同关节角下的末端执行器位置。

**PyTorch**

```python
import torch
import matplotlib.pyplot as plt

def forward_kinematics(q1, q2, l1=1.0, l2=0.8):
    """Compute joint and end-effector positions for a 2-link arm."""
    q1_t = torch.tensor(q1, dtype=torch.float32)
    q2_t = torch.tensor(q2, dtype=torch.float32)
    x1 = l1 * torch.cos(q1_t)
    y1 = l1 * torch.sin(q1_t)
    x2 = x1 + l2 * torch.cos(q1_t + q2_t)
    y2 = y1 + l2 * torch.sin(q1_t + q2_t)
    return torch.stack([torch.tensor(0.0), x1, x2]), torch.stack([torch.tensor(0.0), y1, y2])

fig, ax = plt.subplots(figsize=(6, 6))
configs = [(0.5, 0.3), (1.0, -0.5), (1.5, 1.0), (2.0, -1.5)]
colors = ["#e74c3c", "#3498db", "#27ae60", "#9b59b6"]

for (q1, q2), c in zip(configs, colors):
    xs, ys = forward_kinematics(q1, q2)
    ax.plot(xs.numpy(), ys.numpy(), "o-", color=c, linewidth=2, markersize=6,
            label=f"q=({q1:.1f}, {q2:.1f})")

ax.set_xlim(-2, 2); ax.set_ylim(-2, 2)
ax.set_aspect("equal"); ax.grid(True); ax.legend()
ax.set_title("2-Link Robot Arm: Forward Kinematics")
plt.show()
```

**JAX**

```python
import jax.numpy as jnp
import matplotlib.pyplot as plt

def forward_kinematics(q1, q2, l1=1.0, l2=0.8):
    """Compute joint and end-effector positions for a 2-link arm."""
    x1 = l1 * jnp.cos(q1)
    y1 = l1 * jnp.sin(q1)
    x2 = x1 + l2 * jnp.cos(q1 + q2)
    y2 = y1 + l2 * jnp.sin(q1 + q2)
    return jnp.array([0, x1, x2]), jnp.array([0, y1, y2])

fig, ax = plt.subplots(figsize=(6, 6))
configs = [(0.5, 0.3), (1.0, -0.5), (1.5, 1.0), (2.0, -1.5)]
colors = ["#e74c3c", "#3498db", "#27ae60", "#9b59b6"]

for (q1, q2), c in zip(configs, colors):
    xs, ys = forward_kinematics(q1, q2)
    ax.plot(xs, ys, "o-", color=c, linewidth=2, markersize=6,
            label=f"q=({q1:.1f}, {q2:.1f})")

ax.set_xlim(-2, 2); ax.set_ylim(-2, 2)
ax.set_aspect("equal"); ax.grid(True); ax.legend()
ax.set_title("2-Link Robot Arm: Forward Kinematics")
plt.show()
```

2. 使用雅可比伪逆实现逆运动学。从一个初始构型出发，通过迭代把末端执行器移动到目标位置。

任务说明称初始构型随机，但下面代码实际固定使用数组 [0.1, 0.1]。代码还使用阻尼伪逆来处理接近奇异位形的情况。

**PyTorch**

```python
import torch
import matplotlib.pyplot as plt

l1, l2 = 1.0, 0.8

def end_effector(q):
    x = l1 * torch.cos(q[0]) + l2 * torch.cos(q[0] + q[1])
    y = l1 * torch.sin(q[0]) + l2 * torch.sin(q[0] + q[1])
    return torch.stack([x, y])

target = torch.tensor([0.5, 1.2])
q = torch.tensor([0.1, 0.1])
trajectory = [end_effector(q)]

for _ in range(50):
    pos = end_effector(q)
    error = target - pos
    if torch.linalg.norm(error) < 1e-4:
        break
    J = torch.func.jacrev(end_effector)(q)
    # Damped pseudo-inverse to handle near-singularities
    dq = J.T @ torch.linalg.solve(J @ J.T + 0.01 * torch.eye(2), error)
    q = q + dq
    trajectory.append(end_effector(q))

traj = torch.stack(trajectory)
plt.plot(traj[:, 0].numpy(), traj[:, 1].numpy(), "b.-", label="end-effector path")
plt.plot(target[0].item(), target[1].item(), "r*", markersize=15, label="target")
plt.gca().set_aspect("equal"); plt.grid(True); plt.legend()
plt.title(f"IK converged in {len(trajectory)-1} steps")
plt.show()
```

**JAX**

```python
import jax
import jax.numpy as jnp
import matplotlib.pyplot as plt

l1, l2 = 1.0, 0.8

def end_effector(q):
    x = l1 * jnp.cos(q[0]) + l2 * jnp.cos(q[0] + q[1])
    y = l1 * jnp.sin(q[0]) + l2 * jnp.sin(q[0] + q[1])
    return jnp.array([x, y])

jacobian_fn = jax.jacobian(end_effector)

target = jnp.array([0.5, 1.2])
q = jnp.array([0.1, 0.1])
trajectory = [end_effector(q)]

for _ in range(50):
    pos = end_effector(q)
    error = target - pos
    if jnp.linalg.norm(error) < 1e-4:
        break
    J = jacobian_fn(q)
    # Damped pseudo-inverse to handle near-singularities
    dq = J.T @ jnp.linalg.solve(J @ J.T + 0.01 * jnp.eye(2), error)
    q = q + dq
    trajectory.append(end_effector(q))

traj = jnp.stack(trajectory)
plt.plot(traj[:, 0], traj[:, 1], "b.-", label="end-effector path")
plt.plot(*target, "r*", markersize=15, label="target")
plt.gca().set_aspect("equal"); plt.grid(True); plt.legend()
plt.title(f"IK converged in {len(trajectory)-1} steps")
plt.show()
```

3. 模拟一个简单的 PID 控制器，使关节跟踪目标轨迹，并观察调节控制增益的影响。

代码将期望速度简化为零来计算误差变化率；若要测试完整的轨迹跟踪，应把已知的期望速度纳入微分项。

**PyTorch**

```python
import torch
import matplotlib.pyplot as plt

# Desired trajectory: smooth sinusoidal motion
dt = 0.01
t = torch.arange(0.0, 5.0, dt)
q_desired = torch.sin(2 * t)

# Simulate second-order dynamics: m * q_ddot + b * q_dot = tau
m, b_damp = 1.0, 0.5

for Kp, Kd, Ki, label in [(10, 5, 0, "PD only"), (10, 5, 2, "PID"), (50, 10, 2, "Aggressive PID")]:
    q, q_dot, integral = 0.0, 0.0, 0.0
    qs = []
    for i in range(len(t)):
        error = q_desired[i].item() - q
        integral += error * dt
        d_error = -q_dot  # derivative of error (desired velocity is known but simplified here)
        tau = Kp * error + Kd * d_error + Ki * integral
        q_ddot = (tau - b_damp * q_dot) / m
        q_dot += q_ddot * dt
        q += q_dot * dt
        qs.append(q)

    plt.plot(t.numpy(), qs, label=label)

plt.plot(t.numpy(), q_desired.numpy(), "k--", label="desired", linewidth=2)
plt.xlabel("Time (s)"); plt.ylabel("Joint angle")
plt.legend(); plt.title("PID Controller Tracking")
plt.show()
```

**JAX**

```python
import jax.numpy as jnp
import matplotlib.pyplot as plt

# Desired trajectory: smooth sinusoidal motion
dt = 0.01
t = jnp.arange(0, 5, dt)
q_desired = jnp.sin(2 * t)

# Simulate second-order dynamics: m * q_ddot + b * q_dot = tau
m, b_damp = 1.0, 0.5

for Kp, Kd, Ki, label in [(10, 5, 0, "PD only"), (10, 5, 2, "PID"), (50, 10, 2, "Aggressive PID")]:
    q, q_dot, integral = 0.0, 0.0, 0.0
    qs = []
    for i in range(len(t)):
        error = q_desired[i] - q
        integral += error * dt
        d_error = -q_dot  # derivative of error (desired velocity is known but simplified here)
        tau = Kp * error + Kd * d_error + Ki * integral
        q_ddot = (tau - b_damp * q_dot) / m
        q_dot += q_ddot * dt
        q += q_dot * dt
        qs.append(float(q))

    plt.plot(t, qs, label=label)

plt.plot(t, q_desired, "k--", label="desired", linewidth=2)
plt.xlabel("Time (s)"); plt.ylabel("Joint angle")
plt.legend(); plt.title("PID Controller Tracking")
plt.show()
```

> 非 Python 实现不在本地学习路径中维护；可在[上游原文的 Jacobi（Rust）示例](https://github.com/HenryNdubuaku/intelligent-systems-compendium/blob/main/chapter%2014%20-%20autonomous%20systems/02.%20robot%20learning.md)中追溯。
