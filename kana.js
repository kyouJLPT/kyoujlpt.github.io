// 초보 과정: 히라가나·가타카나 글자표, 손글씨 연습, 읽기 퀴즈
// 한 칸은 "글자:한글". 빈칸은 "-". 한글은 비슷한 소리를 적은 것이다.
const KANA_SETS = [
  { name: "기본 글자", cols: 5, text: `あ:아 い:이 う:우 え:에 お:오 か:카 き:키 く:쿠 け:케 こ:코 さ:사 し:시 す:스 せ:세 そ:소 た:타 ち:치 つ:츠 て:테 と:토
な:나 に:니 ぬ:누 ね:네 の:노 は:하 ひ:히 ふ:후 へ:헤 ほ:호 ま:마 み:미 む:무 め:메 も:모 や:야 - ゆ:유 - よ:요 ら:라 り:리 る:루 れ:레 ろ:로 わ:와 - - - を:오 ん:응` },
  { name: "탁음 · 반탁음", cols: 5, text: `が:가 ぎ:기 ぐ:구 げ:게 ご:고 ざ:자 じ:지 ず:즈 ぜ:제 ぞ:조 だ:다 ぢ:지 づ:즈 で:데 ど:도 ば:바 び:비 ぶ:부 べ:베 ぼ:보 ぱ:파 ぴ:피 ぷ:푸 ぺ:페 ぽ:포` },
  { name: "요음 (작은 ゃ ゅ ょ)", cols: 3, text: `きゃ:캬 きゅ:큐 きょ:쿄 しゃ:샤 しゅ:슈 しょ:쇼 ちゃ:챠 ちゅ:츄 ちょ:쵸 にゃ:냐 にゅ:뉴 にょ:뇨 ひゃ:햐 ひゅ:휴 ひょ:효 みゃ:먀 みゅ:뮤 みょ:묘 りゃ:랴 りゅ:류 りょ:료
ぎゃ:갸 ぎゅ:규 ぎょ:교 じゃ:쟈 じゅ:쥬 じょ:죠 びゃ:뱌 びゅ:뷰 びょ:뵤 ぴゃ:퍄 ぴゅ:퓨 ぴょ:표` },
];
// 글자마다 보여 줄 쉬운 단어 (글자:단어:뜻)
const KANA_WORDS = `あ:あめ:비|い:いぬ:개|う:うみ:바다|え:えき:역|お:おかね:돈|か:かさ:우산|き:きつね:여우|く:くるま:자동차|け:けさ:오늘 아침|こ:こども:아이
さ:さかな:물고기, 생선|し:しお:소금|す:すし:초밥|せ:せかい:세계|そ:そら:하늘|た:たまご:달걀|ち:ちず:지도|つ:つき:달|て:てがみ:편지|と:とり:새
な:なつ:여름|に:にく:고기|ぬ:ぬの:천|ね:ねこ:고양이|の:のみもの:마실 것|は:はな:꽃|ひ:ひと:사람|ふ:ふゆ:겨울|へ:へや:방|ほ:ほし:별
ま:まど:창문|み:みず:물|む:むし:벌레|め:めがね:안경|も:もも:복숭아|や:やま:산|ゆ:ゆき:눈 (내리는 눈)|よ:よる:밤 (저녁)|ら:さくら:벚꽃|り:りす:다람쥐|る:はる:봄|れ:これ:이것|ろ:いろ:색
わ:わたし:나, 저|を:みずをのむ:물을 마시다|ん:ほん:책
ア:アイス:아이스크림|イ:イタリア:이탈리아|ウ:ソウル:서울|エ:エアコン:에어컨|オ:オレンジ:오렌지|カ:カメラ:카메라|キ:キウイ:키위|ク:クラス:반, 학급|ケ:ケーキ:케이크|コ:コアラ:코알라
サ:サラダ:샐러드|シ:タクシー:택시|ス:スキー:스키|セ:セロリ:셀러리|ソ:ソース:소스|タ:タオル:수건|チ:チーズ:치즈|ツ:ツナ:참치|テ:テレビ:텔레비전|ト:トマト:토마토
ナ:ナイフ:칼|ニ:テニス:테니스|ヌ:カヌー:카누|ネ:ネクタイ:넥타이|ノ:ノート:노트|ハ:ハワイ:하와이|ヒ:コーヒー:커피|フ:フランス:프랑스|ヘ:ヘルパー:도우미|ホ:ホテル:호텔
マ:マスク:마스크|ミ:ミルク:우유|ム:ゲーム:게임|メ:メロン:멜론|モ:モデル:모델|ヤ:タイヤ:타이어|ユ:ユニホーム:유니폼|ヨ:ヨガ:요가|ラ:ラジオ:라디오|リ:リボン:리본|ル:ルビー:루비|レ:レモン:레몬|ロ:ロビー:로비
ワ:ワイン:와인|ン:パン:빵`;

