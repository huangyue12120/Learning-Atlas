---
kind: theory-translation
source:
  repository: maths-cs-ai-compendium
  path: chapter 12 - neuroAI/06. brain machine interfaces.md
  branch: main
  revision: 106eb29316ccc119d56becef3eba1d23dd107cae
  sha256: 39b1c06ee61a6818cdc40db95b6711b140a5ef2041f06373d91756d91f79c02e
status: reviewed
---
# 脑机接口

*脑机接口（Brain-Machine Interface，BCI）在神经组织与计算机之间建立直接数字通路，将微弱电活动转成动作、语言或感觉。本篇收束第 12 章 NeuroAI，介绍记录物理、信号处理、解码模型、长期漂移和人机协同的伦理边界。*

## 连接皮层与硅芯片

- 大脑并行处理记忆、视觉与语言，但向计算机表达时常受键盘和语音等输出通道限制。
- **BCI**绕过肌肉及外周神经，直接读取神经群体活动；双向系统还把感觉信息写回神经系统。它把本章神经放电与低维流形理论用于物理接口。
- 对 ALS、脑干卒中或高位脊髓损伤患者，运动皮层可能仍保有活动；研究中的临床接口可解码尝试动作或尝试说话，驱动光标、机械臂与语音合成。**编者注：**这些是冻结原文中的研究实例，不代表对所有患者有效或已普遍可及，也不等于读取任意思想。

## 记录方式：信号与侵入性的权衡

- 神经元电流产生微伏级信号；颅骨会衰减并模糊信号。电极离细胞越近，通常分辨率越高，同时手术和生物风险也更大。

![EEG、ECoG、血管内 Stentrode 与皮层微电极的记录深度，以及空间分辨率和手术侵入性之间的权衡](../images/bci_recording_spectrum.svg)

- 如同隔着音乐厅外墙听声音，头皮能感知群体节律，却很难分辨单个细胞；向内靠近可改善记录，但会增加风险。
- **非侵入式 EEG、fNIRS、MEG**：EEG 在头皮记录大量神经元同步活动形成的电位；fNIRS 测血氧变化，响应较慢；MEG 在屏蔽环境中测微弱磁场。不需手术，适合睡眠、癫痫节律或粗粒度状态分析，但厘米级模糊和低带宽限制快速精细解码。原文举例信号频段通常低于 $40\text{--}100\,\text{Hz}$；不能把这一范围等同于所有模态相同的采样率。
- **半侵入式 ECoG 与 Stentrode**：ECoG 将薄电极片放在颅骨下皮层表面，不穿入皮层，可记录毫米级群体活动和至约 $200\,\text{Hz}$ 的高频信号。血管内 Stentrode 经静脉置于运动皮层附近的上矢状窦，避免开颅，但仍是植入手术。
- **皮层内微电极**必须距胞体几十微米才能分辨单细胞。Utah array 是约 4 mm 尺度、约 100 针的刚性硅阵列；Neuralink 等柔性聚合物丝尝试以更细、更柔软的多通道探针适应脑组织运动。
- **生物相容性**仍是长期难题：柔软脑组织与硬探针的机械失配会激活小胶质细胞与星形胶质细胞，形成胶质瘢痕，逐渐降低记录幅度。减小刚度和体积有助于降低反应，但不能消除风险。

## 神经信号采集与预处理

- 皮层内电极可按 $30\,\text{kHz}$ 采样。原始电压含尖峰与慢波，可用第 09 章的 DSP 和频谱工具分离。
- **动作电位（spikes）**：约 $300\,\text{Hz}$ 以上高通后可检测约 $1\,\text{ms}$ 的短暂波形；阈值可取背景噪声标准差的 $-4.5$ 倍。一个电极可能记录多个细胞，**尖峰分类（spike sorting）**用 PCA（第 02 章）与聚类区分波形；临床多通道系统也常直接统计每 $20\,\text{ms}$ 的阈值穿越数以提高稳健性。
- **局部场电位（LFP）**：约 $300\,\text{Hz}$ 以下低通保留群体突触活动。频带包括 delta（$1\text{--}4\,\text{Hz}$）、theta（$4\text{--}8\,\text{Hz}$）、alpha/mu（$8\text{--}13\,\text{Hz}$）、beta（$13\text{--}30\,\text{Hz}$）及 high-gamma（$70\text{--}200\,\text{Hz}$）；其功率和神经群体活动有关，ECoG 语音解码常使用高伽马特征。频带与心理功能的对应不是一一诊断关系。
- **伪迹剔除**处理 50/60 Hz 工频、眼动、肌电及线缆运动。窄带陷波抑制工频，公共平均参考减去各通道共同成分，ICA 可帮助识别眼动成分；必须检查是否同时损伤目标信号。

