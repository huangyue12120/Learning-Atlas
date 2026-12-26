# Learning Atlas

> 将可追溯的 AI 工程实践主线与完整理论课程组织为一张中文、本地优先的学习地图：阅读、实践、测验、复习和学习助理都在自己的电脑上完成。

适合希望系统学习 AI 工程、需要保留原文来源并愿意在本地运行 Python 实作的中文学习者。需要 Node.js 22.18+；最快可在初始化子模块后启动本地阅读器：

```bash
git submodule update --init --recursive
cd apps/local-learning
npm ci
npm run dev
```

然后打开 <http://127.0.0.1:4173>。

当前版本为 **v0.38.0**（2026-12-26）。本版在 v0.37.0 的理论学习能力之上完成 Learning Atlas 前端视觉与交互重设计：实践与理论阅读器统一为目录、正文和学习工具三段式布局，桌面端保留可调宽面板，窄屏改用带焦点约束的抽屉。实践主线与理论数据仍相互隔离；本版不新增课程或理论内容、不改变学习数据 schema，也不改变 API 契约。译文与上游快照沿用 v0.35.0：实践主线开放 Phase 0–19 的全部 542 节课程，实践正式回看证据为 707/2362；理论目录包含 26 章、139 篇 target 笔记，其中 95 篇提供版本化中文译文、9 篇保留历史归档、44 篇暂以英文原文呈现。

实践阅读器支持按课恢复草稿、测验选项与阅读位置，提供读前预测、课末自测、待复习和支持流式输出的本地学习助理。理论阅读器保留目录筛选、连续阅读、阅读恢复、显式学习标记与 Mermaid，并在“学习工具”中独立保存笔记、复习项和对话；试点篇目还提供预测、自测与正文证据回看。新版页面统一使用 Learning Atlas 设计令牌、响应式导航、互斥辅助面板、Escape 关闭、背景 `inert` 和焦点返回。浏览百分比和测验分数都不代表掌握。个人数据保存在本机 SQLite，可导出 schema 6 JSON 备份并兼容 schema 3/4/5 导入；删除和导入提供限时撤销。内容范围与来源见[内容清单](docs/content-manifest.md)，本次发布与历史变更见[发布说明](docs/release-notes.md)。

## 为什么使用它

- **按课加载，而非固定演示**：每节课由 `lessonId` 动态加载各自的中文内容、测验、理论卡、Python 工作区与可用的 marimo 探索。
- **保留来源，也保留中文学习体验**：两个上游子模块跟踪 `main`，而每次发布仍记录可复现的源码快照；每份译文、测验和理论关联均记录文件路径和 SHA-256 指纹。理论原文链接跟随官方 `main`，本地中文译文在同步后通过指纹重新审核；来源发生变化时，旧内容会降级为“待同步”，不会被自动覆盖。
- **让学习状态真正留在学习者手中**：进度、阅读位置、笔记、待复习项、自测和助理对话保存在本机 SQLite；可导出 Markdown 或 JSON，并可从经过校验的 JSON 恢复。
- **实践优先，理论也可独立学习**：首页提供可筛选的 26 章理论目录和独立继续入口；理论卡仍只在人工审核后显示，并从当前实践位置连接到对应理论。理论阅读位置、笔记、复习与助理对话按稳定 ID 独立保存，切篇保留来源实践课；3 篇自测试点附带逐题正文证据。当前 95 篇 target 笔记提供中文，9 篇历史条目保留归档身份，44 篇新增 target 以英文原文回退。
- **学习助理由你选择模型**：支持 OpenAI 兼容的本地或自选模型服务，优先基于当前课程、关联理论和本地学习状态提问或解释；模型 key 不会导出或上传到课程仓库。

## 快速开始

### 1. 获取完整仓库

首次克隆时请携带上游子模块：

```bash
git clone --recurse-submodules https://github.com/huangyue12120/Learning-Atlas.git
cd Learning-Atlas
```