const toKata = (s) => s.replace(/[ぁ-ん]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
// KANA.h, KANA.k: 묶음마다 [{c 글자, ko 한글} | null 빈칸]
const KANA = { h: [], k: [] };
for (const set of KANA_SETS) {
  const cells = set.text.trim().split(/\s+/).map((x) => { const [c, ko] = x.split(":"); return ko ? { c, ko } : null; });
  KANA.h.push(cells);
  KANA.k.push(cells.map((x) => x && { c: toKata(x.c), ko: x.ko }));
}
const KANA_KO = Object.fromEntries([...KANA.h, ...KANA.k].flat().filter(Boolean).map((x) => [x.c, x.ko]));
const KANA_WORD = Object.fromEntries(KANA_WORDS.split(/[|\n]/).map((x) => { const [c, word, mean] = x.split(":"); return [c, { word, mean }]; }));
const KANA_NOTE = { ヲ: "요즘은 거의 쓰지 않는 글자입니다", を: "“~을, ~를”에만 씁니다" };

function normalizeKana(k) {
  return { on: !!k?.on, script: k?.script === "k" ? "k" : "h", hangul: k?.hangul !== false, done: [...new Set(Array.isArray(k?.done) ? k.done : [])].filter((c) => KANA_KO[c]) };
}

let kview = "table"; // table | write | quiz | end
let kset = 0, kpos = 0; // 보고 있는 묶음과 그 안의 순서
let guide = true, strokes = [];
let kq = null; // 퀴즈 {list, at, ok, wrong, opts, pick}

const kanaList = (set = kset) => KANA[S.kana.script][set].filter(Boolean);
const kanaName = () => (S.kana.script === "h" ? "히라가나" : "가타카나");
// は나 へ를 조사로 읽지 않도록 가타카나로 읽힌다
const sayKana = (c) => speak(toKata(c).replace("ヲ", "オ"));
// 단어 위에 한글을 단다. ん은 앞 글자의 받침으로 붙인다 (ほん → 혼).
function hangulRuby(word) {
  const out = [];
  for (const c of word) {
    const last = out.at(-1);
    if (/[んン]/.test(c) && last) { last[0] += c; last[1] = String.fromCharCode(last[1].charCodeAt(0) + 4); }
    else out.push([c, c === "ー" ? "ー" : KANA_KO[c]]);
  }
  return out.map(([c, ko]) => `<ruby>${c}<rt lang="ko">${ko}</rt></ruby>`).join("");
}

function kanaView() {
  document.body.classList.toggle("nohangul", !S.kana.hangul);
  return { table: kanaTable, write: kanaWrite, quiz: kanaQuiz, end: kanaEnd }[kview]();
}

const kanaCell = (x, set, i) => `<button data-kana="${set},${i}" class="${S.kana.done.includes(x.c) ? "done" : ""}" aria-label="${x.ko}${S.kana.done.includes(x.c) ? ", 써 봤음" : ""}"><small>${x.ko}</small><span lang="ja">${x.c}</span></button>`;

function kanaTable() {
  const all = KANA[S.kana.script].flat().filter(Boolean), n = all.filter((x) => S.kana.done.includes(x.c)).length;
  head(kanaName(), n ? `${n} / ${all.length} 써 봤어요` : "글자를 누르면 쓰기 연습", n / all.length);
  return `
    <div class="row seg">${[["h", "히라가나"], ["k", "가타카나"]].map(([s, name]) => `<button data-script="${s}" class="${S.kana.script === s ? "known" : "quiet"}" aria-pressed="${S.kana.script === s}">${name}</button>`).join("")}</div>
    ${KANA_SETS.map((set, s) => {
      let i = 0;
      return `<div class="box"><div class="khead"><h2>${set.name.replace(/[ぁ-ん]/g, (c) => (S.kana.script === "k" ? toKata(c) : c))}</h2><button class="speak" data-quiz="${s}">퀴즈</button></div>
      <div class="kana" style="--n:${set.cols}">${KANA[S.kana.script][s].map((x) => (x ? kanaCell(x, s, i++) : "<i></i>")).join("")}</div></div>`;
    }).join("")}
    <div class="box"><h2>읽을 때 알아 두기</h2>
      <p class="sub">한글은 비슷한 소리를 적은 것입니다. 정확한 소리는 듣기로 확인하세요.</p>
      <p class="sub"><b>${S.kana.script === "h" ? "ん" : "ン"}</b> 은 앞 글자의 받침처럼 읽습니다. 뒤에 오는 글자에 따라 ㄴ, ㅁ, ㅇ으로 들립니다.</p>
      <p class="sub">작은 <b>${S.kana.script === "h" ? "っ" : "ッ"}</b> 는 소리를 내지 않고 한 박자 멈춥니다.</p>
      ${S.kana.script === "k" ? `<p class="sub"><b>ー</b> 는 앞 소리를 한 박자 길게 냅니다.</p>` : ""}</div>
    <p class="sub credit">획순 자료: <a href="https://kanjivg.tagaini.net" target="_blank" rel="noopener">KanjiVG</a> © Ulrich Apel, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>. 가나의 획만 뽑아 썼습니다.</p>`;
}

/* ---------- 쓰기 ---------- */

function kanaWrite() {
  const list = kanaList(), x = list[kpos], w = KANA_WORD[x.c], note = KANA_NOTE[x.c];
  head("쓰기 연습", `${kanaName()} ${kpos + 1} / ${list.length}`, (kpos + 1) / list.length);
  return `
    <div class="kinfo">
      <button data-k="say" aria-label="${x.ko} 듣기"><span class="kbig" lang="ja"><ruby>${x.c}<rt lang="ko">${x.ko}</rt></ruby></span><span class="sub">듣기</span></button>
      ${w ? `<button data-k="word" aria-label="${w.mean} 듣기"><span class="kword" lang="ja">${hangulRuby(w.word)}</span><span class="sub">${w.mean}</span></button>` : note ? `<p class="sub">${note}</p>` : ""}
    </div>
    <div class="pad"><canvas id="pad" aria-label="${x.ko} 쓰는 칸"></canvas></div>
    <p id="kmsg" class="sub" role="status">${writeTip(x.c)}</p>
    <div class="row">
      <button class="quiet" data-k="clear">지우기</button>
      <button class="quiet" data-k="guide" aria-pressed="${guide}">본보기</button>
      <button class="quiet" data-k="order">획순</button>
      <button class="known" data-k="check">확인</button>
    </div>
    <div class="row">
      <button data-k="back" ${kpos ? "" : "disabled"}>‹ 이전</button>
      <button data-k="next" ${kpos < list.length - 1 ? "" : "disabled"}>다음 ›</button>
    </div>`;
}
const writeTip = (c) => (!guide ? "보지 않고 써 본 뒤 확인을 누르세요" : /[きさりぎざ]/.test(c[0]) ? "책에서는 이어진 모양으로도 나옵니다" : "흐린 글자를 손가락으로 따라 쓰세요");

// 획순 자료를 쓰는 칸 안의 점(0~1)으로 바꾼다. 요음은 큰 글자와 작은 글자를 나란히 놓는다.
// 결과: [{line 획을 이루는 점들, num 번호를 적을 곳}]
const models = {};
function model(c) {
  return (models[c] ||= [...c].flatMap((ch, i) => {
    const two = c.length > 1, k = (two ? 0.62 : 1) / 109, dx = two ? 0.04 + 0.4 * i : 0, dy = two ? 0.19 : 0;
    return STROKES[ch].map(([nx, ny, d]) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      const len = path.getTotalLength(), n = Math.max(8, Math.ceil(len / 2));
      const line = Array.from({ length: n + 1 }, (_, j) => { const p = path.getPointAtLength((len * j) / n); return [p.x * k + dx, p.y * k + dy]; });
      return { line, num: [Math.min(nx * k + dx, 0.94), Math.max(ny * k + dy, 0.06)] };
    });
  }));
}
function padLines(g, size, width, lines) {
  g.lineWidth = width;
  g.lineCap = g.lineJoin = "round";
  for (const s of lines) {
    g.beginPath();
    g.moveTo(s[0][0] * size, s[0][1] * size);
    for (const [x, y] of s) g.lineTo(x * size, y * size);
    g.stroke();
  }
}
// ink: 색을 입혀 그릴 선. 평소에는 쓴 글씨, 획순을 볼 때는 지금까지 나온 획이다.
function drawPad(show = guide, ink = strokes, upto = Infinity) {
  const el = $("pad");
  if (!el) return;
  const size = el.width, g = el.getContext("2d"), css = getComputedStyle(document.body), color = (v) => css.getPropertyValue(v);
  g.clearRect(0, 0, size, size);
  g.strokeStyle = color("--line");
  g.lineWidth = size / 300;
  g.setLineDash([size / 50, size / 50]);
  g.beginPath(); g.moveTo(size / 2, 0); g.lineTo(size / 2, size); g.moveTo(0, size / 2); g.lineTo(size, size / 2); g.stroke();
  g.setLineDash([]);
  const m = model(kanaList()[kpos].c);
  if (show) { g.strokeStyle = color("--edge"); padLines(g, size, size * 0.065, m.map((s) => s.line)); }
  g.strokeStyle = color("--main");
  padLines(g, size, size * 0.045, ink);
  if (show) {
    g.fillStyle = color("--again");
    g.font = `600 ${size * 0.05}px sans-serif`;
    m.slice(0, upto).forEach((s, i) => g.fillText(i + 1, s.num[0] * size, s.num[1] * size));
  }
}
// 획을 순서대로 하나씩 그려 보인다. 쓰던 글씨는 끝난 뒤 그대로 돌아온다.
let showing = 0;
function orderFrame(m, t) {
  const done = [];
  for (const s of m) {
    const time = 250 + s.line.length * 14;
    if (t < 0) return done;
    done.push(s.line.slice(0, Math.max(1, Math.ceil(s.line.length * Math.min(1, t / time)))));
    t -= time + 250;
  }
  return t < 700 ? done : null; // 다 쓴 모양을 잠시 보여 주고 끝낸다
}
function playOrder() {
  const id = ++showing, m = model(kanaList()[kpos].c);
  let start;
  $("kmsg").className = "sub";
  $("kmsg").textContent = `${m.length}획입니다. 번호 순서대로 쓰세요`;
  requestAnimationFrame(function step(now) {
    if (id !== showing || !$("pad")) return;
    const lines = orderFrame(m, now - (start ??= now));
    if (!lines) return stopOrder();
    drawPad(true, lines, lines.length);
    requestAnimationFrame(step);
  });
}
function stopOrder() { showing++; drawPad(); }
// 화면에 놓인 뒤 남은 자리에 맞는 가장 큰 정사각형으로 만든다
function fitPad() {
  const el = $("pad");
  if (!el) return;
  const box = el.parentNode, css = Math.floor(Math.min(box.clientWidth, box.clientHeight, 460));
  el.style.width = el.style.height = css + "px";
  el.width = el.height = Math.round(css * Math.min(devicePixelRatio || 1, 3));
  drawPad();
}
function startPad() {
  showing++;
  strokes = [];
  fitPad();
  const el = $("pad");
  let id = null; // 처음 닿은 손가락만 따라간다
  const at = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  el.onpointerdown = (e) => {
    if (id !== null || e.button) return;
    id = e.pointerId;
    el.setPointerCapture(id);
    showing++; // 획순을 보다가 쓰기 시작하면 멈춘다
    strokes.push([at(e)]);
    drawPad();
  };
  el.onpointermove = (e) => {
    if (e.pointerId !== id) return;
    const more = e.getCoalescedEvents?.() ?? [];
    strokes.at(-1).push(...(more.length ? more : [e]).map(at));
    drawPad();
  };
  el.onpointerup = el.onpointercancel = (e) => { if (e.pointerId === id) id = null; };
}
// 본보기를 얼마나 채웠는지(cover)와 쓴 선이 본보기 위에 얼마나 있는지(inside)를 0~1로 잰다
function gradeInk(c) {
  const N = 120, lines = model(c).map((s) => s.line), layer = (width, what) => {
    const el = document.createElement("canvas");
    el.width = el.height = N;
    const g = el.getContext("2d", { willReadFrequently: true });
    padLines(g, N, width, what);
    const d = g.getImageData(0, 0, N, N).data;
    return Array.from({ length: N * N }, (_, i) => d[i * 4 + 3] > 127);
  };
  const share = (a, b) => { let n = 0, all = 0; a.forEach((v, i) => { if (v) { all++; if (b[i]) n++; } }); return all ? n / all : 0; };
  return { cover: share(layer(2, lines), layer(N * 0.13, strokes)), inside: share(layer(2, strokes), layer(N * 0.13, lines)) };
}
// 쓴 획의 시작과 끝을 본보기와 견주어 획수, 순서, 방향을 본다. 맞으면 빈 문자열이다.
function orderAdvice(c) {
  const m = model(c).map((s) => s.line), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (strokes.length !== m.length) return `모양은 좋아요. 이 글자는 ${m.length}획으로 써요`;
  // 글자를 통째로 조금 비켜 쓴 것은 빼고 본다. 탁점처럼 가까운 획은 0.12까지 봐준다.
  const mid = (lines, k) => lines.reduce((n, s) => n + s[0][k] + s.at(-1)[k], 0) / lines.length / 2;
  const [dx, dy] = [0, 1].map((k) => mid(m, k) - mid(strokes, k)), mine = strokes.map((s) => [s[0], s.at(-1)].map(([x, y]) => [x + dx, y + dy]));
  const gap = (s, t) => far(s[0], t[0]) + far(s.at(-1), t.at(-1));
  const back = (s, t) => far(s[0], t.at(-1)) + far(s.at(-1), t[0]);
  const right = mine.every((s, i) => m.every((t) => Math.min(gap(s, m[i]), back(s, m[i])) <= Math.min(gap(s, t), back(s, t)) + 0.12));
  if (!right) return "모양은 좋아요. 획순을 눌러 순서를 확인해 보세요";
  return mine.every((s, i) => gap(s, m[i]) <= back(s, m[i]) + 0.06) ? "" : "모양은 좋아요. 획을 긋는 방향을 확인해 보세요";
}
function checkInk() {
  const c = kanaList()[kpos].c, msg = $("kmsg");
  showing++;
  if (!strokes.length) { msg.textContent = "먼저 칸 안에 글자를 써 주세요"; return; }
  if (!guide) { drawPad(true); msg.textContent = "본보기와 겹쳐 보세요. 지우기를 누르면 다시 쓸 수 있어요"; return; }
  drawPad();
  const { cover, inside } = gradeInk(c), ok = cover >= 0.88 && inside >= 0.88;
  const advice = ok && orderAdvice(c);
  msg.textContent = ok ? advice || "✓ 모양과 획순 모두 잘 썼어요!" : inside < 0.88 ? "글자에서 조금 벗어났어요. 지우고 다시 써 보세요" : "빠진 부분이 있어요. 끝까지 따라 써 보세요";
  msg.className = ok && !advice ? "sub good" : "sub";
  if (ok && !advice && !S.kana.done.includes(c)) { S.kana.done.push(c); save(); }
}

