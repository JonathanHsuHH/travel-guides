# AGENTS.md

Guidelines for agents maintaining this private travel map booklet repository.

## 1. Product Copy Principles (Strict)
- **Final product copy only**: Write all UI copy, trip summaries, tags, stop descriptions, and transit notes strictly as finished travel guide content for travelers.
- **No planning-process commentary**: Never include discussion history, planning rationale, trade-off explanations, or optimization jargon in user-facing text.
  - Forbidden examples: “单向环线”, “不走回头路”, “零折返”, “替代原本的…”, “跳过…”, “完胜打车”, “因为地铁不直达/换乘麻烦所以打车”, “综合搭配”, “按路段灵活组合”, “开启返程顺路收尾”, “原本计划…”.
- **Concise & direct descriptions**:
  - **Index summary**: Briefly describe the destination, key areas, sights, and signature food in 1–2 natural sentences.
  - **Index tags (`highlights`)**: List only a few key places/landmarks (e.g. `["大佛古寺", "陈家祠", "荔湾湖公园", "永庆坊", "石室圣心大教堂", "沙面岛"]`). Do not put transport methods, pacing slogans, or workflow notes in tags.
  - **Day `shortLabel`**: Use the district or area name only (e.g. `越秀北京路`, `荔湾西关`, `越秀与沙面`, `返程`).
  - **Stop `desc`**: Describe only what to see, do, eat, opening/booking notes, or kid-friendly highlights.
  - **Transit `summary` / `detail`**: State only the concrete action (mode, line/exit, duration/distance, optional alternative). Do not argue why this mode beat another mode.
- **No technical jargon in UI**: Never expose implementation terms (CDN, offline map library, encryption, Git, template filenames, English words like `Backup`) in visible web UI copy. Use natural Chinese labels such as `备选餐厅` / `人多备选`.

## 2. Visual & Mobile UX Standards
- Keep the interface aligned with real-world map travel apps (clean daylight white surfaces, crisp typography, full-bleed map, flat timeline list, draggable mobile bottom sheet, custom SVG icons—no default emojis or AI-template gradients).
- Map routes distinguish transit modes by color & line style:
  - `metro`: solid blue (`#0066ff`)
  - `walk`: dotted green (`#0a7b50`)
  - `taxi` / `bus`: dashed amber (`#d97706`)
- Do not add external navigation jump buttons (e.g., “高德导航”, “去这里”) unless explicitly requested.
- Use domestic Amap tiles (`standard` and `satellite + road labels`) with GCJ-02 coordinates so China/WeChat access loads reliably without coordinate offset.

## 3. Privacy, Encryption & Git Workflow
- **Plaintext stays local**: All plaintext trip files live exclusively under `private-data/` (gitignored). Never commit plaintext itineraries, hotel names, dates, or credentials to the public repository or to `AGENTS.md` / `README.md`.
- **Adding or editing a trip**:
  1. Edit or add files under `private-data/` (register new trips in `private-data/trips.js`).
  2. Ask the user for credentials (or use the credentials provided in the current session) and run:
     ```bash
     node tools/encrypt-vault.js <username> <password>
     ```
  3. Verify zero plaintext or credential leaks across all tracked files before committing.
  4. Commit only public assets / `data/vault.enc.js` and `git push` to `origin main`.
