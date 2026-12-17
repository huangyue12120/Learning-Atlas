# U3 隔离同步材料

这不是中文发布目录，也不是维护者审核签核。正式版本、两个 submodule 指针及 `content/` 不由这些脚本修改。依赖 U2 的稳定身份账本和 U1 的隔离候选；不从网络读取最新 `main`。

## 重建与校验

从仓库根运行，输出目录必须尚不存在且在仓库外：

```bash
python3 review/issue-40-u3/prepare.py \
  --output /tmp/atlas-u3-review-new \
  --u1-packet /tmp/atlas-u1-acceptance-20261213-r43
python3 review/issue-40-u3/check_packet.py /tmp/atlas-u3-review-new \
  --u1-packet /tmp/atlas-u1-acceptance-20261213-r43
python3 -m unittest discover -s review/issue-40-u3 -v
```

若 U1 的临时目录已不存在，先用 `review/issue-40-u1/prepare.py --output <新隔离目录>` 重建，并完成 U1 的输入核验。不要用当前发布树代替 U1 候选。省略 `--u1-packet` 只制作理论正文材料，不表示关联已检查。

- `inventory.json`：104 个稳定身份、base/target 摘要、正文差异、候选摘要。95 篇目标候选为 `draft`，9 篇归档逐字节保留历史文件，不继承任何 target 来源或审核状态。
- `<theoryId>/`：`base.md`、`target.md`（归档除外）、`published-zh.md`、`prose.diff`、`candidate-zh.md`。旧译文目录和旧 ID 不随章节编号改变。
- `associations.json`：311 条关联的来源迁移、双端指纹、锚点诊断、U1 输入与中文实践候选摘要、阻断原因。所有候选保持 `draft` 和 `associationApproved: false`。
- `associations/<原相对 YAML 路径>/`：正式原卡、候选卡、目标双源及对应实践中文全文。采用 U1 已修改卡片，不用旧卡覆盖 U1 改动；未变的实践来源也更新到冻结 target revision。
- `production.json`：制作脚本、所有翻译编辑批次、U2 身份表、U0 冻结清单和结果清单指纹。校验器同时重做候选，防止只改摘要掩盖候选变化。
- `acceptance.json`：指定 U1 输入时生成的 104 条正文/归档和 311 条关联签核模板；每条均为 `pending`，审核者和日期留空，不把 Codex 预审当作维护者签核。独立绑定三份材料清单摘要和各候选/双来源摘要。

## 审核边界

`translation-edits.json` 和 `translation-batches/*.json` 是显式编辑方案，不是逐篇语义签核。整节替换、整篇替换及新增代码插入都必须显式声明；找不到或重复匹配时制作失败。Python 保留目标源的 PyTorch/JAX 顺序和内容；非 Python 示例按既有 Python-first 规则链接上游。唯一不能语法解析的上游自动调优伪代码例外绑定路径、索引及代码 SHA，并要求明确编者注。

结构门禁覆盖标题层级、代码角色、公式块、图片/链接和 Mermaid 结构，不证明翻译准确、公式推导正确或代码可运行。Python 仅做 AST 语法校验，不声称已安装全部科学计算/GPU 依赖并运行所有示例。

实践 `anchor.slug` 是本地中文注入的稳定标识，不要求与英文标题自动 slug 相等；但必须在中文候选的标题标记中恰好存在一次。英文标题缺失或重名默认输出阻断，不能自动选择同词章节。时序卡已对照概念与实现部分，将落点明确选为 `The Concept → Autocorrelation`，选择记录绑定英文和中文文件摘要、完整标题路径与稳定标记；输入变化即失败，不继承整卡语义批准。理论锚点则核对目标标题及其对应 slug。

`associations.py` 明确修正两处理论标题变更：MLA 的 `Multi-head` 改为 `Multi-Head`；`Disaggregated Serving` 改为 `Disaggregated Prefill and Decode Serving`。这只是落点修复，不批准整卡语义。两条 LangGraph 卡固定为 `exclude-from-u5`；独立审核另确认 `11-llm-engineering/17-agent-framework-tradeoffs/orchestration-abstraction.yaml` 的理论来源不匹配，也固定排除。三条均不得因锚点存在而覆盖既有去留决定。

## 逐项签核与完成校验

维护者实际完成审核后，在 `acceptance.json` 中逐条填写 `reviewer`、`reviewedOn`（实际审核日期，`YYYY-MM-DD`）和各项 `checks` 的证据；将已核验项设为 `verified`。证据应可定位到段落、公式手核过程、实际运行命令与结果，或截图/渲染记录。这里只校验签核材料完整性和绑定关系，不认证填写者身份，也不能从非空文本判断证据是否真实；模板生成与测试里的虚构样例不构成维护者审核。

- 95 篇目标正文使用 `accept-target`，须核对语义、结构、公式、Python、图示与链接；有 Python 必须留下实际运行或明确处理上游不可执行例子的证据，有图示须实际视觉核对。仅当目标及候选均无对应内容时，公式/Python/图示/链接可以填 `not-applicable` 并解释原因。语义与结构不可豁免。
- 9 篇归档使用 `preserve-archive`，须确认历史字节、兼容性与来源不可用状态，不继承目标正文审核。
- 311 条关联逐条核对实践、理论、锚点和整卡语义，填写 `accept-for-u5` 或 `exclude-from-u5`；有阻断的卡只能排除。两条 LangGraph 的固定排除决定不能覆盖，排除也要留下双来源与去留依据。任何关联检查都不能以 `not-applicable` 跳过。
- 修改候选后须重建包并重新核对签核；旧候选、清单、制作输入或 U1 摘要不一致即失败。不将签核文件列入制作指纹，以便填写审核结果；它绑定 `production.json`，不能循环绑定自身。

```bash
python3 review/issue-40-u3/check_packet.py /tmp/atlas-u3-review-new \
  --u1-packet /tmp/atlas-u1-acceptance-20261213-r43 \
  --require-complete \
  --acceptance /tmp/atlas-u3-review-new/acceptance.json
```

省略 `--acceptance` 时使用包内同名文件；完成校验必须提供 `--u1-packet`，并同时通过普通来源/结构、双端材料重建和签核校验。完成检查现在有实际验证路径，但本轮所有签核仍为 `pending`，因此仍失败，不能勾选 U3。对旧包可用 `python3 review/issue-40-u3/acceptance.py <包路径> --output <新文件>` 生成待填模板，命令拒绝覆盖已有文件；这不替代按当前制作脚本重建旧包。

签核结论存放在独立文件中，候选继续保持 `draft` / `semanticReview: pending` / `associationApproved: false`。完成校验不修改正式内容，不自动批准关联。正式回写、指针推进及新版本发布仍属于 U5。