/* ---------- 읽기 퀴즈 ---------- */

function newQuiz(set) {
  kset = set;
  const list = kanaList();
  kq = { list: shuffled(list.length).slice(0, 10).map((i) => list[i]), at: 0, ok: 0, wrong: [] };
  kview = "quiz";
  nextQuiz();
}
function nextQuiz() {
  const x = kq.list[kq.at], others = [...new Set(kanaList().map((y) => y.ko))].filter((ko) => ko !== x.ko);
  const four = [x.ko, ...shuffled(others.length).slice(0, 3).map((i) => others[i])];
  kq.opts = shuffled(4).map((i) => four[i]);
  kq.pick = null;
}
function kanaQuiz() {
  const x = kq.list[kq.at], done = kq.pick !== null;
  head("읽기 퀴즈", `${kanaName()} ${kq.at + 1} / ${kq.list.length}`, (kq.at + 1) / kq.list.length);
  return `
    <div class="kask" lang="ja">${x.c}</div>
    <div class="kopts">${kq.opts.map((ko) => `<button data-pick="${ko}" ${done ? "disabled" : ""} class="${done && ko === x.ko ? "ok" : done && ko === kq.pick ? "ng" : ""}">${ko}${done && ko === x.ko ? " ○" : done && ko === kq.pick ? " ✕" : ""}</button>`).join("")}</div>
    <p id="kmsg" class="sub" role="status">${!done ? "어떻게 읽을까요?" : kq.pick === x.ko ? "맞았어요!" : `정답은 “${x.ko}”입니다`}</p>
    <div class="row"><button class="quiet" data-k="qsay" ${done ? "" : "disabled"}>듣기</button><button class="known" data-k="qnext" ${done ? "" : "disabled"}>${kq.at === kq.list.length - 1 ? "결과 보기" : "다음 ›"}</button></div>`;
}
function kanaEnd() {
  const list = kanaList();
  head("퀴즈 결과", kanaName(), 1);
  return `<div class="box" style="text-align:center"><div class="score">${kq.ok}<span style="font-size:22px"> / ${kq.list.length}</span></div></div>
    ${kq.wrong.length ? `<div class="box"><h2>틀린 글자</h2><p class="sub">누르면 쓰면서 익힐 수 있습니다.</p><div class="kana" style="--n:${KANA_SETS[kset].cols}">${kq.wrong.map((x) => kanaCell(x, kset, list.indexOf(x))).join("")}</div></div>` : ""}
    <button class="big known" data-quiz="${kset}">다시 풀기</button><button class="big quiet" data-k="table">글자표로 가기</button>`;
}