如果已经克隆但尚未获得课程内容，执行：

```bash
git submodule update --init --recursive
```

### 2. 启动本地学习应用

```bash
cd apps/local-learning
npm ci
npm run dev
```

应用只监听 `127.0.0.1:4173`。它会在 `apps/local-learning/data/` 创建个人 SQLite 数据库；该目录已被 Git 忽略。

如需把个人数据存到其他位置，启动前设置 `LEARNING_ATLAS_DATA_DIR`。完整迁移方式、备份恢复、VS Code、marimo 和模型配置请参阅[首次使用与恢复](docs/first-use.md)。

### 3. 可选：准备 Python 实作环境

建议在仓库根目录使用一个共享基础环境：

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install marimo numpy matplotlib
# 数学课程需要 JAX 时另行安装：python -m pip install jax
```

`.venv/` 不会进入版本控制。遇到特定 CUDA、PyTorch 或系统级依赖时，请为该课程创建专用环境，不要破坏共享基础环境。

## 学习流程

1. 从首页开始或继续实践主线，也可展开 26 章理论目录独立阅读。新学习者从 Phase 0 第一课开始；阅读器当前开放 Phase 0–19，共 542 节课。
2. 阅读中文课程内容，需要时展开已批准的理论卡，或查看上游 `main` 的原文。
3. 提交本课测验；在笔记面板记录自己的表述或添加待复习项。
4. 对提供实践资源的课程，点击“在 VS Code 中继续”创建学习者私有的 Python 工作区；可选地用 marimo 改参数做探索。
5. 阅读理论时打开“学习工具”，记录小节笔记、确认卡点或向理论助理提问；试点篇目可先预测、再自测、回看证据并将错题加入理论待复习。
6. 在实践笔记面板或理论学习工具中导出 JSON 备份。schema 6 导入以事务替换全部实践与理论学习数据；schema 3/4 保留全部理论记录，schema 5 仅替换理论阅读状态、保留 R2–R4 数据。所有版本均不改动模型连接和私人工作区。

## 仓库结构

```text
apps/local-learning/       本地 Node.js 阅读器、浏览器界面与 API 测试
content/
  translations/            版本化中文实践译文与专题理论译文
  assessments/             中文测验改编
  theory-links/            人工批准的实践—理论关联
  workspace-templates/     供学习者复制的 Python 工作区模板
  explorations/            可选 marimo 探索模板
docs/                      内容清单、首次使用说明、发布说明与 ADR
design-system/learning-atlas/  Learning Atlas 令牌、组件与页面审阅预览源
scripts/                   内容结构、来源指纹、覆盖率和仓库卫生校验器
ai-engineering-from-scratch/  上游实践课程库（Git submodule）
maths-cs-ai-compendium/      上游理论知识库（Git submodule）
```

课程内容契约与审核规则见[内容模式说明](docs/content-schema.md)，本次发布范围与上游版本见[内容清单](docs/content-manifest.md)。

## 开发与验证

内容或应用发生改动后，在仓库根目录执行：

```bash
python3 scripts/check_translation_correspondence.py
python3 scripts/check_source_fingerprints.py
python3 scripts/check_assessment_correspondence.py
python3 scripts/check_theory_cards.py
python3 scripts/check_repository_hygiene.py

