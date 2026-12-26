# Learning Atlas 预览审阅包

这个目录是独立的设计系统审阅预览，不修改 `apps/local-learning/` 的页面、业务逻辑或学习数据。

## 打开方式

建议从仓库根目录启动静态服务器，避免直接用 `file://` 打开时浏览器阻止脚本、字体或对话框：

```bash
cd design-system/learning-atlas/preview
python3 -m http.server 4173
```

然后打开 `http://127.0.0.1:4173/`。

## 推荐审阅顺序

1. `index.html`：总目录与审阅清单
2. `foundations.html`：主题色、字体、间距、令牌层级
3. `components-actions.html`、`components-inputs.html`、`components-content.html`、`components-overlays.html`：基础组件及状态
4. `patterns/home.html`：学习首页
5. `patterns/course-reader.html`：实践课程阅读主路径
6. `patterns/theory-reader.html`：理论阅读次路径
7. `patterns/tutor.html`：学习助理、生成、停止、失败和模型配置
8. `patterns/learner-data.html`：笔记、复习、自动保存、删除撤销、导入导出
9. `patterns/assessment.html`：读前预测、自测、评分、证据和历史
10. `patterns/system-states.html`：系统状态和后续扩展规则

## 预览边界

- 页面使用演示数据，不连接后端、模型、数据库或真实课程服务。
- 按钮、表单、抽屉、对话框、目录筛选、自测评分、代码复制、生成停止和删除撤销只在当前页面模拟。
- 主题选择保存在浏览器的 `localStorage`，不会写入仓库或学习数据。
- 日期与时间使用与主题一致的自定义弹层，并支持键盘选择和手动输入校验；数值、文件、模型配置等控件仍是可扩展的基础样式示例，页面不会暗示这些能力已经接入现有产品。