function kanaClick(e) {
  const b = e.target.closest("button");
  if (!b) return;
  const { script, kana, quiz, pick, k } = b.dataset;
  if (k === "say") return sayKana(kanaList()[kpos].c);
  if (k === "word") return speak(KANA_WORD[kanaList()[kpos].c].word);
  if (k === "qsay") return sayKana(kq.list[kq.at].c);
  if (k === "check") return checkInk();
  if (k === "order") return playOrder();
  if (k === "clear" || k === "guide") {
    if (k === "guide") guide = !guide;
    strokes = [];
    showing++;
    document.querySelector("[data-k=guide]").setAttribute("aria-pressed", guide);
    $("kmsg").textContent = writeTip(kanaList()[kpos].c);
    $("kmsg").className = "sub";
    return drawPad();
  }
  stopSound();
  if (script) { S.kana.script = script; save(); }
  else if (kana) { [kset, kpos] = kana.split(",").map(Number); kview = "write"; }
  else if (quiz) newQuiz(+quiz);
  else if (pick) {
    const x = kq.list[kq.at];
    kq.pick = pick;
    if (pick === x.ko) kq.ok++; else kq.wrong.push(x);
    sayKana(x.c);
  }
  else if (k === "qnext") { if (++kq.at < kq.list.length) nextQuiz(); else kview = "end"; }
  else if (k === "table") kview = "table";
  else if (k === "back") kpos--;
  else if (k === "next") kpos++;
  else return;
  render(!script);
}
addEventListener("resize", fitPad);