## 神经解码架构

- 每 $10\text{--}20\,\text{ms}$ 获取尖峰计数或高伽马特征后，解码器将其映射为连续动作或离散词语。方法从线性状态空间发展到深度序列模型。

![从 30 kHz 采集、流形对齐、神经解码到执行器和感觉反馈的双向闭环](../images/bci_neural_decoding_loop.svg)

### Wiener 与 Kalman 运动解码

- **Wiener 滤波器**用过去 $L$ 个时间窗的放电向量线性预测光标速度 $\hat{\mathbf{v}}_t$，可通过最小二乘拟合；计算快，但噪声可能使光标抖动。
- **Kalman 滤波器**结合平滑运动先验与神经观测模型，类似第 14 章机器人状态估计。状态 $\mathbf{x}_t$ 可含位置、速度与偏置，观测 $\mathbf{y}_t$ 为神经特征：

$$\mathbf{x}_t = A \mathbf{x}_{t-1} + \mathbf{w}_t, \qquad \mathbf{y}_t = C \mathbf{x}_t + \mathbf{v}_t$$

- 过程噪声 $\mathbf{w}_t\sim\mathcal{N}(0,Q)$、观测噪声 $\mathbf{v}_t\sim\mathcal{N}(0,R)$。先预测状态，再比较预测放电 $C\hat{\mathbf{x}}_{t|t-1}$ 与实际观测，用 Kalman 增益 $K_t$ 校正；平滑程度和准确度取决于模型及噪声假设。

### 想象书写与语音的深度序列解码

- 逐字点选键盘约每分钟 10–15 词。GRU/RNN、Transformer 可直接解码更丰富的运动意图，减少逐字选择的限制。
- 原文列举 Willett 等 2021 年的想象书写研究，RNN 达到约每分钟 90 字符；尝试说话的语音 BCI 研究达到每分钟约 60–80 词。这些数字来自特定参与者与实验条件，不是通用临床承诺。
- 语音解码使用此前两类机器学习工具：
- **CTC 损失**不要求逐帧音素标签：RNN 在每个约 $20\,\text{ms}$ 帧输出音素与 blank 概率，训练时对所有合法单调对齐求和，思路与第 10 章 ASR 相同。
- **语言模型重评分**对 beam 候选按语言合理性打分，可降低词错误率。原文以错误率减半举例；先验也可能把少见表达改成常见句子，须验证对用户真实意图的忠实度。

## 非平稳性、漂移与流形对齐

- 周一训练的解码器可能在周四变差，数周后失效。
- **电极微运动**、胶质包裹与突触可塑性会改变通道所记录的细胞。约几十微米的移动就可能让同一通道转而记录另一神经元。
- 群体活动有时仍保留相对稳定的低维结构，给跨天解码提供对齐机会。**编者注：**稳定流形是建模假设，不保证所有疾病、任务与长期变化都只有刚性旋转。
- 设第 $k$ 天与参考日潜变量为 $\mathbf{Z}_k,\mathbf{Z}_0\in\mathbb{R}^{T\times d}$。**正交 Procrustes**寻找保持长度的对齐：

$$\min_{R^\top R=I}\;\|\mathbf{Z}_k R-\mathbf{Z}_0\|_F^2$$

- 若 $\mathbf{Z}_k^\top\mathbf{Z}_0=U\Sigma V^\top$，最优正交矩阵为 $R^\star=UV^\top$，可含反射。CCA 或分布匹配也是可选路线。**编者注：**闭式解需要配对或可比较轨迹，不能仅凭 SVD 保证无需校准且数月有效。

## 双向 BCI 与神经刺激

- 缺少触觉时抓纸杯容易捏坏或掉落；动作输出还需要感觉反馈。
- **双向 BCI**读取意图，并用微小、电荷平衡的脉冲写入感觉信息。
- **皮层内微刺激（ICMS）**将机械手指端压力传感器信号转成初级躯体感觉皮层 S1 的微安级刺激。原文报告参与者感到局部触压，某些抓取实验耗时近乎减半；结果依实验与个体而变。
- **闭环深部脑刺激（DBS）**依据基底节病理 beta 活动等生物标志调节刺激，减少持续开放环刺激的能耗和副作用。原文也提到癫痫预警与响应刺激；这些临床系统不应被理解为同一植入靶点或同一获批适应证。
- **协同适应**：解码器学习用户，大脑也通过可塑性调整活动；长期表现需要将人和算法视为共同变化的闭环。

