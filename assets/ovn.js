// Upptime이 장애 이슈에 고정으로 쓰는 영어 문구를 화면에서만 한국어로 바꾼다.
// 이슈 제목 원문은 Upptime이 "degraded" 여부를 판별하는 데 쓰므로 건드리지 않는다.
(() => {
  const units = { day: "일", hour: "시간", minute: "분", second: "초" };
  const rules = [
    [/^\s*(?:🛑\s*)?(.+) is down\s*$/u, "$1 접속 장애"],
    [/^\s*(?:⚠️\s*)?(.+) has degraded performance\s*$/u, "$1 응답 지연"],
    [/^Resolved:$/, "해결됨:"],
    [/^(.+) is back up in\s*$/, "$1 정상 복구"],
    [/^(.+) performance has improved in\s*$/, "$1 응답 속도 회복"],
    [/^\s*after ((?:\d+ (?:day|hour|minute|second)s?(?:, )?)+)\.?\s*$/, (_, time) =>
      " · " + time.replace(/(\d+) (day|hour|minute|second)s?,?/g, (_, n, unit) => n + units[unit]) + " 소요"],
  ];
  const translate = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = root.nodeType === 3 ? root : walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.parentElement?.closest("main")) continue;
      const rule = rules.find(([pattern]) => pattern.test(node.data));
      if (rule) node.data = node.data.replace(...rule);
    }
  };
  // 방문자가 깃헙으로 나가지 않게 링크를 푼다. 커밋 번호는 의미가 없으니 숨긴다.
  const unlink = () => {
    for (const a of document.querySelectorAll('main a[href*="//github.com/"]')) {
      a.hidden = a.href.includes("/commit/");
      a.removeAttribute("href");
    }
  };

  const explain = (code) => {
    if (code === 0) return "서버에 연결하지 못했어요";
    if (code === 429) return "요청이 너무 많아 거절됐어요";
    if ([504, 522, 524].includes(code)) return "서버가 제시간에 응답하지 않았어요";
    if ([502, 503, 521, 523].includes(code)) return "서버가 요청을 받을 수 없는 상태였어요";
    if (code >= 500) return "서버에서 오류가 발생했어요";
    if (code >= 400) return "페이지를 정상적으로 열 수 없었어요";
    return "응답은 했지만 정상 기준을 벗어났어요";
  };
  // Upptime이 받아 놓고 표시하지 않는 이슈 본문을 장애 상세 화면에 보여준다.
  const showCause = () => {
    const number = location.pathname.match(/^\/incident\/(\d+)/)?.[1];
    const summary = number && document.querySelector("main > section > .f:has(> dl)");
    if (!summary || summary.parentElement.querySelector(".cause")) return;
    let body;
    try {
      body = JSON.parse(localStorage.getItem(`issue-Feather-Co-Ltd-ovn-uptime-${number}`)).data.data.body;
    } catch { return; }
    const code = body?.match(/HTTP code: (\d+)/)?.[1];
    const card = document.createElement("article");
    const add = (parent, tag, text) => (parent.appendChild(document.createElement(tag)).textContent = text);
    card.className = "cause";
    if (code) {
      const time = body.match(/Response time: (\d+)/)?.[1];
      const url = body.match(/\(([^()\s]+)\) (?:was|experienced)/)?.[1];
      add(card, "h4", "장애 원인");
      add(card, "p", explain(Number(code)));
      const list = card.appendChild(document.createElement("dl"));
      const row = (name, value) => { add(list, "dt", name); add(list, "dd", value); };
      row("응답 코드", code === "0" ? "없음" : code);
      if (Number(time)) row("응답 시간", `${Number(time).toLocaleString("ko-KR")}ms`);
      if (url && !url.startsWith("$")) row("확인한 주소", url);
    } else {
      // 직접 작성한 점검 공지 등은 본문을 글자 그대로 보여준다.
      const text = (body || "").replace(/<!--[\s\S]*?-->/g, "").trim();
      if (!text) return;
      add(card, "h4", "상세 내용");
      add(card, "p", text);
    }
    summary.after(card);
  };

  new MutationObserver((changes) => {
    for (const { type, target, addedNodes } of changes)
      type === "characterData" ? translate(target) : addedNodes.forEach(translate);
    unlink();
    showCause();
  }).observe(document.documentElement, { childList: true, characterData: true, subtree: true });
  translate(document.documentElement);

  // 상세 그래프의 가로축은 "2026. 12. 6. 오후 12:35:11"로 고정이라 기울어진다. 축에서만 "12/6"으로 줄인다.
  // 굵은 글씨인 말풍선 제목은 시각까지 그대로 보여준다.
  const canvas = CanvasRenderingContext2D.prototype;
  for (const method of ["measureText", "fillText"]) {
    const original = canvas[method];
    canvas[method] = function (text, ...rest) {
      if (!this.font.includes("bold")) text = String(text).replace(/^\d{4}\. (\d+)\. (\d+)\. .+$/, "$1/$2");
      return original.call(this, text, ...rest);
    };
  }
})();
