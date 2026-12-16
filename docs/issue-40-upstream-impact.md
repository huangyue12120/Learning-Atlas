# Issue #40 · U0 上游影响清单冻结

冻结日期：2026-12-08。范围：仅冻结来源对象、文件变化、已登记来源指纹和理论路径候选映射；不更新子模块指针、不修改课程内容、不发布版本、不关闭 Issue #40。

## 冻结基线

本轮沿用预研时已经获取、并在本次核对过的本地 `origin/main` 对象，不重新追逐浮动分支。后续上游提交不自动并入本清单；需要另做增量评估。

父仓库内容基线为 `c567f18e48a988f2753471dcfa08b25539973cfe`（v0.34.0 发布后修正理论仓库迁移地址）。盘点时只有 `docs/project-progress.md` 存在预先保留的文档修改，两个子模块工作区均干净。

| 上游仓库 | 当前发布锁定 revision（base） | 本轮冻结目标 revision（target） | `base..target` 提交数 |
| --- | --- | --- | ---: |
| `ai-engineering-from-scratch` | `a509402c0b5455d11ddc2b5fa83cc8c0d2e0692b` | `765c686696f161b328a846a91bceab24e84211d6` | 56 |
| `maths-cs-ai-compendium` | `9850ee574a370bc1cde59de98b394e953775b67d` | `106eb29316ccc119d56becef3eba1d23dd107cae` | 13 |

## 完整清单与统计口径

完整、未截断的机器可读附件为 [issue-40-upstream-impact.json](issue-40-upstream-impact.json)。它不是内容审核批准表，也不是应用运行时配置，不应自动回写译文或关联元数据。

附件 SHA-256：`5c9c9c257f3e17a95646294495c576b3478501f1097aeb83abe30250f4570532`。JSON 中每条数组记录单独占行，便于逐项检索；A 记录的 `old_path` 为 `null`，D 记录的 `new_path` 为 `null`，其余记录保留前后路径。

附件逐个仓库保存：

- `base`、`target`、对应 Git tree 和全部 `commits`。
- `changes`：全量文件状态与旧/新路径，包含课程之外的站点、手册、工具和资源，不按 Issue 正文大小截断。
- `registered_sources`：全部已登记来源，而非仅命中的文件；每项包括本地文件、来源类型、已登记 revision / SHA-256、本地文件摘要、base / target 摘要和目标状态。
- `practice_catalog`：前后课程目录、课程增删、中文适配缺口和课程范围内全部 Python 文件变化。
- `theory_catalog`：前后理论目录、目标文件摘要、纯路径增删、全部 104 个旧条目的候选映射，以及没有候选映射覆盖的目标路径。

文件变化采用 `git diff --no-ext-diff --no-textconv --name-status --find-renames=50% -l0 -z <base> <target>`，保留 Git 的相似度状态（例如 `R051`）。`-l0` 取消重命名候选数量限制；相似度只是 Git 的路径匹配证据，不代表语义等价。重命名计为一个变化记录，不再重复计入 A/D。

| 上游仓库 | A 新路径 | M 修改 | D 删除路径 | R 重命名 | 变化记录总数 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 实践 | 7506 | 594 | 0 | 0 | 8100 |
| 理论 | 182 | 51 | 39 | 25 | 297 |

实践的 8100 条变化中，423 条在 `phases/`，5320 条在 `manuals/`、1185 条在 `site/`、1038 条在 `landscape/`，其他路径共 134 条；大量新增路径不等于新增实践课程。理论仓库另有 91 条 `images/` 资源变化，后续迁移须同时检查正文资源引用。

`target_state` 取值：`unchanged` 表示原路径的目标摘要与已登记摘要一致，`changed` 表示原路径存在但摘要不同，`target_missing` 表示原路径在目标中不存在。后者不等于理论主题被删除，须结合候选映射检查。相同本地理论关联文件有 practice / theory 两条来源，不能把来源记录数当作独立文件数。

当前锁定快照的 1660 条来源记录均与已登记摘要一致。目标快照预计影响 831 条来源记录、涉及 819 个不同本地文件：19 份实践译文、385 份测验、104 份理论译文和 311 份理论关联文件；其中 12 份关联文件的实践端与理论端同时受影响，故不能把两个仓库的受影响文件数简单相加。

## U1 输入：实践课程