## 伦理、神经隐私与人机协同

- 神经记录可能暴露非用户主动表达的信息；当前解码能力有限，但数据使用和控制权应从设计阶段明确。
- 原文提出四项伦理承诺：
- **神经隐私与认知自由**：原始记录由个人控制，尽量本地处理，反对广告、职场监控或胁迫用途。这里是伦理主张，不等于各地区已有相同法律。
- **主体性与作者身份**：语言模型纠正神经音素时，应透明且忠于用户原意，避免以更常见或商业化的表达替代其声音。
- **长期维护与维修权**：植入设备需要持续维护、退出安排、长期资金与适当开放标准，避免企业倒闭后患者失去支持。
- **公平可及**：恢复性技术应服务不同收入水平的残障与神经疾病人群。
- 本章六篇连接神经放电、层级表征、可塑性、主动推断与双向接口。后续第 13 章多模态学习和第 14 章自主系统继续讨论跨模态和具身智能。

## 要点回顾

- BCI 直接连接皮层与计算机，将意图转成动作和语音，也可提供感觉反馈。
- 从头皮 EEG 到 ECoG、血管内电极、皮层内阵列，分辨率与带宽改善伴随更高侵入性及长期生物相容性难题。
- 约 $30\,\text{kHz}$ 原始记录可提取高于 $300\,\text{Hz}$ 的尖峰与较低频 LFP，处理工频和运动伪迹后供解码使用。
- Kalman 状态空间模型可平滑光标；RNN/Transformer、CTC 与语言模型重评分可支持语音解码。实验中的每分钟 60–80 词不等同于普遍性能。
- 漂移可尝试通过流形对齐缓解；双向刺激形成协同适应闭环，同时要求隐私、主体性与长期维护保障。

## 编程任务（可用 Colab 或 notebook）

1. 合成含两个锥体神经元动作电位的高采样率噪声信号；阈值检测后截取约 $1\,\text{ms}$ 波形，用 SVD/PCA 做尖峰分类。观察低维分布，而非假设每次检测都来自真实单细胞。

**PyTorch**

```python
import torch
import matplotlib.pyplot as plt

torch.manual_seed(10)
fs, n_samples, win = 30000.0, 7500, 30  # 0.25 s at 30 kHz, 1 ms window
t_w = torch.linspace(0.0, 1.0, win)
template_a = -4.2 * torch.exp(-((t_w - 0.35) / 0.10) ** 2) + 1.8 * torch.exp(-((t_w - 0.65) / 0.16) ** 2)
template_b = -2.8 * torch.exp(-((t_w - 0.32) / 0.14) ** 2) + 2.6 * torch.exp(-((t_w - 0.60) / 0.14) ** 2)

spike_starts = list(range(80, n_samples - 80, 140))
true_labels = (torch.rand(len(spike_starts)) > 0.5).long()
amp_jitter = 1.0 + 0.08 * torch.randn(len(spike_starts))

trace = 0.45 * torch.randn(n_samples)
for idx, start in enumerate(spike_starts):
    tmpl = template_a if true_labels[idx].item() == 0 else template_b
    trace[start : start + win] += tmpl * amp_jitter[idx]

# Threshold crossing detection and 1 ms waveform extraction
noise_std = (torch.median(torch.abs(trace)) / 0.6745).item()
thresh = -4.0 * noise_std
below = trace < thresh
snippets, i = [], 15
while i < n_samples - 20:
    if bool(below[i]):
        trough = i + int(torch.argmin(trace[i : i + 15]))
        if trough >= 10 and trough + 20 <= n_samples:
            snippets.append(trace[trough - 10 : trough + 20])
        i = trough + 30
    else:
        i += 1

W = torch.stack(snippets, dim=0)
W_c = W - W.mean(dim=0, keepdim=True)
_, _, Vt = torch.linalg.svd(W_c, full_matrices=False)
Z_pca = W_c @ Vt[:2].T

# Two-means clustering in PC1-PC2 space
c0, c1 = Z_pca[0].clone(), Z_pca[1].clone()
for _ in range(15):
    assign = (((Z_pca - c1) ** 2).sum(dim=1) < ((Z_pca - c0) ** 2).sum(dim=1)).float()
    c0 = (Z_pca * (1.0 - assign).unsqueeze(1)).sum(dim=0) / (1.0 - assign).sum().clamp_min(1.0)
    c1 = (Z_pca * assign.unsqueeze(1)).sum(dim=0) / assign.sum().clamp_min(1.0)

print(f"Detected {W.shape[0]} spikes (planted {len(spike_starts)}), noise std: {noise_std:.2f}")

fig, axes = plt.subplots(1, 2, figsize=(11, 3.8))
axes[0].plot(torch.arange(1500) / fs * 1000.0, trace[:1500], color="#3498db", lw=0.9)
axes[0].axhline(thresh, color="#e74c3c", ls="--", lw=1.2, label="Threshold")
axes[0].set_title("Simulated 30 kHz Voltage Trace (First 50 ms)"); axes[0].set_xlabel("Time (ms)"); axes[0].set_ylabel("Voltage"); axes[0].legend()
axes[1].scatter(Z_pca[assign == 0, 0], Z_pca[assign == 0, 1], color="#9b59b6", alpha=0.75, label="Unit 1")
axes[1].scatter(Z_pca[assign == 1, 0], Z_pca[assign == 1, 1], color="#27ae60", alpha=0.75, label="Unit 2")
axes[1].set_title("PCA Spike Sorting Clusters"); axes[1].set_xlabel("PC 1"); axes[1].set_ylabel("PC 2"); axes[1].legend()
plt.tight_layout(); plt.show()
```

