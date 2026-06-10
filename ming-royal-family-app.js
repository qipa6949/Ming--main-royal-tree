(() => {
  const source = window.MING_ROYAL_DATA;
  if (!source?.people?.length) {
    console.error("MING_ROYAL_DATA is missing.");
    return;
  }

  const people = source.people.slice();
  const ministers = (source.ministers || []).slice();
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const peopleByName = new Map();
  for (const person of people) {
    if (!peopleByName.has(person.name)) peopleByName.set(person.name, person);
  }

  const typeLabels = {
    emperor: "皇帝",
    royal: "宗室",
    princess: "公主",
    minister: "臣子"
  };

  const aliasGroups = [
    ["朱元璋", "明太祖", "洪武帝"],
    ["朱允炆", "建文帝", "明惠宗"],
    ["朱棣", "明成祖", "永乐帝"],
    ["朱高炽", "明仁宗", "洪熙帝"],
    ["朱瞻基", "明宣宗", "宣德帝"],
    ["朱祁镇", "明英宗", "正统帝", "天顺帝"],
    ["朱祁钰", "明代宗", "景泰帝"],
    ["朱见深", "明宪宗", "成化帝"],
    ["朱祐樘", "明孝宗", "弘治帝"],
    ["朱厚照", "明武宗", "正德帝"],
    ["朱厚熜", "明世宗", "嘉靖帝"],
    ["朱载坖", "明穆宗", "隆庆帝"],
    ["朱翊钧", "明神宗", "万历帝"],
    ["朱常洛", "明光宗", "泰昌帝"],
    ["朱由校", "明熹宗", "天启帝"],
    ["朱由检", "明思宗", "崇祯帝"],
    ["朱由崧", "弘光帝", "南明弘光帝"],
    ["朱聿键", "隆武帝", "南明隆武帝"],
    ["朱由榔", "永历帝", "南明永历帝"]
  ];

  function byAnyName(name) {
    if (!name) return null;
    if (peopleByName.has(name)) return peopleByName.get(name);
    const group = aliasGroups.find((names) => names.includes(name));
    if (!group) return null;
    for (const alias of group) {
      if (peopleByName.has(alias)) return peopleByName.get(alias);
    }
    return null;
  }

  function birthKey(person) {
    const match = String(person.life || "").match(/\d{3,4}/);
    return match ? Number(match[0]) : 99999;
  }

  function comparePeople(a, b) {
    return birthKey(a) - birthKey(b) || a.type.localeCompare(b.type, "zh-CN") || a.name.localeCompare(b.name, "zh-CN");
  }

  function baiduUrl(name) {
    return `https://baike.baidu.com/search/word?word=${encodeURIComponent(name)}`;
  }

  function injectStyles() {
    const style = document.createElement("style");
    style.textContent = `
      :root {
        --bg: #f4f7fb;
        --panel: #ffffff;
        --ink: #172033;
        --muted: #617083;
        --line: #aeb9c7;
        --royal: #8f2637;
        --branch: #2d658f;
        --princess: #7b5a25;
        --minister: #30745a;
      }

      * { box-sizing: border-box; }
      html { background: var(--bg); color: var(--ink); font-family: "Microsoft YaHei", "PingFang SC", Arial, sans-serif; letter-spacing: 0; }
      body { margin: 0; min-height: 100vh; }
      a { color: inherit; text-decoration: none; }

      .ming-app-header {
        position: sticky;
        top: 0;
        z-index: 40;
        border-bottom: 1px solid #d9e1ea;
        background: rgba(244, 247, 251, 0.97);
        backdrop-filter: blur(12px);
      }

      .ming-header-inner {
        display: grid;
        grid-template-columns: minmax(360px, 1fr) minmax(500px, auto);
        gap: 14px;
        align-items: end;
        max-width: 1680px;
        margin: 0 auto;
        padding: 14px 22px 12px;
      }

      .ming-title { margin: 0; font-size: 1.48rem; line-height: 1.18; font-weight: 800; }
      .ming-subtitle { margin: 6px 0 0; color: var(--muted); font-size: 0.88rem; line-height: 1.45; }
      .ming-controls { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; align-items: center; }

      .ming-search {
        width: 210px;
        min-height: 34px;
        border: 1px solid #c8d2de;
        border-radius: 7px;
        background: #fff;
        color: #263243;
        font: inherit;
        font-size: 0.84rem;
        padding: 7px 10px;
      }

      .ming-toggle,
      .ming-button {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-height: 34px;
        border: 1px solid #c8d2de;
        border-radius: 7px;
        background: #fff;
        color: #263243;
        font: inherit;
        font-size: 0.84rem;
        padding: 6px 10px;
        cursor: pointer;
      }

      .ming-toggle input { width: 16px; height: 16px; accent-color: var(--royal); }
      .ming-button:hover, .ming-toggle:hover, .ming-search:focus { border-color: #9eadbd; outline: none; }

      .ming-statline {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        margin-top: 8px;
        color: #4e5d70;
        font-size: 0.78rem;
      }

      .ming-pill {
        border: 1px solid #d4dde8;
        border-radius: 999px;
        background: #fff;
        padding: 3px 8px;
      }

      .ming-layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 340px;
        gap: 18px;
        max-width: 1680px;
        margin: 0 auto;
        padding: 16px 22px 26px;
      }

      .ming-tree-area { min-width: 0; }

      .ming-scroll-dock {
        position: sticky;
        top: 85px;
        z-index: 30;
        display: grid;
        gap: 7px;
        padding: 8px;
        border: 1px solid #cfd9e6;
        border-radius: 8px;
        background: rgba(238, 243, 249, 0.96);
        box-shadow: 0 8px 20px rgba(29, 47, 77, 0.07);
        backdrop-filter: blur(8px);
      }

      .ming-scroll-tools {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 8px;
        align-items: center;
      }

      .ming-scroll-range {
        width: 100%;
        height: 18px;
        accent-color: var(--royal);
        cursor: pointer;
      }

      .ming-zoom-tools {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }

      .ming-zoom-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 34px;
        height: 32px;
        border: 1px solid #c8d2de;
        border-radius: 7px;
        background: #fff;
        color: #263243;
        font: inherit;
        font-size: 0.82rem;
        font-weight: 800;
        line-height: 1;
        cursor: pointer;
      }

      .ming-zoom-button:hover { border-color: #9eadbd; }
      .ming-zoom-fit { min-width: 44px; padding: 0 8px; }
      .ming-zoom-label { min-width: 50px; }

      .ming-top-scroll {
        height: 19px;
        overflow-x: auto;
        overflow-y: hidden;
        border-radius: 7px;
        background: rgba(255, 255, 255, 0.72);
      }

      .ming-top-scroll::-webkit-scrollbar,
      .ming-tree-shell::-webkit-scrollbar {
        height: 15px;
      }

      .ming-top-scroll::-webkit-scrollbar-thumb,
      .ming-tree-shell::-webkit-scrollbar-thumb {
        border: 3px solid #eef3f9;
        border-radius: 999px;
        background: #8a939f;
      }

      .ming-top-spacer { height: 1px; }

      .ming-tree-shell {
        overflow-x: auto;
        overflow-y: hidden;
        margin-top: 8px;
        border: 1px solid #d5dee9;
        border-radius: 8px;
        background: #fff;
        box-shadow: 0 16px 40px rgba(29, 47, 77, 0.08);
      }

      .ming-stage-frame {
        position: relative;
        min-width: 100%;
        background: #fbfcfe;
      }

      .ming-stage {
        position: absolute;
        left: 0;
        top: 0;
        min-width: 100%;
        transform-origin: 0 0;
        background:
          linear-gradient(90deg, rgba(24, 33, 47, 0.045) 0 1px, transparent 1px 100%),
          #fbfcfe;
        background-size: 64px 64px;
      }

      .ming-links {
        position: absolute;
        inset: 0;
        z-index: 3;
        pointer-events: none;
      }

      .ming-band {
        position: absolute;
        left: 0;
        border-top: 1px solid rgba(122, 139, 159, 0.22);
        border-bottom: 1px solid rgba(122, 139, 159, 0.14);
        background: rgba(245, 248, 252, 0.82);
      }

      .ming-band:nth-child(even) { background: rgba(239, 247, 245, 0.76); }

      .ming-band-label {
        position: absolute;
        left: 20px;
        top: 20px;
        width: 160px;
        border-left: 4px solid var(--royal);
        padding-left: 12px;
      }

      .ming-band-title { display: block; font-weight: 800; font-size: 1rem; line-height: 1.2; }
      .ming-band-note { display: block; margin-top: 5px; color: var(--muted); font-size: 0.76rem; line-height: 1.45; }

      .ming-card {
        position: absolute;
        z-index: 7;
        width: 168px;
        height: 100px;
        border: 1px solid #d7dfe9;
        border-left: 5px solid #8795a6;
        border-radius: 7px;
        background: #fff;
        box-shadow: 0 9px 20px rgba(39, 59, 90, 0.09);
        padding: 8px 9px;
        cursor: pointer;
        transition: opacity 120ms ease, transform 120ms ease, box-shadow 120ms ease;
      }

      .ming-card:hover,
      .ming-card.is-active {
        transform: translateY(-2px);
        box-shadow: 0 12px 24px rgba(39, 59, 90, 0.15);
      }

      .ming-card.is-active {
        border-color: var(--royal);
        box-shadow: 0 0 0 3px rgba(143, 38, 55, 0.14), 0 12px 24px rgba(39, 59, 90, 0.15);
      }

      .ming-card.is-hidden { display: none; }
      .ming-card.search-dim { opacity: 0.16; }
      .ming-card.search-hit { opacity: 1; box-shadow: 0 0 0 3px rgba(48, 116, 90, 0.18), 0 12px 24px rgba(39, 59, 90, 0.15); }

      .ming-card-emperor { border-left-color: var(--royal); background: #fff8f8; }
      .ming-card-royal { border-left-color: var(--branch); background: #f8fbff; }
      .ming-card-princess { border-left-color: var(--princess); background: #fffaf1; }
      .ming-card-minister {
        width: 142px;
        height: 70px;
        border-left-color: var(--minister);
        background: #f6fbf8;
        padding: 7px 8px;
      }

      .ming-card-top {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }

      .ming-badge {
        flex: 0 0 auto;
        border-radius: 5px;
        color: #fff;
        font-size: 0.68rem;
        font-weight: 700;
        line-height: 1;
        padding: 4px 6px;
        white-space: nowrap;
      }

      .ming-card-emperor .ming-badge { background: var(--royal); }
      .ming-card-royal .ming-badge { background: var(--branch); }
      .ming-card-princess .ming-badge { background: var(--princess); }
      .ming-card-minister .ming-badge { background: var(--minister); }

      .ming-name {
        min-width: 0;
        overflow: hidden;
        color: #111927;
        font-size: 0.9rem;
        font-weight: 800;
        line-height: 1.2;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .ming-name::after {
        content: " ↗";
        color: #68778a;
        font-size: 0.72rem;
      }

      .ming-role,
      .ming-life,
      .ming-relation {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .ming-role { margin-top: 7px; color: #2b3849; font-size: 0.78rem; font-weight: 700; }
      .ming-life { margin-top: 3px; color: var(--muted); font-size: 0.72rem; }
      .ming-relation { margin-top: 5px; border-top: 1px solid rgba(133, 148, 166, 0.22); padding-top: 5px; color: #4c596a; font-size: 0.7rem; }
      .ming-card-minister .ming-role { margin-top: 7px; font-size: 0.72rem; }
      .ming-card-minister .ming-life { display: none; }
      .ming-card-minister .ming-relation { display: none; }

      .ming-detail {
        position: sticky;
        top: 106px;
        align-self: start;
        border: 1px solid #d5dee9;
        border-radius: 8px;
        background: var(--panel);
        box-shadow: 0 16px 40px rgba(29, 47, 77, 0.08);
        padding: 16px;
      }

      .ming-detail-kicker { color: var(--muted); font-size: 0.78rem; font-weight: 700; }
      .ming-detail-name { margin: 7px 0 0; color: #111927; font-size: 1.32rem; line-height: 1.25; }
      .ming-detail-role { margin: 8px 0 0; color: #2c3a4d; font-size: 0.94rem; font-weight: 700; line-height: 1.45; }
      .ming-detail-row { display: grid; grid-template-columns: 54px 1fr; gap: 8px; border-top: 1px solid rgba(133, 148, 166, 0.22); padding-top: 8px; color: #465568; font-size: 0.84rem; line-height: 1.5; }
      .ming-detail-grid { display: grid; gap: 8px; margin-top: 14px; }
      .ming-detail-label { color: #6a7787; font-weight: 700; }
      .ming-detail-summary { margin: 14px 0 0; color: #334155; font-size: 0.9rem; line-height: 1.7; }
      .ming-action-row { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 16px; }
      .ming-detail-link { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; border: 1px solid #c8d2de; border-radius: 7px; background: #fff; color: #273548; font-size: 0.86rem; font-weight: 700; }
      .ming-detail-link:hover { border-color: var(--royal); color: var(--royal); }
      .ming-legend { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 14px; border-top: 1px solid rgba(133, 148, 166, 0.22); padding-top: 12px; }
      .ming-legend-item { display: inline-flex; align-items: center; gap: 6px; color: #4e5d70; font-size: 0.78rem; white-space: nowrap; }
      .ming-swatch { width: 11px; height: 11px; border-radius: 3px; }
      .ming-swatch-emperor { background: var(--royal); }
      .ming-swatch-royal { background: var(--branch); }
      .ming-swatch-princess { background: var(--princess); }
      .ming-swatch-minister { background: var(--minister); }

      .ming-footer {
        max-width: 1680px;
        margin: 0 auto;
        padding: 0 22px 28px;
        color: #68778a;
        font-size: 0.78rem;
        line-height: 1.6;
      }

      @media (max-width: 1080px) {
        .ming-header-inner,
        .ming-layout { grid-template-columns: 1fr; }
        .ming-controls { justify-content: flex-start; }
        .ming-detail { position: static; order: -1; }
        .ming-scroll-dock { top: 126px; }
        .ming-scroll-tools { grid-template-columns: 1fr; }
        .ming-zoom-tools { justify-content: flex-start; }
      }
    `;
    document.head.appendChild(style);
  }

  function buildShell() {
    const total = people.length;
    const emperorCount = people.filter((item) => item.type === "emperor").length;
    const princessCount = people.filter((item) => item.type === "princess").length;
    const royalCount = people.filter((item) => item.type === "royal").length;

    document.body.innerHTML = `
      <div class="ming-app">
        <header class="ming-app-header">
          <div class="ming-header-inner">
            <div>
              <h1 class="ming-title">明朝主要皇室人物关系图</h1>
              <p class="ming-subtitle">按父系世代展开，收录可追溯至朱元璋的宗室人物；卡片显示姓名、身份、生卒与父母。</p>
              <div class="ming-statline">
                <span class="ming-pill">宗室 ${total} 位</span>
                <span class="ming-pill">皇帝 ${emperorCount} 位</span>
                <span class="ming-pill">公主 ${princessCount} 位</span>
                <span class="ming-pill">诸王/宗室 ${royalCount} 位</span>
                <span class="ming-pill" id="match-count">搜索 0 项</span>
              </div>
            </div>
            <div class="ming-controls" aria-label="图谱显示设置">
              <input class="ming-search" id="ming-search" type="search" placeholder="搜索姓名 / 父母 / 身份">
              <label class="ming-toggle"><input id="toggle-branches" type="checkbox" checked><span>旁支宗室</span></label>
              <label class="ming-toggle"><input id="toggle-ministers" type="checkbox" checked><span>重要臣子</span></label>
              <button class="ming-button" id="reset-view" type="button">↻ 重置</button>
            </div>
          </div>
        </header>
        <main class="ming-layout">
          <section class="ming-tree-area" aria-label="明朝朱氏宗室全量世代图">
            <div class="ming-scroll-dock" aria-label="顶部横向控制">
              <div class="ming-scroll-tools">
                <input class="ming-scroll-range" id="scroll-range" type="range" min="0" max="0" value="0" aria-label="横向移动族谱">
                <div class="ming-zoom-tools" aria-label="缩放族谱">
                  <button class="ming-zoom-button" id="zoom-out" type="button" title="缩小" aria-label="缩小">−</button>
                  <button class="ming-zoom-button ming-zoom-label" id="zoom-reset" type="button" title="恢复 100%" aria-label="恢复 100%"><span id="zoom-label">100%</span></button>
                  <button class="ming-zoom-button" id="zoom-in" type="button" title="放大" aria-label="放大">+</button>
                  <button class="ming-zoom-button ming-zoom-fit" id="zoom-fit" type="button" title="适应宽度" aria-label="适应宽度">适屏</button>
                </div>
              </div>
              <div class="ming-top-scroll" id="top-scroll" aria-label="顶部横向滑条"><div class="ming-top-spacer" id="top-spacer"></div></div>
            </div>
            <div class="ming-tree-shell" id="tree-shell">
              <div class="ming-stage-frame" id="stage-frame">
                <div class="ming-stage" id="tree-stage">
                  <svg class="ming-links" id="links" aria-hidden="true"></svg>
                  <div id="band-layer"></div>
                  <div id="card-layer"></div>
                </div>
              </div>
            </div>
          </section>
          <aside class="ming-detail" aria-live="polite">
            <div class="ming-detail-kicker" id="detail-type">人物</div>
            <h2 class="ming-detail-name" id="detail-name"></h2>
            <div class="ming-detail-role" id="detail-role"></div>
            <div class="ming-detail-grid">
              <div class="ming-detail-row"><span class="ming-detail-label">寿命</span><span id="detail-life"></span></div>
              <div class="ming-detail-row"><span class="ming-detail-label">关系</span><span id="detail-relation"></span></div>
              <div class="ming-detail-row"><span class="ming-detail-label">世代</span><span id="detail-generation"></span></div>
            </div>
            <p class="ming-detail-summary" id="detail-summary"></p>
            <div class="ming-action-row">
              <a class="ming-detail-link" id="primary-link" href="#" target="_blank" rel="noreferrer">百科 ↗</a>
              <a class="ming-detail-link" id="baidu-link" href="#" target="_blank" rel="noreferrer">百度 ↗</a>
            </div>
            <div class="ming-legend">
              <span class="ming-legend-item"><span class="ming-swatch ming-swatch-emperor"></span>皇帝</span>
              <span class="ming-legend-item"><span class="ming-swatch ming-swatch-royal"></span>宗室</span>
              <span class="ming-legend-item"><span class="ming-swatch ming-swatch-princess"></span>公主</span>
              <span class="ming-legend-item"><span class="ming-swatch ming-swatch-minister"></span>臣子</span>
            </div>
          </aside>
        </main>
        <footer class="ming-footer">数据源：Wikidata 逐世代查询，范围为“父系可追溯至朱元璋”的明宗室人物；若史料中某人生母不详，卡片中会显示“母：不详”。</footer>
      </div>
    `;
  }

  function createCard(node, pos) {
    const card = document.createElement("article");
    card.className = `ming-card ming-card-${node.type}`;
    card.dataset.id = node.id;
    card.dataset.type = node.type;
    card.dataset.search = `${node.name} ${node.role} ${node.life} ${node.relation}`.toLowerCase();
    card.tabIndex = 0;
    card.style.left = `${pos.x}px`;
    card.style.top = `${pos.y}px`;
    card.style.width = `${pos.w}px`;
    card.style.height = `${pos.h}px`;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `查看${node.name}详情`);

    const top = document.createElement("div");
    top.className = "ming-card-top";

    const badge = document.createElement("span");
    badge.className = "ming-badge";
    badge.textContent = typeLabels[node.type] || "人物";

    const link = document.createElement("a");
    link.className = "ming-name";
    link.href = node.link || baiduUrl(node.name);
    link.target = "_blank";
    link.rel = "noreferrer";
    link.title = `打开${node.name}百科`;
    link.textContent = node.name;
    link.addEventListener("click", (event) => event.stopPropagation());

    const role = document.createElement("div");
    role.className = "ming-role";
    role.textContent = node.role || "";

    const life = document.createElement("div");
    life.className = "ming-life";
    life.textContent = node.life || "生卒不详";

    const relation = document.createElement("div");
    relation.className = "ming-relation";
    relation.textContent = node.relation || "";

    top.append(badge, link);
    card.append(top, role, life, relation);
    card.addEventListener("click", () => window.selectNode?.(node.id));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        window.selectNode?.(node.id);
      }
    });
    return card;
  }

  function drawPath(svg, from, to, options = {}) {
    const midY = (from.y + to.y) / 2;
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", options.color || "rgba(93,111,132,0.42)");
    path.setAttribute("stroke-width", options.width || "1.5");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    if (options.dash) path.setAttribute("stroke-dasharray", "5 5");
    svg.appendChild(path);
  }

  function renderTree() {
    const shell = document.getElementById("tree-shell");
    const topScroll = document.getElementById("top-scroll");
    const topSpacer = document.getElementById("top-spacer");
    const scrollRange = document.getElementById("scroll-range");
    const stageFrame = document.getElementById("stage-frame");
    const stage = document.getElementById("tree-stage");
    const bandLayer = document.getElementById("band-layer");
    const cardLayer = document.getElementById("card-layer");
    const links = document.getElementById("links");
    const zoomLabel = document.getElementById("zoom-label");

    const cardW = 168;
    const cardH = 100;
    const miniW = 142;
    const miniH = 70;
    const gapX = 14;
    const groupGap = 30;
    const leftPad = 220;
    const rightPad = 240;
    const royalTopOffset = 44;
    const ministerTopOffset = 164;
    const bandGap = 22;
    const positions = new Map();
    const allNodes = [...people, ...ministers];
    const nodeMap = new Map(allNodes.map((node) => [node.id, node]));
    const generations = [...new Set(people.map((node) => node.generation))].sort((a, b) => a - b);
    let yCursor = 0;
    let stageWidth = 1500;

    function groupByParent(items) {
      const groups = new Map();
      for (const item of items) {
        const key = item.parentId || "__unknown";
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(item);
      }
      return [...groups].map(([parentId, children]) => ({ parentId, children: children.sort(comparePeople) }));
    }

    function placeRoyalGeneration(gen, items, bandTop) {
      const royalY = bandTop + royalTopOffset;
      if (gen === 1) {
        const root = items.find((item) => item.id === source.rootQid) || items[0];
        positions.set(root.id, { x: leftPad, y: royalY, w: cardW, h: cardH, node: root });
        stageWidth = Math.max(stageWidth, leftPad + cardW + rightPad);
        return;
      }

      const groups = groupByParent(items).sort((a, b) => {
        const ax = positions.get(a.parentId)?.x ?? 0;
        const bx = positions.get(b.parentId)?.x ?? 0;
        return ax - bx;
      });

      let cursor = leftPad;
      for (const group of groups) {
        const groupWidth = group.children.length * cardW + (group.children.length - 1) * gapX;
        const parentPos = positions.get(group.parentId);
        const desired = parentPos ? parentPos.x + parentPos.w / 2 - groupWidth / 2 : cursor;
        const start = Math.max(cursor, leftPad, desired);
        group.children.forEach((child, index) => {
          const x = start + index * (cardW + gapX);
          positions.set(child.id, { x, y: royalY, w: cardW, h: cardH, node: child });
        });
        cursor = start + groupWidth + groupGap;
      }

      if (gen === 2) {
        const root = peopleById.get(source.rootQid);
        const rootChildren = items.filter((item) => item.parentId === source.rootQid);
        if (root && rootChildren.length) {
          const first = positions.get(rootChildren[0].id);
          const last = positions.get(rootChildren[rootChildren.length - 1].id);
          const center = (first.x + last.x + last.w) / 2;
          const rootPos = positions.get(root.id);
          positions.set(root.id, { ...rootPos, x: center - cardW / 2 });
        }
      }

      stageWidth = Math.max(stageWidth, cursor + rightPad);
    }

    function resolveAnchor(minister) {
      return byAnyName(minister.anchorName) || null;
    }

    function placeMinisters(gen, bandTop) {
      const items = ministers.filter((item) => item.generation === gen);
      if (!items.length) return 0;
      const ministerY = bandTop + ministerTopOffset;
      const groups = new Map();
      for (const item of items) {
        const anchor = resolveAnchor(item);
        const key = anchor?.id || "__none";
        if (!groups.has(key)) groups.set(key, { anchor, children: [] });
        groups.get(key).children.push(item);
      }
      const orderedGroups = [...groups.values()].sort((a, b) => {
        const ax = a.anchor ? positions.get(a.anchor.id)?.x ?? 0 : 999999;
        const bx = b.anchor ? positions.get(b.anchor.id)?.x ?? 0 : 999999;
        return ax - bx;
      });
      let cursor = leftPad;
      for (const group of orderedGroups) {
        group.children.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
        const groupWidth = group.children.length * miniW + (group.children.length - 1) * gapX;
        const anchorPos = group.anchor ? positions.get(group.anchor.id) : null;
        const desired = anchorPos ? anchorPos.x + anchorPos.w / 2 - groupWidth / 2 : cursor;
        const start = Math.max(cursor, leftPad, desired);
        group.children.forEach((child, index) => {
          const x = start + index * (miniW + gapX);
          positions.set(child.id, { x, y: ministerY, w: miniW, h: miniH, node: child, anchorId: group.anchor?.id || null });
        });
        cursor = start + groupWidth + groupGap;
      }
      stageWidth = Math.max(stageWidth, cursor + rightPad);
      return miniH + 18;
    }

    const generationInfo = [];
    for (const gen of generations) {
      const items = people.filter((item) => item.generation === gen).sort(comparePeople);
      const hasMinisters = ministers.some((item) => item.generation === gen);
      const bandHeight = hasMinisters ? 252 : 174;
      generationInfo.push({ gen, top: yCursor, height: bandHeight, count: items.length });
      placeRoyalGeneration(gen, items, yCursor);
      placeMinisters(gen, yCursor);
      yCursor += bandHeight + bandGap;
    }

    const stageHeight = yCursor + 22;
    stage.style.width = `${stageWidth}px`;
    stage.style.height = `${stageHeight}px`;
    stageFrame.style.width = `${stageWidth}px`;
    stageFrame.style.height = `${stageHeight}px`;
    stage.style.transform = "scale(1)";
    links.setAttribute("width", stageWidth);
    links.setAttribute("height", stageHeight);
    topSpacer.style.width = `${stageWidth}px`;
    scrollRange.max = String(Math.max(0, stageWidth - shell.clientWidth));
    scrollRange.value = "0";

    const bandFragment = document.createDocumentFragment();
    for (const info of generationInfo) {
      const band = document.createElement("section");
      band.className = "ming-band";
      band.style.top = `${info.top}px`;
      band.style.width = `${stageWidth}px`;
      band.style.height = `${info.height}px`;
      const label = document.createElement("div");
      label.className = "ming-band-label";
      label.innerHTML = `<span class="ming-band-title">第${info.gen}世</span><span class="ming-band-note">宗室 ${info.count} 位</span>`;
      band.appendChild(label);
      bandFragment.appendChild(band);
    }
    bandLayer.appendChild(bandFragment);

    const cardFragment = document.createDocumentFragment();
    for (const node of allNodes) {
      const pos = positions.get(node.id);
      if (!pos) continue;
      cardFragment.appendChild(createCard(node, pos));
    }
    cardLayer.appendChild(cardFragment);

    function isVisible(node) {
      const branchOn = document.getElementById("toggle-branches").checked;
      const ministersOn = document.getElementById("toggle-ministers").checked;
      if (node.type === "minister") return ministersOn;
      if (!branchOn && node.type !== "emperor") return false;
      return true;
    }

    function redrawLines() {
      links.innerHTML = "";
      for (const person of people) {
        const pos = positions.get(person.id);
        const parentPos = positions.get(person.parentId);
        if (!pos || !parentPos || !isVisible(person) || !isVisible(peopleById.get(person.parentId))) continue;
        drawPath(
          links,
          { x: parentPos.x + parentPos.w / 2, y: parentPos.y + parentPos.h },
          { x: pos.x + pos.w / 2, y: pos.y },
          { color: person.type === "emperor" ? "rgba(143,38,55,0.66)" : "rgba(93,111,132,0.42)", width: person.type === "emperor" ? 2.4 : 1.4 }
        );
      }
      for (const minister of ministers) {
        const pos = positions.get(minister.id);
        const anchor = resolveAnchor(minister);
        const anchorPos = anchor ? positions.get(anchor.id) : null;
        if (!pos || !anchorPos || !isVisible(minister) || !isVisible(anchor)) continue;
        drawPath(
          links,
          { x: anchorPos.x + anchorPos.w / 2, y: anchorPos.y + anchorPos.h },
          { x: pos.x + pos.w / 2, y: pos.y },
          { color: "rgba(48,116,90,0.48)", width: 1.3, dash: true }
        );
      }
    }

    function applyVisibility() {
      for (const node of allNodes) {
        const card = cardLayer.querySelector(`[data-id="${CSS.escape(node.id)}"]`);
        if (!card) continue;
        card.classList.toggle("is-hidden", !isVisible(node));
      }
      redrawLines();
    }

    let zoom = 1;
    const minZoom = 0.05;
    const maxZoom = 1.8;

    let activeId = source.rootQid;
    function setDetail(node) {
      activeId = node.id;
      for (const card of cardLayer.querySelectorAll(".ming-card.is-active")) card.classList.remove("is-active");
      const active = cardLayer.querySelector(`[data-id="${CSS.escape(node.id)}"]`);
      if (active) active.classList.add("is-active");

      document.getElementById("detail-type").textContent = typeLabels[node.type] || "人物";
      document.getElementById("detail-name").textContent = node.name;
      document.getElementById("detail-role").textContent = node.role || "";
      document.getElementById("detail-life").textContent = node.life || "生卒不详";
      document.getElementById("detail-relation").textContent = node.relation || "";
      document.getElementById("detail-generation").textContent = node.generation ? `第${node.generation}世` : "关联人物";
      document.getElementById("detail-summary").textContent = node.summary || "";
      const primaryLink = document.getElementById("primary-link");
      primaryLink.href = node.wiki || node.link || baiduUrl(node.name);
      primaryLink.textContent = node.wiki ? "维基 ↗" : "百科 ↗";
      document.getElementById("baidu-link").href = node.baidu || baiduUrl(node.name);
    }

    window.selectNode = (id) => {
      const node = nodeMap.get(id);
      if (!node) return;
      setDetail(node);
    };

    function scrollToNode(id) {
      const pos = positions.get(id);
      if (!pos) return;
      shell.scrollTo({
        left: Math.max(0, (pos.x + pos.w / 2) * zoom - shell.clientWidth / 2),
        behavior: "smooth"
      });
      const targetY = pos.y * zoom + shell.getBoundingClientRect().top + window.scrollY - 180;
      window.scrollTo({ top: Math.max(0, targetY), behavior: "smooth" });
    }

    function runSearch() {
      const query = document.getElementById("ming-search").value.trim().toLowerCase();
      let firstId = null;
      let count = 0;
      for (const card of cardLayer.querySelectorAll(".ming-card")) {
        const hit = query && card.dataset.search.includes(query);
        card.classList.toggle("search-hit", Boolean(hit));
        card.classList.toggle("search-dim", Boolean(query && !hit));
        if (hit) {
          count += 1;
          if (!firstId) firstId = card.dataset.id;
        }
      }
      document.getElementById("match-count").textContent = query ? `搜索 ${count} 项` : "搜索 0 项";
      if (firstId) {
        window.selectNode?.(firstId);
        scrollToNode(firstId);
      }
    }

    let syncing = false;
    let lastTopLeft = topScroll.scrollLeft;
    let lastShellLeft = shell.scrollLeft;

    function scaledStageWidth() {
      return Math.max(shell.clientWidth, Math.ceil(stageWidth * zoom));
    }

    function scaledStageHeight() {
      return Math.max(1, Math.ceil(stageHeight * zoom));
    }

    function setHorizontalScroll(value) {
      const next = Math.max(0, Math.min(Number(value) || 0, Number(scrollRange.max) || 0));
      shell.scrollLeft = next;
      topScroll.scrollLeft = next;
      scrollRange.value = String(Math.round(next));
      lastTopLeft = topScroll.scrollLeft;
      lastShellLeft = shell.scrollLeft;
    }

    function updateZoomLayout() {
      const width = scaledStageWidth();
      stageFrame.style.width = `${width}px`;
      stageFrame.style.height = `${scaledStageHeight()}px`;
      stage.style.transform = `scale(${zoom})`;
      topSpacer.style.width = `${width}px`;
      scrollRange.max = String(Math.max(0, width - shell.clientWidth));
      zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
      setHorizontalScroll(Math.min(shell.scrollLeft, Number(scrollRange.max) || 0));
    }

    function setZoom(nextZoom, options = {}) {
      const previousZoom = zoom;
      const anchorX = options.anchorX ?? ((shell.scrollLeft + shell.clientWidth / 2) / previousZoom);
      zoom = Math.max(minZoom, Math.min(maxZoom, Math.round((Number(nextZoom) || 1) * 100) / 100));
      updateZoomLayout();
      if (options.keepPosition === false) {
        setHorizontalScroll(0);
      } else {
        setHorizontalScroll(anchorX * zoom - shell.clientWidth / 2);
      }
    }

    function fitWidth() {
      const nextZoom = Math.max(minZoom, Math.min(maxZoom, (shell.clientWidth - 32) / stageWidth));
      setZoom(nextZoom, { keepPosition: false });
    }

    topScroll.addEventListener("scroll", () => {
      if (syncing) return;
      syncing = true;
      shell.scrollLeft = topScroll.scrollLeft;
      scrollRange.value = String(Math.round(topScroll.scrollLeft));
      lastTopLeft = topScroll.scrollLeft;
      lastShellLeft = shell.scrollLeft;
      syncing = false;
    });
    shell.addEventListener("scroll", () => {
      if (syncing) return;
      syncing = true;
      topScroll.scrollLeft = shell.scrollLeft;
      scrollRange.value = String(Math.round(shell.scrollLeft));
      lastTopLeft = topScroll.scrollLeft;
      lastShellLeft = shell.scrollLeft;
      syncing = false;
    });
    scrollRange.addEventListener("input", () => {
      syncing = true;
      setHorizontalScroll(scrollRange.value);
      syncing = false;
    });
    document.getElementById("zoom-out").addEventListener("click", () => setZoom(zoom - 0.1));
    document.getElementById("zoom-in").addEventListener("click", () => setZoom(zoom + 0.1));
    document.getElementById("zoom-reset").addEventListener("click", () => setZoom(1));
    document.getElementById("zoom-fit").addEventListener("click", fitWidth);
    shell.addEventListener("wheel", (event) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const rect = shell.getBoundingClientRect();
      const anchorX = (shell.scrollLeft + event.clientX - rect.left) / zoom;
      setZoom(zoom + (event.deltaY > 0 ? -0.08 : 0.08), { anchorX });
    }, { passive: false });
    function syncScrollStep() {
      if (Math.abs(topScroll.scrollLeft - lastTopLeft) > 0.5) {
        shell.scrollLeft = topScroll.scrollLeft;
        scrollRange.value = String(Math.round(topScroll.scrollLeft));
        lastTopLeft = topScroll.scrollLeft;
        lastShellLeft = shell.scrollLeft;
      } else if (Math.abs(shell.scrollLeft - lastShellLeft) > 0.5) {
        topScroll.scrollLeft = shell.scrollLeft;
        scrollRange.value = String(Math.round(shell.scrollLeft));
        lastTopLeft = topScroll.scrollLeft;
        lastShellLeft = shell.scrollLeft;
      }
    }
    setInterval(syncScrollStep, 120);
    window.addEventListener("resize", () => {
      updateZoomLayout();
    });

    document.getElementById("toggle-branches").addEventListener("change", () => {
      applyVisibility();
      if (!isVisible(nodeMap.get(activeId))) setDetail(peopleById.get(source.rootQid));
    });
    document.getElementById("toggle-ministers").addEventListener("change", applyVisibility);
    document.getElementById("ming-search").addEventListener("input", runSearch);
    document.getElementById("reset-view").addEventListener("click", () => {
      document.getElementById("toggle-branches").checked = true;
      document.getElementById("toggle-ministers").checked = true;
      document.getElementById("ming-search").value = "";
      runSearch();
      applyVisibility();
      setZoom(1, { keepPosition: false });
      setDetail(peopleById.get(source.rootQid));
      scrollToNode(source.rootQid);
    });

    updateZoomLayout();
    applyVisibility();
    setDetail(peopleById.get(source.rootQid));
    scrollToNode(source.rootQid);
  }

  injectStyles();
  buildShell();
  renderTree();
})();