课程目录按已发布 Phase 0–19 的 `docs/en.md` 核对，base / target 均为 **542 课**，课程路径增删均为 0。按现有监控契约检查，缺少实践译文、中文测验或 Python 工作区练习指南的适配项均为 0。这里的“无缺口”仅指文件和来源登记存在，不表示旧内容已经适配目标快照。

| 已登记来源类型 | 目标原路径内容变化 | 目标原路径缺失 | U1 要求 |
| --- | ---: | ---: | --- |
| 中文实践译文 | 19 | 0 | 对照正文逐课复核，不能只刷新指纹 |
| 中文测验 | 385 | 0 | 复核选项、答案、解释及正式证据对应关系 |
| 理论关联的实践来源 | 12 | 0 | 复核实践锚点、卡片语义与来源摘要 |

19 份译文、385 份测验和 12 条实践关联来源的逐项路径与目标摘要，均可从附件的 `registered_sources` 按 `kind` 和 `target_state: changed` 筛选，不以本节摘要代替完整输入。

课程范围内 Python 变化共 5 个文件、涉及 4 课：

| 状态 | 来源路径 | 后续检查重点 |
| --- | --- | --- |
| M | `phases/14-agent-engineering/01-the-agent-loop/code/main.py` | Agent Loop 工作区、练习说明和执行行为 |
| A | `phases/14-agent-engineering/01-the-agent-loop/code/tests/test_main.py` | 新增嵌套测试是否随私人工作区复制及可运行 |
| M | `phases/15-autonomous-systems/22-cais-caisi-societal-risk/code/main.py` | 例子、工作区和练习指南对应关系 |
| M | `phases/18-ethics-safety-alignment/18-frontier-safety-frameworks-rsp-pf-fsf/code/main.py` | 安全框架语义和运行行为 |
| M | `phases/18-ethics-safety-alignment/28-alignment-research-ecosystem/code/main.py` | 对齐研究例子和运行行为 |

此处含嵌套测试，不限于现有工作区监控正则覆盖的顶层 `code/*.py`。课程之外的 Python、站点、手册和其他资源变化保留在全量 `changes`，不因文件数较多自动纳入中文课程发布范围；U1 仍需检查其是否影响课程引用、资源或运行依赖。

SGLang 的性能数字与限定条件已在预研中发现语义变化，是 U1 必查项；自动指纹盘点不证明这项语义审核已经完成。测验即使主要调整选项长度与措辞，也必须按正式审核门禁处理，不能批量重写 SHA-256 冒充同步。

## U2–U4 输入：理论目录与来源

理论目录按 `scripts/published_scope.py` 的 `is_theory_note` 与当前阅读器目录规则核对：base 为 **104 篇**，target 为 **139 篇**，净增 **35**。这只是条目数量差，不等于已经确认 35 篇全新、彼此独立的语义内容，更不表示批准新增 35 篇中文译文。

| 已登记来源类型 | 目标原路径内容变化 | 目标原路径缺失 | 后续处理 |
| --- | ---: | ---: | --- |
| 中文理论译文 | 40 | 64 | 40 篇原路径内容复核；另 64 篇先迁移映射，再检查目标内容 |
| 理论关联的理论来源 | 172 | 139 | 先核对新路径与目标小节，再复核卡片与来源指纹 |

这 415 条理论来源记录对应 104 个译文文件和 311 个关联文件。64 篇旧路径缺失的译文也可能发生正文重写，**40 不是全部需要语义复核的理论译文上限**。旧路径缺失的 139 条关联与同一路径变化的 172 条关联互斥，合计覆盖全部 311 条理论关联的理论来源。

### 路径候选不等于迁移批准

附件对全部 104 个旧条目保存旧 `theoryId` 和候选目标，优先顺序为：原路径仍存在 → Git 重命名 → 忽略笔记编号后的同名标题 → `unresolved`。同名只用于发现线索；没有用空文件的相同摘要来自动认定两个主题相同，也没有将找不到候选的条目武断标为永久删除。

每条候选都标记 `approved: false`。目标 `path_derived_theory_id` 仅复现当前 `server.ts` 的路径推导行为，**不是最终稳定 ID**。它用于暴露路径重组将改变哪些链接、译文目录和个人数据键；U2 才决定稳定 ID、别名、合并/拆分和来源迁移契约。

| 旧条目的候选依据 | 条目数 | U2 处理边界 |
| --- | ---: | --- |
| 原路径仍存在 | 40 | 原路径内容均已变化，交 U3 复核 |
| Git 检测到重命名 | 25 | 保留相似度证据，仍须确认主题与小节对应 |
| 笔记标题相同、路径已变 | 30 | 只作为候选，不能自动批准别名 |
| 未找到机械匹配候选 | 9 | 明确拆分、替代或归档策略，不静默丢弃旧条目 |