**JAX**

```python
import jax
import jax.numpy as jnp
import matplotlib.pyplot as plt

key = jax.random.PRNGKey(10)
fs, n_samples, win = 30000.0, 7500, 30  # 0.25 s at 30 kHz, 1 ms window
t_w = jnp.linspace(0.0, 1.0, win)
template_a = -4.2 * jnp.exp(-((t_w - 0.35) / 0.10) ** 2) + 1.8 * jnp.exp(-((t_w - 0.65) / 0.16) ** 2)
template_b = -2.8 * jnp.exp(-((t_w - 0.32) / 0.14) ** 2) + 2.6 * jnp.exp(-((t_w - 0.60) / 0.14) ** 2)

# Assemble planted spikes functionally via concatenated segments
key, k_noise, k_lbl, k_amp = jax.random.split(key, 4)
spike_starts = list(range(80, n_samples - 80, 140))
true_labels = (jax.random.uniform(k_lbl, (len(spike_starts),)) > 0.5).astype(jnp.int32)
amp_jitter = 1.0 + 0.08 * jax.random.normal(k_amp, (len(spike_starts),))

segments, cursor = [], 0
for idx, start in enumerate(spike_starts):
    if start > cursor:
        segments.append(jnp.zeros(start - cursor))
    tmpl = template_a if int(true_labels[idx]) == 0 else template_b
    segments.append(tmpl * amp_jitter[idx])
    cursor = start + win
if cursor < n_samples:
    segments.append(jnp.zeros(n_samples - cursor))
trace = 0.45 * jax.random.normal(k_noise, (n_samples,)) + jnp.concatenate(segments)

# Threshold crossing detection and 1 ms waveform extraction
noise_std = float(jnp.median(jnp.abs(trace)) / 0.6745)
thresh = -4.0 * noise_std
below = trace < thresh
snippets, i = [], 15
while i < n_samples - 20:
    if bool(below[i]):
        trough = i + int(jnp.argmin(trace[i:i + 15]))
        if trough >= 10 and trough + 20 <= n_samples:
            snippets.append(trace[trough - 10:trough + 20])
        i = trough + 30
    else:
        i += 1

W = jnp.stack(snippets, axis=0)
W_c = W - jnp.mean(W, axis=0, keepdims=True)
_, _, Vt = jnp.linalg.svd(W_c, full_matrices=False)
Z_pca = jnp.dot(W_c, Vt[:2].T)

# Two-means clustering in PC1-PC2 space
c0, c1 = Z_pca[0], Z_pca[1]
for _ in range(15):
    assign = (jnp.sum((Z_pca - c1) ** 2, axis=1) < jnp.sum((Z_pca - c0) ** 2, axis=1)).astype(jnp.float32)
    c0 = jnp.sum(Z_pca * (1.0 - assign)[:, None], axis=0) / jnp.maximum(jnp.sum(1.0 - assign), 1.0)
    c1 = jnp.sum(Z_pca * assign[:, None], axis=0) / jnp.maximum(jnp.sum(assign), 1.0)

print(f"Detected {W.shape[0]} spikes (planted {len(spike_starts)}), noise std: {noise_std:.2f}")

fig, axes = plt.subplots(1, 2, figsize=(11, 3.8))
axes[0].plot(jnp.arange(1500) / fs * 1000.0, trace[:1500], color="#3498db", lw=0.9)
axes[0].axhline(thresh, color="#e74c3c", ls="--", lw=1.2, label="Threshold")
axes[0].set_title("Simulated 30 kHz Voltage Trace (First 50 ms)"); axes[0].set_xlabel("Time (ms)"); axes[0].set_ylabel("Voltage"); axes[0].legend()
axes[1].scatter(Z_pca[assign == 0, 0], Z_pca[assign == 0, 1], color="#9b59b6", alpha=0.75, label="Unit 1")
axes[1].scatter(Z_pca[assign == 1, 0], Z_pca[assign == 1, 1], color="#27ae60", alpha=0.75, label="Unit 2")
axes[1].set_title("PCA Spike Sorting Clusters"); axes[1].set_xlabel("PC 1"); axes[1].set_ylabel("PC 2"); axes[1].legend()
plt.tight_layout(); plt.show()
```

