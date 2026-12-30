# LifeMuseum · Archive 01 典藏室

单页可运行的「典藏室」模块：一面可平移探索的巨型书架，档案册从格子抽出、展开成横向风琴本，
藏品卡用色块/极简几何图形占位，不依赖外部图片。

- 入口文件：[LifeMuseum-Archive.html](LifeMuseum-Archive.html)（双击即可在浏览器打开）
- 静态验收测试：[tests/test_archive.py](tests/test_archive.py)（仅依赖 Python 标准库）
- 无头浏览器冒烟测试：[tests/smoke_test.sh](tests/smoke_test.sh)（用 Edge/Chrome headless 跑页面自检）

## 运行测试

```bash
py tests/test_archive.py      # 11 项静态验收（示例数据、结构、交互约束、事件契约）
bash tests/smoke_test.sh      # 页面启动 + open/step/reorder/emit/create 自检
```

页面自带 `#selftest` 模式（`LifeMuseum-Archive.html#selftest`），会在 `<html data-selftest>` 上
输出 ok/fail，供无头环境或后续 CI 复用。

## 交互一览

| 手势 | 行为 |
| --- | --- |
| 拖拽 / 滑动背景 | 平移探索书架（CSS transform，带惯性，自动钳制边界） |
| 点击档案册 | 从格子抽出，展开为风琴本（一次只展开一本） |
| 风琴本左右滑 / 点击折页 / 方向键 | 逐折展开 |
| 长按折页拖动 | 藏品排序，自动对齐 |
| 长按档案册拖动（或开启整理模式后直接拖） | 换格归位 / 互换，自动吸附网格 |
| 点击空槽位 | 新建档案册并放入第一件藏品 |
| 整理模式开关 | 档案册显示拖拽手柄 + 轻微抖动，允许换格、跨分区归类 |

## 接入真实数据与【展览】模块

- **示例数据**：`<script type="application/json" id="seed-data">` 中的 JSON 数组即唯一数据源
  （`{id,title,subtitle,spine,slot,cards:[{t,y,m,c,k}]}`，c 为 hex 主色、k 为几何图形类型），
  替换该数组即可接入真实馆藏。
- **送往展览**：点击「送去展览」会同时
  1. 派发 `CustomEvent('life-museum:send-to-exhibition', { detail })`，detail 含
     `{bookId, title, count, cards:[{index,t,y,m,c,k}]}`；
  2. 若 `window.onSendToExhibition` 为函数则调用之（回调方式接入）。
  展览模块监听其一即可收到当前风琴本的藏品序列。
- **测试钩子**：`window.__LM` 暴露 `{ state, emitSend, GRID, artSVG, openBook, closeBook, stepFold, foldIndex }`。

## 结构

单文件内 CSS/JS 按职责分段（顶部栏 / 主视口平移 / 小地图 / 书架手势状态机 / 风琴本渲染与手势 /
送往展览事件），平移与风琴本均用 CSS transform 驱动，书架仅 80 个轻量槽位，无重排。
