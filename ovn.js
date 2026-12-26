// Upptime이 장애 이슈에 고정으로 쓰는 영어 문구를 화면에서만 한국어로 바꾼다.
// 이슈 제목 원문은 Upptime이 "degraded" 여부를 판별하는 데 쓰므로 건드리지 않는다.
(() => {
  const units = { day: "일", hour: "시간", minute: "분", second: "초" };
  const rules = [
    [/^\s*(?:🛑\s*)?(.+) is down\s*$/u, "$1 접속 장애"],
    [/^\s*(?:⚠️\s*)?(.+) has degraded performance\s*$/u, "$1 응답 지연"],
    [/^Resolved:$/, "해결됨:"],
    [/^(.+) is back up in\s*$/, "$1 정상 복구 ("],
    [/^(.+) performance has improved in\s*$/, "$1 응답 속도 회복 ("],
    [/^\s*after ((?:\d+ (?:day|hour|minute|second)s?(?:, )?)+)\.?\s*$/, (_, time) =>
      ") · " + time.replace(/(\d+) (day|hour|minute|second)s?,?/g, (_, n, unit) => n + units[unit]) + " 소요"],
  ];
  const translate = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = root.nodeType === 3 ? root : walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.parentElement?.closest("main")) continue;
      const rule = rules.find(([pattern]) => pattern.test(node.data));
      if (rule) node.data = node.data.replace(...rule);
    }
  };
  new MutationObserver((changes) => {
    for (const { type, target, addedNodes } of changes)
      type === "characterData" ? translate(target) : addedNodes.forEach(translate);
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