2. 从零实现 Kalman 神经光标解码：40 个余弦调谐运动神经元产生含噪观测，比较瞬时最小二乘与递归 Kalman 的轨迹和 MSE。示例使用真实初始状态，并非完全盲解码。

**PyTorch**

```python
import math
import torch
import matplotlib.pyplot as plt

torch.manual_seed(21)
T, dt, n_neurons = 220, 0.05, 40
t = torch.arange(T, dtype=torch.float32) * dt
X_true = torch.stack([
    torch.sin(0.9 * t), 0.65 * torch.sin(1.8 * t),
    0.9 * torch.cos(0.9 * t), 1.17 * torch.cos(1.8 * t),
], dim=1)

# 40 cosine-tuned motor cortex neurons observing velocity with Gaussian spike noise
pref = torch.rand(n_neurons) * (2.0 * math.pi)
C_true = torch.cat([
    torch.zeros(n_neurons, 2),
    torch.stack([torch.cos(pref), torch.sin(pref)], dim=1) * 1.4,
], dim=1)
baseline = 2.0 + 0.5 * torch.randn(n_neurons)
Y_neural = baseline.unsqueeze(0) + X_true @ C_true.T + 0.95 * torch.randn(T, n_neurons)

# Calibrate C_hat and noise covariance R_hat on first 100 steps
split = 100
y_mean = Y_neural[:split].mean(dim=0, keepdim=True)
Y_cal, X_cal = Y_neural[:split] - y_mean, X_true[:split]
C_hat = Y_cal.T @ torch.linalg.pinv(X_cal.T)
resid = Y_cal - X_cal @ C_hat.T
R_hat = (resid.T @ resid) / split + 0.05 * torch.eye(n_neurons)

A = torch.tensor([[1.0, 0.0, dt, 0.0], [0.0, 1.0, 0.0, dt],
                  [0.0, 0.0, 0.95, 0.0], [0.0, 0.0, 0.0, 0.95]])
Q = torch.diag(torch.tensor([1e-4, 1e-4, 0.03, 0.03]))

Y_test, X_test = Y_neural[split:] - y_mean, X_true[split:]
v_raw = Y_test @ torch.linalg.pinv(C_hat[:, 2:]).T
raw_pos = torch.cat([X_test[:1, :2], X_test[:1, :2] + torch.cumsum(dt * v_raw[1:], dim=0)], dim=0)

x_est, P_est, kf_states, I4 = X_test[0].clone(), 0.05 * torch.eye(4), [X_test[0]], torch.eye(4)
for k in range(1, len(Y_test)):
    x_pred = A @ x_est
    P_pred = A @ P_est @ A.T + Q
    K = P_pred @ C_hat.T @ torch.linalg.inv(C_hat @ P_pred @ C_hat.T + R_hat)
    x_est = x_pred + K @ (Y_test[k] - C_hat @ x_pred)
    P_est = (I4 - K @ C_hat) @ P_pred
    kf_states.append(x_est)
kf_states = torch.stack(kf_states, dim=0)

mse_raw = ((raw_pos - X_test[:, :2]) ** 2).mean().item()
mse_kf = ((kf_states[:, :2] - X_test[:, :2]) ** 2).mean().item()
print(f"Cursor MSE -> Raw Decoder: {mse_raw:.4f}, Kalman Filter: {mse_kf:.4f}")

plt.figure(figsize=(6.8, 4.6))
plt.plot(X_test[:, 0], X_test[:, 1], color="#333", lw=2.5, label="True Path")
plt.plot(raw_pos[:, 0], raw_pos[:, 1], color="#e74c3c", lw=1.3, alpha=0.75, label=f"Raw (MSE={mse_raw:.3f})")
plt.plot(kf_states[:, 0], kf_states[:, 1], color="#27ae60", lw=2.2, label=f"Kalman (MSE={mse_kf:.3f})")
plt.title("Neural Cursor Decoding From 40 Noisy Motor Neurons"); plt.xlabel("Cursor X"); plt.ylabel("Cursor Y")
plt.legend(); plt.tight_layout(); plt.show()
```