cd apps/local-learning
npm run check
npm test
```

前五项分别核对译文与原文的结构对应关系（含列表项数量）、全部版本化内容的来源 SHA-256、中文测验与上游逐题对应（题数、阶段、正确答案、未译英文和重复套话解析）、已发布理论卡的内容契约，以及是否误提交学习数据、私钥、凭据、令牌和本地状态文件；后两项检查浏览器模块与服务端语法，并运行应用 API 测试。翻译覆盖率可用 `python3 scripts/check_translation_coverage.py` 查看（报告默认输出到终端），CI 也会在缺口出现时给出警告。

## 跟踪上游更新

两个 Git submodule 均跟踪各自的 `main`。这不会在 clone 或每日检查时自动发布新内容：父仓库的每个提交仍记录确定的子模块 commit，以便复现已审核版本。

理论上游已迁移至 `HenryNdubuaku/intelligent-systems-compendium`；本地目录名及内容元数据中的 `maths-cs-ai-compendium` 标识保持不变。已有 checkout 更新后，先运行 `git submodule sync --recursive`，再运行 `git submodule update --init --recursive`，将拉取地址切换至新仓库。

```bash
# 只检查上游 main 是否有待审核的新提交
python3 scripts/manage_upstreams.py --check

# 拉取新提交到工作区，并运行译文结构与来源指纹校验
python3 scripts/manage_upstreams.py --sync
```

同步后，先更新并人工审核受影响内容；待全部校验通过后，再提交新的 submodule 指针。GitHub Actions 也会每天检查一次；当上游改动命中已登记的中文译文、测验或理论关联来源，或者给已开放 Phase 带来尚无中文改编的新课程时，才会提示维护者。对需要在 GitHub 中处理的更新，可手动运行 **Automation / Open upstream synchronization PR**：它仅创建更新 submodule 指针的 PR；合并前必须让验证工作流恢复为绿色。

每次推送和面向 `main` 的 PR 都会运行 **CI / Validate content and application**，覆盖译文结构、来源指纹、仓库卫生、浏览器脚本语法、服务端语法和 API 测试；若已开放 Phase 存在缺少中文改编的课程，它会在提交或 PR 上给出警告，并把覆盖报告写入 job summary。

GitHub Actions 的命名采用统一的 `<类别> / <动作与对象>` 形式：workflow 的显示名面向维护者，job ID 使用稳定的 kebab-case，job 的显示名使用自然语言。当前四条仓库自定义 workflow 为：

- **CI / Validate content and application**：在 push、面向 `main` 的 PR 和手动触发时运行内容及应用校验，并对翻译覆盖缺口给出警告。
- **Automation / Open upstream synchronization PR**：手动更新 submodule 指针并创建待审核 PR，不自动合并。PR 正文为中文，附带 submodule 变化和同步后的翻译覆盖率报告；推送时才临时使用令牌，checkout 不保留凭据。
- **Monitoring / Report upstream source changes**：每天检查上游分支；确认存在新提交（退出码 2）后，先按来源路径匹配已登记的中文译文、测验或理论关联，并列出已开放 Phase 中新增但尚无中文改编的课程原文、测验和 Python 实作。命中其中任一项时，才将报告用于创建或更新去重 Issue `[Upstream] Source updates require review`；仅涉及上游站点、构建工具或未开放 Phase 的更新不会创建 Issue。上游新增的理论笔记只在报告中列出供参考，因为阅读器会先以英文 `main` 显示它们。之后某次检查不再需要审核时，会自动关闭该 Issue。
- **Monitoring / Check translation coverage**：每周一次，并在 `main` 更新实践 submodule 指针、中文实践内容或发布范围时立即检查已经进入中文学习范围的 Phase 是否有上游课程缺少中文实践译文、中文测验或练习指南（`code/` 中有 Python 文件的课程需要练习指南）；发现缺口时创建或更新 `[Coverage] Chinese practice translations missing` Issue，缺口补齐后自动关闭。尚未接入中文学习范围的 Phase 不纳入检查。监控范围与阅读器的发布 Phase 由 `scripts/published_scope.py` 统一维护，并有测试保证两者一致。

`manage_upstreams.py --check` 只回答“上游跟踪分支是否有新 commit”；**Monitoring / Report upstream source changes** 是它之后的影响分析层，负责按已登记来源路径筛选内容影响，并在需要时列出具体改动文件、关联本地内容、SHA-256 影响和 diff。因此两者是底层 freshness 信号与上层 review 报告的关系，不是两个重复的检查。

由于当前仓库未启用 GitHub Advanced Security，官方 dependency-review action 不支持本仓库并会把 Pull Request 标为失败；对应 workflow 暂停，依赖图和 Dependabot 告警仍由 GitHub 的 Security 页面提供。

两条监控 workflow 只在脚本执行、网络、权限或 fetch 出错时以失败结束；需要审核或存在覆盖缺口属于正常结果，通过 Issue、job summary 和 notice 注释提醒，运行本身保持成功。因此红色运行总是表示监控本身出了故障。这类故障不会被误判为英文原文变更，也不会自动创建内容 Issue。所有 action 都按 commit SHA 固定，并由 `.github/dependabot.yml` 每周提交更新 PR；CI 的 Python 版本读取仓库根目录的 `.python-version`。Issue 遵循 GitHub 的关注/订阅通知；SMTP 或第三方邮件通知需要额外的收件地址和仓库 secret，当前不在仓库中配置。

## 数据与边界

- 本项目不提供账户、多设备同步、托管模型服务或联网搜索。
- 个人学习数据、模型 key 和学习者工作区不属于版本化课程内容，默认只保存在本机。
- 目前实践阅读器发布 Phase 0–19 的 542 节经审核实践主线和 308 张已批准扩展理论卡；其中 534 节提供 VS Code/Python 工作区模板与练习指南，P16 的 01、03 课保留 TypeScript 上游实现链接。P19 工作区保留 `code/`、根目录测试与固定先修依赖，重新准备不会覆盖学习者文件。完整理论目录共 26 章、139 篇 target 笔记；95 篇有审核中文译文，9 篇为历史归档，44 篇新增 target 以英文原文回退。理论原文链接始终指向可能变化的官方 `main`。
- JSON 恢复不可撤销；导入前请先导出当前备份。

## 贡献

欢迎通过 Issue 或 Pull Request 改进课程体验、译文、测验和文档。提交内容改编时，请保留上游来源、revision 与 SHA-256，并遵守[内容模式说明](docs/content-schema.md)中的结构对应与人工审核要求。

## 来源与许可证

本项目通过 Git submodule 引入两个只读、可追溯的上游来源：

- [`ai-engineering-from-scratch`](https://github.com/rohitg00/ai-engineering-from-scratch)（MIT）
- [`intelligent-systems-compendium`](https://github.com/HenryNdubuaku/intelligent-systems-compendium)（Apache-2.0；本地目录为 `maths-cs-ai-compendium`）

根项目原创软件代码（包括本地应用、脚本、测试和配置）采用 [Apache-2.0](LICENSE)。原创文档、设计材料和独立中文学习内容采用 [CC BY 4.0](LICENSE-CONTENT.md)。上游衍生译文和代码片段仍分别受上游 MIT 或 Apache-2.0 约束，并保留归属、来源指纹与变更说明；字体、npm 依赖和其他第三方资产继续使用各自许可证。已知边界和再分发提示见 [第三方归属清单](THIRD_PARTY_NOTICES.md)；这些文件不替代各上游或第三方的完整法律文本。

---

发布信息、已知限制和备份建议请参阅 [v0.38.0 发布说明](docs/release-notes.md)。


Python 依赖也可用 uv 按需安装：根目录 `uv sync --locked` 只安装 marimo、NumPy、Matplotlib 及其依赖；需要时使用 `uv sync --locked --extra math`、`--extra deep-learning`、`--extra audio` 等。根环境使用 `.python-version` 指定的 Python 3.14，不需要为了阅读课程安装训练框架。P19 的训练课使用 `--extra deep-learning`（含 safetensors），压缩/HDF5 语料课使用 `--extra data`（含 zstandard、h5py）；分布式示例需要本机通信，涉及 fork 的入口在 Linux / WSL 运行。完整依赖组与性能说明见[本轮建议项记录](docs/review-followups.md)。
