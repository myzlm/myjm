# 藏卷

一份列表。四卷，各自住在自己的仓库里，这儿只是门牌。

| 号 | 名 | 在哪 |
|---|---|---|
| 壹 | 代码之下 | [BeneathTheCode](https://myzlm.github.io/BeneathTheCode/) |
| 貳 | OJ 运营模拟器 · 墨韵 | [game](https://myzlm.github.io/game/) |
| 叁 | 活着 | [BeingAlive](https://myzlm.github.io/BeingAlive/) |
| 肆 | 代码之下 · AI 觉醒 | [BeneathTheCode_Awake](https://myzlm.github.io/BeneathTheCode_Awake/) |

线上：<https://myzlm.github.io/myjm/>

---

## 地址栏

`?f=` 只留一卷，不带就是全部。

```
/?f=beneath      代码之下
/?f=oj           OJ 运营模拟器
/?f=alive        活着
/?f=awake        代码之下 · AI 觉醒
/?f=叙事         代码之下 + 活着 + AI 觉醒
/?f=惊悚         代码之下 + OJ + AI 觉醒
/?f=经营         OJ 运营模拟器
```

别名：`beneath` / `code` / `代码之下` / `记忆殿`、`oj` / `judge` / `模拟器`、`awake` / `觉醒` / `AI 觉醒` / `代码之下觉醒` / `下一间店` / `六面匣` / `第四面` / `应声` / `光荣进化` / `注释` / `收匣` / `落价` / `自训守则`、`alive` / `活着` / `鞋盒` / `你的电脑` / `还在` / `03:47` / `药盒` / `存折` / `老人机` / `吃了没有` / `电池涨价了` / `照片上不是他` / `今天天气不错` / `出院登记` / `那封信` / `门外` / `小票` / `冰箱` / `纸箱` / `取件` / `归档` / `复诊` / `索引` / `念白` / `鞋柜`。

筛到只剩一卷，卡片会自己展开（其境 / 其法 / 其忌 / 不宜 / 四格数据）；筛不到，就是「卷不在此」。

- 「展 卷」= 筛到这一卷，不跳转，地址栏跟着变（可后退）
- 展卷之后，屏幕底下常留一条「门」：写着这一卷的真实地址，点得到「入 卷」
- `Esc` 或「收 卷」回到全部（不占历史）
- `1` `2` `3` `4` 直接入卷（按门牌顺序，加卷不用改代码）

## 加一卷

在 `index.html` 里照着现有的 `<article class="roll">` 抄一份，改：

```html
<article class="roll" data-id="<id>" data-tags="叙事 惊悚" data-alias="别名 别称">
```

`data-tags` 空格分词，喂给筛选项；`data-id` / `data-alias` 喂给 `?f=`。
`.enter` 的 `href` 填那一卷的完整地址 —— 它不在这个仓库里。

计数、面包屑、空状态都由 `portal.js` 现算，不用手填。

## 跑

纯静态，没有构建。

```bash
python -m http.server 8000
# http://localhost:8000/
```

双击 `index.html` 也能看，只是 `file://` 下跳转的那几卷要去线上。

## 部署

GitHub Pages：`Settings → Pages → main / (root)`。
