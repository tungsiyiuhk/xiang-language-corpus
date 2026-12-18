# 湘語語料庫 · 維基孵化場體檢報告與入門指南
**Xiang Language Corpus — Incubator Wp/hsn dataset, analysis report & beginner's guide**

[![Xiang](https://img.shields.io/badge/language-湘語-0f6b63)](#)
[![License: CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey)](https://creativecommons.org/licenses/by-nc-sa/4.0/)
[![Original work: DeepSeek](https://img.shields.io/badge/original%20work-DeepSeek-4d6bfe)](#授權與資料來源)

由 **Wikimedia Incubator 湘語測試版（`Wp/hsn`）** 採集湘語維基風格文本、完整修訂史同語料，並產出兩份原創文件：

1. **《湘語維基孵化場體檢報告》** — 維基百科紙本風格嘅語料分析（頁面結構、語言面貌、正字法、維基品質、修訂史、主題版圖、語料選讀、診斷建議、可搜尋附錄）。
2. **《湘語入門指南》** — 寫畀講粵語、未學過湘語嘅讀者：六個聲調（可撳嘅合成音高示意）、22 張互動詞卡、六個句型拆解、八張語料會話卡、30 日自學路線同九題小測驗。

> An open corpus snapshot of the Xiang Chinese test wiki on Wikimedia Incubator (158 pages, full revision history), packaged with an encyclopedic corpus report and an interactive beginner's guide written for Cantonese speakers.

## 文件
- **[閱讀體檢報告（docs/report.html）](docs/report.html)**
- **[閱讀湘語入門指南（docs/guide.html）](docs/guide.html)**
- GitHub Pages：Settings → Pages → Branch `main` / `/docs`，入口係 `docs/index.html`。

### 語料快照數字（2026-12-19）
| 項目 | 數量 |
|---|---:|
| 頁面總數（`Wp/hsn/` 主命名空間） | 158 |
| 正文／計劃頁 vs 重定向 | 129 / 29 |
| Wikitext 總字元 | 304,291（API 量度 396,015 位元組） |
| 漢字／拉丁字母 | 38,697 / 152,727 |
| 最長頁面 | `湘語羅馬字`（179,209 字元，佔全部 58.9%） |
| 修訂總數 | 1,057 次（2008-06-04 至 2026-10-29） |
| 編輯者 | 103 位（含 33 個 IP） |
| 指南例句／隨機抽句 | 72 句 |
| 主題分佈（粗略） | 日本皇室 48、國家與政治 18、語言與維基 16、湖南地理與人文 13、人物 13、其他 12、科學與社會 6、宗教 3 |

### 入門指南亮點
- **聲調**：長沙話六調（陰平 33、陽平 13、上聲 42、陰去 45、陽去 21、入聲 24）＋湘語羅馬字（LMD）符號，六張聲調卡可播放合成音高示意（Web Audio）。
- **詞彙**：22 張可撳開嘅詞卡，分功能詞／代詞／疑問詞／時間方位／動詞會話，附 Wp/hsn 原文例句。
- **句型**：六個語料句型逐詞拆解、人稱代詞城區 vs 語料對照、長沙話「子尾」。
- **練習**：九題即時回饋小測驗。

## 目錄結構
```
xiang-language-corpus/
├── README.md · LICENSE · NOTICE.md · .gitignore
├── docs/
│   ├── index.html     # GitHub Pages 入口
│   ├── report.html    # 體檢報告
│   └── guide.html     # 入門指南（互動）
├── scripts/
│   ├── collect.js     # 採集最新頁面 wikitext + 基本資料 + titles.json
│   ├── history.js     # 採集每頁完整修訂史（含 429 退避、增量儲存）
│   ├── report.js      # 由 pages/histories 產生 report.html 同 corpus.jsonl
│   └── build_guide.js # 由 pages.json 產生 docs/guide.html
└── data/
    ├── pages.json       # 158 頁最新 wikitext、URL、最後修訂
    ├── histories.json   # 每頁修訂史（id/時間/用戶/摘要/size）
    ├── corpus.jsonl     # 每行一頁：wikitext + 去標記純文字 + metadata
    └── titles.json      # 頁面標題清單
```

## 重新執行
要求：**Node.js 24+**（使用內建 `fetch`），可連線到 `incubator.wikimedia.org`；無 npm 依賴。Wikimedia API 有速率限制，腳本已加延遲同退避，請保持合理請求頻率。

```bash
# 由 repo 根目錄執行
node scripts/collect.js       # 寫入 data/pages.json、data/titles.json
node scripts/history.js       # 寫入 data/histories.json（遇 429 會等 Retry-After／退避，可斷點續跑）
node scripts/report.js        # 寫入 data/report.html、data/corpus.jsonl
cp data/report.html docs/report.html
node scripts/build_guide.js   # 寫入 docs/guide.html

# 環境變數（可選）：OUT_DIR、GUIDE_OUT、WIKI_DATA
```

> `history.js` 每次只會補抓未出現在 `data/histories.json` 嘅頁面；要全部重抓就先刪除 `data/histories.json`。

## 資料與方法
- `pages.json`：經 `action=query&prop=info|revisions&rvslots=main` 取得最新版 wikitext；`corpus.jsonl` 由 `report.js` 去除 wikitext 標記後輸出 `wikitext` 同 `plain` 兩欄，方便做語料分析。
- 語言統計以粵語特徵字啟發式分類並非本 repo 重點；湘語語料以「湘語特徵字＋上下文」作簡單篩選（詳見報告）。
- **報告重點發現**：語料高度偏重日本天皇小作品（48 頁）、大量重定向與重複頁、「湘語羅馬字」巨型表格頁佔 58.9% 字元、全站只有 2 個 `<ref>` 標籤、2012 與 2021 為修訂高峰、2025 年僅 5 次修訂。
- **限制**：Incubator 只係一個小型測試計劃（158 頁），語料質素不一、混雜書面中文同其他漢語變體；所有分析只代表呢個快照，唔代表整個湘語。入門指南以新湘語長沙話為基礎；LMD 係維基社群方案而非官方標準；合成音高只示意調形。

## 原始語料保留情況
- **全部最新版原始語料已入 repo**：`data/pages.json`（158 頁完整 wikitext，304,291 字元）、`data/corpus.jsonl`（每頁 wikitext＋去標記純文字）、`data/histories.json`（1,057 條修訂 metadata：時間、用戶、摘要、byte size）、`data/titles.json`。
- **冇保留**：1,057 個舊版本嘅逐版全文內容（只保留 metadata）；如需全文修訂史，可用 MediaWiki API 再抓（未包含喺 repo）。
- 資料總量細（約 1.2 MB 原始語料），所以全數保留。

## 授權與資料來源
- **原創工作（代碼、分析報告、入門指南）**：均由 **DeepSeek** 生成，依 **CC BY-NC-SA 4.0**（https://creativecommons.org/licenses/by-nc-sa/4.0/）授權；詳見 `LICENSE`。
- **授權範圍聲明**：本協議**僅適用於原創工作**；援引、引用或轉載之第三方資料僅供學術／語言學分析用途，其著作權仍屬原權利人，本倉庫不對其作出任何授權或再授權（版權法律避險）。詳見 `LICENSE` 末段及 `NOTICE.md`。
- **語料文本**：来自 Wikimedia Incubator `Wp/hsn`（https://incubator.wikimedia.org/wiki/Wp/hsn），由 Wikimedia 編輯者貢獻，依 **CC BY-SA 4.0** 授權；轉載或再利用 `pages.json`／`corpus.jsonl` 時必須保留署名同相同方式共享。詳見 `NOTICE.md`。
- **參考資料**：中文維基百科〈湘语〉〈长沙话〉（CC BY-SA 4.0）。
- 詳細名單見 `NOTICE.md`。

## 已知注意事項
- `docs/guide.html` 內「聲調卡」合成音高使用 Web Audio API，需要瀏覽器允許播放音效（手機請先解鎖／允許音訊）。
- 指南內「本地語料體檢報告」連結已改為相對路徑 `./report.html`，喺 `docs/` 一齊部署即可用。