**JAX**

```python
import jax
import jax.numpy as jnp
import matplotlib.pyplot as plt

key = jax.random.PRNGKey(21)
T, dt, n_neurons = 220, 0.05, 40
t = jnp.arange(T) * dt
X_true = jnp.stack([jnp.sin(0.9 * t), 0.65 * jnp.sin(1.8 * t),
                    0.9 * jnp.cos(0.9 * t), 1.17 * jnp.cos(1.8 * t)], axis=1)

# 40 cosine-tuned motor cortex neurons observing velocity with Gaussian spike noise
key, k_pref, k_base, k_noise = jax.random.split(key, 4)
pref = jax.random.uniform(k_pref, (n_neurons,), minval=0.0, maxval=2.0 * jnp.pi)
C_true = jnp.concatenate([jnp.zeros((n_neurons, 2)),
                          jnp.stack([jnp.cos(pref), jnp.sin(pref)], axis=1) * 1.4], axis=1)
baseline = 2.0 + 0.5 * jax.random.normal(k_base, (n_neurons,))
Y_neural = baseline[None, :] + jnp.dot(X_true, C_true.T) + 0.95 * jax.random.normal(k_noise, (T, n_neurons))

# Calibrate linear observation matrix C_hat and noise covariance R_hat on first 100 steps
split = 100
y_mean = jnp.mean(Y_neural[:split], axis=0, keepdims=True)
Y_cal, X_cal = Y_neural[:split] - y_mean, X_true[:split]
C_hat = jnp.dot(Y_cal.T, jnp.linalg.pinv(X_cal.T))
resid = Y_cal - jnp.dot(X_cal, C_hat.T)
R_hat = jnp.dot(resid.T, resid) / split + 0.05 * jnp.eye(n_neurons)

A = jnp.array([[1.0, 0.0, dt, 0.0], [0.0, 1.0, 0.0, dt],
               [0.0, 0.0, 0.95, 0.0], [0.0, 0.0, 0.0, 0.95]])
Q = jnp.diag(jnp.array([1e-4, 1e-4, 0.03, 0.03]))

Y_test, X_test = Y_neural[split:] - y_mean, X_true[split:]
v_raw = jnp.dot(Y_test, jnp.linalg.pinv(C_hat[:, 2:]).T)
raw_pos = [X_test[0, :2]]
for k in range(1, len(Y_test)):
    raw_pos.append(raw_pos[-1] + dt * v_raw[k])
raw_pos = jnp.stack(raw_pos, axis=0)

x_est, P_est, kf_states, I4 = X_test[0], 0.05 * jnp.eye(4), [X_test[0]], jnp.eye(4)
for k in range(1, len(Y_test)):
    x_pred = jnp.dot(A, x_est)
    P_pred = jnp.dot(jnp.dot(A, P_est), A.T) + Q
    K = jnp.dot(jnp.dot(P_pred, C_hat.T), jnp.linalg.inv(jnp.dot(jnp.dot(C_hat, P_pred), C_hat.T) + R_hat))
    x_est = x_pred + jnp.dot(K, Y_test[k] - jnp.dot(C_hat, x_pred))
    P_est = jnp.dot(I4 - jnp.dot(K, C_hat), P_pred)
    kf_states.append(x_est)
kf_states = jnp.stack(kf_states, axis=0)

mse_raw = float(jnp.mean((raw_pos - X_test[:, :2]) ** 2))
mse_kf = float(jnp.mean((kf_states[:, :2] - X_test[:, :2]) ** 2))
print(f"Cursor MSE -> Raw Decoder: {mse_raw:.4f}, Kalman Filter: {mse_kf:.4f}")

plt.figure(figsize=(6.8, 4.6))
plt.plot(X_test[:, 0], X_test[:, 1], color="#333", lw=2.5, label="True Path")
plt.plot(raw_pos[:, 0], raw_pos[:, 1], color="#e74c3c", lw=1.3, alpha=0.75, label=f"Raw (MSE={mse_raw:.3f})")
plt.plot(kf_states[:, 0], kf_states[:, 1], color="#27ae60", lw=2.2, label=f"Kalman (MSE={mse_kf:.3f})")
plt.title("Neural Cursor Decoding From 40 Noisy Motor Neurons"); plt.xlabel("Cursor X"); plt.ylabel("Cursor Y")
plt.legend(); plt.tight_layout(); plt.show()
```