55 个移位候选中只有 1 个文件摘要与 base 相同，另外 54 个摘要均不同；这再次说明目录重排不等于正文原样搬迁。目标侧有 99 个纯新增路径、旧侧有 64 个消失路径；纳入上述候选后仍有 44 个目标路径未被覆盖，不能把 99 或 44 当作经语义去重后的新增篇数。

9 个没有候选的旧条目如下；它们目前均没有正式理论卡引用，但已有中文译文和旧阅读入口，不能因此省略兼容决策：

- `chapter 19 - applied AI/01. AI for finance.md`
- `chapter 19 - applied AI/02. protein design.md`
- `chapter 19 - applied AI/03. drug discovery.md`
- `chapter 19 - applied AI/04. agentic systems.md`
- `chapter 19 - applied AI/05. healthcare.md`
- `chapter 20 - bleeding edge AI/01. quantum machine learning.md`
- `chapter 20 - bleeding edge AI/02. neuromorphic computing.md`
- `chapter 20 - bleeding edge AI/03. datacentres in space.md`
- `chapter 20 - bleeding edge AI/04. decentralised AI.md`

旧章节 09–20 涉及整体移位、改名、拆分与扩展。尤其应逐项核查旧 SIMD/GPU、应用 AI 与前沿 AI 内容到新 CUDA、金融、分子设计、BioAI、量子机器学习及神经形态章节的关系。目标中没有候选覆盖的路径仅是 U4 评估队列，不能直接作为“新增独立理论笔记”计数。

当前 `theoryChapterTitles` 使用章节编号绑定旧标题，直接推进指针不仅令 21–26 章缺少显式中文标题，还会令 09–20 章套用旧主题标题。因此 U2 必须检查整个受影响编号区间，而非只增加六个标题。U0 不修改这个实现。

## 复核与重建方法

本轮盘点以 Git 对象读取 target，没有切换子模块工作区。SHA-256 对 `git show <revision>:<path>` 的原始字节计算，不按 Markdown 渲染或换行归一化；本地登记来源沿用 `scripts/report_upstream_changes.py` 的 `load_artifacts`，覆盖译文、测验及关联两端。

需要重新独立生成现有监控报告时，先确认本地引用仍等于本清单的 base / target，再运行：

```bash
git -C ai-engineering-from-scratch rev-parse HEAD origin/main
git -C maths-cs-ai-compendium rev-parse HEAD origin/main
python3 scripts/report_upstream_changes.py --output /tmp/issue-40-summary.md --full-output /tmp/issue-40-full.md
python3 scripts/check_source_fingerprints.py
git diff --check
```

现有完整报告提供全部文件变化、命中来源及 diff，但其“新增理论笔记”按新增路径统计，不做语义去重，必须结合本附件的旧目录和候选映射解读。若 `origin/main` 已前进，应直接用本清单冻结的完整 revision 执行 `git diff`、`git ls-tree -r --name-only` 和 `git show` 复核，不覆盖本清单或混入后续提交。

## 完成与后续门禁

- [x] 冻结两组 base / target、Git tree 与全部提交。
- [x] 保存完整变更、新增、删除、Git 重命名和来源指纹状态。
- [x] 核对课程数量、适配缺口、课程 Python 变化与理论目录数量。
- [x] 为全部旧理论条目保存候选映射或显式待决状态，不提前批准迁移。
- [x] 当前锁定快照通过 `1660` 条来源指纹检查；目标失配是待同步影响预测，不是当前发布已经失效。
- [x] 附件与 Git 对象、已登记来源逐项交叉校验，Markdown 本地链接及 `git diff --check` 通过。
- [x] 2026-12-08 维护者确认冻结范围并授权启动 U1；U2 的稳定 ID 及语义迁移方案另行确认。

U0 的清单生成和事实核对完成，不代表维护者已逐篇批准内容或迁移。维护者已确认冻结清单，U1 已启动，进展与未通过门禁见 [U1 复核记录](issue-40-u1-review.md)；U2–U5 尚未开始。两个子模块仍在 base，v0.34.0 的 542 课 / 104 篇中文理论发布范围保持不变。Issue #40 继续开放；R0–R4 阅读器功能路线不属于该 Issue 的关闭门禁。