3. 用正交 Procrustes 对齐第 0 天与第 30 天的 3D PCA 轨迹，并复用第 0 天速度解码器，比较对齐前后的 $R^2$。**编者注：**代码以相同时间索引的合成轨迹为对应点，且随机传感矩阵不一定只引入正交变化，因此一次 SVD 不保证完全恢复；图中柱高还将很低的 $R^2$ 截在 -0.5，准确数值看打印输出。

**PyTorch**

```python
import math
import torch
import matplotlib.pyplot as plt

torch.manual_seed(77)
T, n_neurons, d_latent = 240, 64, 3
t = torch.linspace(0.0, 4.0 * math.pi, T)
Z_true = torch.stack([torch.cos(t), torch.sin(t), 0.5 * torch.sin(2.0 * t)], dim=1)
target_vel = torch.stack([-torch.sin(t), torch.cos(t)], dim=1)

# Different sensor matrices on Day 0 vs Day 30 simulate severe electrode drift
X_day0 = Z_true @ torch.randn(d_latent, n_neurons) + 0.35 * torch.randn(T, n_neurons)
X_day30 = Z_true @ torch.randn(d_latent, n_neurons) + 0.35 * torch.randn(T, n_neurons)

# Extract top-3 PCA manifolds separately for each day
X0_c = X_day0 - X_day0.mean(dim=0, keepdim=True)
X30_c = X_day30 - X_day30.mean(dim=0, keepdim=True)
_, _, Vt0 = torch.linalg.svd(X0_c, full_matrices=False)
_, _, Vt30 = torch.linalg.svd(X30_c, full_matrices=False)
Z0_pca, Z30_pca = X0_c @ Vt0[:d_latent].T, X30_c @ Vt30[:d_latent].T

# Fixed velocity decoder fitted on Day 0 only
D_day0 = torch.linalg.pinv(Z0_pca) @ target_vel
pred_day0 = Z0_pca @ D_day0
pred_unaligned = Z30_pca @ D_day0

# Orthogonal Procrustes alignment: min ||Z30_pca @ R - Z0_pca||_F
U, _, Vt = torch.linalg.svd(Z30_pca.T @ Z0_pca, full_matrices=False)
Z30_aligned = Z30_pca @ (U @ Vt)
pred_aligned = Z30_aligned @ D_day0

def r2_score(y_true, y_pred):
    return (1.0 - ((y_true - y_pred) ** 2).sum() / ((y_true - y_true.mean(dim=0)) ** 2).sum()).item()

r2_d0 = r2_score(target_vel, pred_day0)
r2_un = r2_score(target_vel, pred_unaligned)
r2_al = r2_score(target_vel, pred_aligned)
print(f"R^2 -> Day 0: {r2_d0:.3f}, Day 30 Unaligned: {r2_un:.3f}, Day 30 Aligned: {r2_al:.3f}")

fig, axes = plt.subplots(1, 2, figsize=(11, 3.8))
axes[0].plot(t, target_vel[:, 0], color="#333", lw=2.2, label="True Vel X")
axes[0].plot(t, pred_unaligned[:, 0], color="#e74c3c", lw=1.6, ls="--", label="Day 30 Unaligned")
axes[0].plot(t, pred_aligned[:, 0], color="#27ae60", lw=1.8, label="Day 30 Aligned")
axes[0].set_title("Velocity X Across 30 Days of Drift"); axes[0].set_xlabel("Time (rad)"); axes[0].set_ylabel("Vel X"); axes[0].legend()
axes[1].bar(["Day 0", "Day 30\nUnaligned", "Day 30\nAligned"], [r2_d0, max(r2_un, -0.5), r2_al],
            color=["#3498db", "#e74c3c", "#27ae60"], width=0.55)
axes[1].axhline(0.0, color="#333", lw=0.8); axes[1].set_ylim(-0.6, 1.1)
axes[1].set_title("Decoding R^2 Before vs After Procrustes"); axes[1].set_ylabel("R^2")
plt.tight_layout(); plt.show()
```

**JAX**

```python
import jax
import jax.numpy as jnp
import matplotlib.pyplot as plt

key = jax.random.PRNGKey(77)
T, n_neurons, d_latent = 240, 64, 3
t = jnp.linspace(0.0, 4.0 * jnp.pi, T)
Z_true = jnp.stack([jnp.cos(t), jnp.sin(t), 0.5 * jnp.sin(2.0 * t)], axis=1)
target_vel = jnp.stack([-jnp.sin(t), jnp.cos(t)], axis=1)

# Different sensor matrices on Day 0 vs Day 30 simulate severe electrode drift
key, k0, k30, kn0, kn30 = jax.random.split(key, 5)
X_day0 = jnp.dot(Z_true, jax.random.normal(k0, (d_latent, n_neurons))) + 0.35 * jax.random.normal(kn0, (T, n_neurons))
X_day30 = jnp.dot(Z_true, jax.random.normal(k30, (d_latent, n_neurons))) + 0.35 * jax.random.normal(kn30, (T, n_neurons))

# Extract top-3 PCA manifolds separately for each day
X0_c = X_day0 - jnp.mean(X_day0, axis=0, keepdims=True)
X30_c = X_day30 - jnp.mean(X_day30, axis=0, keepdims=True)
_, _, Vt0 = jnp.linalg.svd(X0_c, full_matrices=False)
_, _, Vt30 = jnp.linalg.svd(X30_c, full_matrices=False)
Z0_pca, Z30_pca = jnp.dot(X0_c, Vt0[:d_latent].T), jnp.dot(X30_c, Vt30[:d_latent].T)

# Fixed velocity decoder fitted on Day 0 only
D_day0 = jnp.dot(jnp.linalg.pinv(Z0_pca), target_vel)
pred_day0 = jnp.dot(Z0_pca, D_day0)
pred_unaligned = jnp.dot(Z30_pca, D_day0)

# Orthogonal Procrustes alignment: min ||Z30_pca @ R - Z0_pca||_F
U, _, Vt = jnp.linalg.svd(jnp.dot(Z30_pca.T, Z0_pca), full_matrices=False)
Z30_aligned = jnp.dot(Z30_pca, jnp.dot(U, Vt))
pred_aligned = jnp.dot(Z30_aligned, D_day0)

def r2_score(y_true, y_pred):
    return float(1.0 - jnp.sum((y_true - y_pred) ** 2) / jnp.sum((y_true - jnp.mean(y_true, axis=0)) ** 2))

r2_d0, r2_un, r2_al = r2_score(target_vel, pred_day0), r2_score(target_vel, pred_unaligned), r2_score(target_vel, pred_aligned)
print(f"R^2 -> Day 0: {r2_d0:.3f}, Day 30 Unaligned: {r2_un:.3f}, Day 30 Aligned: {r2_al:.3f}")

fig, axes = plt.subplots(1, 2, figsize=(11, 3.8))
axes[0].plot(t, target_vel[:, 0], color="#333", lw=2.2, label="True Vel X")
axes[0].plot(t, pred_unaligned[:, 0], color="#e74c3c", lw=1.6, ls="--", label="Day 30 Unaligned")
axes[0].plot(t, pred_aligned[:, 0], color="#27ae60", lw=1.8, label="Day 30 Aligned")
axes[0].set_title("Velocity X Across 30 Days of Drift"); axes[0].set_xlabel("Time (rad)"); axes[0].set_ylabel("Vel X"); axes[0].legend()
axes[1].bar(["Day 0", "Day 30\nUnaligned", "Day 30\nAligned"], [r2_d0, max(r2_un, -0.5), r2_al],
            color=["#3498db", "#e74c3c", "#27ae60"], width=0.55)
axes[1].axhline(0.0, color="#333", lw=0.8); axes[1].set_ylim(-0.6, 1.1)
axes[1].set_title("Decoding R^2 Before vs After Procrustes"); axes[1].set_ylabel("R^2")
plt.tight_layout(); plt.show()
```

> 非 Python 实现不在本地学习路径中维护；可在[上游原文的 Jacobi（Rust）示例](https://github.com/HenryNdubuaku/intelligent-systems-compendium/blob/main/chapter%2012%20-%20neuroAI/06.%20brain%20machine%20interfaces.md)中追溯。
