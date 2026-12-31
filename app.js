const PER_DAY = 30;
const KEY = "daily-n3";
const LEVELS = ["N5", "N4", "N3", "N2", "N1"];
const $ = (id) => document.getElementById(id);

// 저장 내용
// lv[급수]: days 학습한 날 [{date, ids 그날의 단어, done 그날 학습한 단어}], status {단어: "seen" 뜻을 봄 | "known" | "again"},
// kana: 초보 과정 {on 초보 화면으로 열기, script, hangul, done 써 본 글자}
//           exam 풀고 있는 시험 {order, ans, pos}, last 마지막으로 낸 시험, scores 점수 기록
function normalize(raw) {
  let s = raw || {};
  if (s.days) s = { furigana: s.furigana, lv: { N3: { days: s.days, status: s.status } } }; // N3 전용이던 때의 기록 옮기기
  s = { level: "N3", furigana: true, ...s, lv: { ...s.lv } };
  for (const l of LEVELS) {
    const v = s.lv[l] = { days: [], status: {}, scores: [], ...s.lv[l] };
    // 날마다 30개씩 순서대로 열던 때의 기록 {date, start} 옮기기
    v.days = v.days.map((d) => {
      if (d.ids) return d;
      const ids = WORDS[l].slice(d.start, d.start + PER_DAY).map((w) => w.id);
      return { date: d.date, ids, done: ids.filter((id) => v.status[id]) };
    });
  }
  s.kana = normalizeKana(s.kana);
  return s;
}
function load() {
  try { return normalize(JSON.parse(localStorage.getItem(KEY))); } catch { return normalize(); }
}
let S = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { popup("기록을 저장하지 못했습니다", "기기의 저장 공간을 확인해 주세요.", `<div class="row"><button class="quiet">닫기</button></div>`); }
}

let L = S.lv[S.level];
let tab = "home", month = "", day = 0, pos = 0;
let open = 0; // 카드에서 보이는 것: 0 단어만 | 1 읽는 법까지 | 2 뜻과 예문까지
let queue = []; // 복습 탭에서 이번에 볼 단어
let view = "home"; // 모의고사 화면: home | quiz | check | result
let onlyWrong = true;

const words = () => WORDS[S.level];
const today = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};

/* ---------- 단어 학습 ---------- */

// 날짜가 바뀌면 그날의 30개를 정한다. 아직 학습하지 않은 단어를 앞에서부터 고르므로,
// 전날 남긴 단어가 먼저 오고 나머지를 새 단어로 채운다.
function startDay() {
  const last = L.days.at(-1);
  if (last && today() <= last.date) return false;
  const left = () => words().filter((w) => !L.status[w.id]);
  let list = left();
  if (!list.length) {
    // 모두 한 바퀴 돌았으면 "다시 볼래요"만 남기고 처음부터 다시 시작한다.
    for (const w of words()) if (L.status[w.id] !== "again") delete L.status[w.id];
    list = left();
    if (!list.length) list = words();
  }
  L.days.push({ date: today(), ids: list.slice(0, PER_DAY).map((w) => w.id), done: [] });
  save();
  goDay(L.days.length - 1);
  return true;
}
const isLast = (n) => n === L.days.length - 1;
// 지난 날에는 그날 학습한 단어만 남는다. 남긴 단어는 다음 날로 넘어갔다.
const dayWords = () => { const d = L.days[day], ids = new Set(isLast(day) ? d.ids : d.done); return words().filter((w) => ids.has(w.id)); };
const againWords = () => words().filter((w) => L.status[w.id] === "again");
function goDay(n) {
  day = n;
  const i = isLast(n) ? dayWords().findIndex((w) => !L.days[n].done.includes(w.id)) : 0;
  pos = i < 0 ? 0 : i;
  open = 0;
}

const dateText = (date) => { const [, m, d] = date.split("-"); return `${+m}월 ${+d}일`; };
const dayText = (d) => `${dateText(d.date)} (${d.done.length}개 학습)`;

function homeView() {
  const now = L.days.at(-1), n = now.done.length, all = now.ids.length;
  const before = L.days.at(-2);
  const carried = before ? now.ids.filter((id) => before.ids.includes(id) && !before.done.includes(id)).length : 0;
  const [y, m] = month.split("-").map(Number);
  head(`${y}년 ${m}월`, `오늘 ${n} / ${all} 학습`, n / all);
  const cells = Array(new Date(y, m - 1, 1).getDay()).fill("<i></i>");
  for (let i = 1; i <= new Date(y, m, 0).getDate(); i++) {
    const date = `${month}-${String(i).padStart(2, "0")}`;
    const at = L.days.findIndex((d) => d.date === date), d = L.days[at];
    const cnt = d ? d.done.length : 0, isNow = d === now;
    cells.push(`<button data-day="${at}" class="${isNow ? "now" : ""}" ${isNow || cnt ? "" : "disabled"} aria-label="${dateText(date)}${isNow ? " 오늘" : ""}${cnt ? `, ${cnt}개 학습` : ""}">${i}${cnt ? `<small class="${cnt >= d.ids.length ? "full" : ""}">${cnt}개</small>` : ""}</button>`);
  }
  const past = L.days.filter((d) => d !== now && d.done.length && d.date.startsWith(month)).reverse();
  return `
    <div class="box cal"><div class="week">${[..."일월화수목금토"].map((w) => `<span>${w}</span>`).join("")}</div><div class="days">${cells.join("")}</div></div>
    <div class="box"><h2>${dayText(now)}</h2>
      <p class="sub">${n >= all ? "오늘 단어를 모두 학습했어요." : n ? `남은 ${all - n}개는 오늘 못 하면 다음 날로 넘어갑니다.` : carried ? `지난번에 남은 단어 ${carried}개${all > carried ? `와 새 단어 ${all - carried}개` : ""}입니다.` : `오늘 공부할 단어는 ${all}개입니다.`}</p>
      <button class="big known" data-day="${L.days.length - 1}">${n >= all ? "오늘 단어 다시 보기" : n ? "이어서 공부하기" : "오늘 단어 공부하기"}</button></div>
    <div class="menu">
      <button class="wide" data-act="kana">초보 · 히라가나 가타카나</button>
      <button data-tab="list">오늘 단어 목록</button>
      <button data-tab="review">복습 <b>${againWords().length || ""}</b></button>
      <button data-tab="exam">모의고사</button>
      <button data-act="level">급수 바꾸기</button>
      <button data-act="export">기록 내보내기</button>
      <button data-act="import">기록 가져오기</button>
    </div>
    ${past.length ? `<div class="box"><h2>학습 기록</h2>${past.map((d) => `<div class="line"><span>${dayText(d)}</span><span class="sub">${d.done.length >= d.ids.length ? "모두 완료" : `${d.ids.length - d.done.length}개 넘김`}</span></div>`).join("")}</div>` : ""}`;
}

const ruby = (s) => s.replace(/([\u3400-\u9fff々]+)\[([^\]]+)\]/g, "<ruby>$1<rt>$2</rt></ruby>");
// 단어 위 후리가나. 앞뒤에 똑같이 붙은 가나(続ける의 ける)는 빼고 한자 쪽에만 단다.
function wordRuby({ word, reading }) {
  if (word === reading) return word;
  let a = 0, b = 0;
  while (a < word.length - 1 && word[a] === reading[a]) a++;
  while (b < word.length - a - 1 && b < reading.length - a - 1 && word.at(-1 - b) === reading.at(-1 - b)) b++;
  const cut = (s) => s.slice(a, s.length - b);
  return `${word.slice(0, a)}<ruby>${cut(word)}<rt>${cut(reading)}</rt></ruby>${word.slice(word.length - b)}`;
}
const plain = (s) => s.replace(/\[[^\]]+\]/g, "");

// 모든 내용을 처음부터 제자리에 두고 보이기만 바꾼다. 그래야 눌러도 상자와 글자가 움직이지 않는다.
// 뜻을 보거나 "외웠어요", "다시 볼래요"를 누른 단어를 그날 학습한 것으로 적는다.
function record(w, status) {
  if (status !== "seen" || !L.status[w.id]) L.status[w.id] = status;
  const done = L.days[day].done;
  if (tab === "card" && !done.includes(w.id)) done.push(w.id);
  save();
}
function cardView(list) {
  const w = list[pos];
  const next = open === 2 ? "단어나 예문을 누르면 소리가 나옵니다" : open || w.word === w.reading ? "눌러서 뜻과 예문 보기" : "눌러서 읽는 법 보기";
  return `
    <div class="card s${open}">
      <div class="top" data-act="word" role="button" tabindex="0"><div class="word" lang="ja">${wordRuby(w)}</div></div>
      <div class="low" data-act="${open === 2 ? "sentence" : "more"}" role="button" tabindex="0">
        <div class="meaning">${w.meaning}</div>
        <div class="sentence" lang="ja">${ruby(w.sentence)}</div>
        <div class="tr">${w.translation}</div>
        <div class="hint">${next}</div>
      </div>
    </div>
    <div class="row">
      <button class="again" data-act="again">다시 볼래요</button>
      <button class="known" data-act="known">외웠어요</button>
    </div>
    <div class="row">
      <button data-act="back" ${pos ? "" : "disabled"}>‹ 이전</button>
      <button data-act="skip" ${pos < list.length - 1 ? "" : "disabled"}>다음 ›</button>
    </div>`;
}

function listView(list) {
  return list.map((w) => {
    const st = L.status[w.id];
    return `<div class="item"><div>
      <span class="w" lang="ja">${w.word}</span>${w.word === w.reading ? "" : `<span class="r" lang="ja">${w.reading}</span>`}
      ${st ? `<span class="state ${st === "again" ? "a" : ""}">${st === "again" ? "다시 보기" : st === "known" ? "✓ 외움" : "✓ 학습"}</span>` : ""}
      <div>${w.meaning}</div>
      <div class="sentence" lang="ja">${ruby(w.sentence)}</div>
      <div class="tr">${w.translation}</div></div>
      <button class="speak" data-say="${w.id}" aria-label="${w.word} 듣기">듣기</button></div>`;
  }).join("");
}

function studyView() {
  const review = tab === "review";
  const list = review ? queue : dayWords();
  const again = againWords().length;
  const newest = isLast(day);
  const done = review ? pos : L.days[day].done.length;
  head(
    review ? "복습" : newest ? (tab === "card" ? "오늘의 단어" : "오늘 단어 목록") : "학습한 단어",
    review ? (list.length ? `${Math.min(pos + 1, list.length)} / ${list.length}` : "다시 볼 단어")
      : tab === "card" ? `${pos + 1}번째 단어 · ${done} / ${list.length} 완료` : `${done} / ${list.length} 완료`,
    list.length ? done / list.length : 0);

  if (tab === "list") return listView(list);
  if (pos < list.length) return cardView(list);
  if (review) return again
    ? `<div class="empty"><h2>복습 끝!</h2><p>아직 ${again}개가 남아 있어요.</p><div class="row"><button class="known" data-act="restart">다시 복습하기</button></div></div>`
    : `<div class="empty"><h2>복습할 단어가 없어요</h2><p>카드에서 “다시 볼래요”를 누르면<br>여기에 모입니다.</p></div>`;
  $("sub").textContent = `${done} / ${list.length} 완료`;
  if (newest && done < list.length) return `<div class="empty"><h2>${done}개를 학습했어요</h2><p>남은 ${list.length - done}개는 오늘 못 하면<br>다음 날로 넘어갑니다.</p><div class="row"><button class="known" data-act="restart">남은 단어 보기</button></div></div>`;
  return `<div class="empty"><h2>${list.length}개를 모두 봤어요</h2><p>${newest ? "내일 다음 단어가 열립니다." : "이 날의 단어를 모두 봤습니다."}</p><div class="row"><button class="quiet" data-act="restart">처음부터 다시 보기</button></div></div>`;
}

/* ---------- 소리 ---------- */

let playing = 0, held = []; // held: 재생이 끝나기 전에 브라우저가 문장을 버리지 않도록 잡아 둔다
const voices = () => ("speechSynthesis" in window ? speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-").startsWith("ja")) : []);
const MALE = /otoya|hattori|ichiro|keita/i;

function stopSound() {
  playing++;
  if ("speechSynthesis" in window && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
  const b = $("play");
  if (b) b.textContent = "▶ 다시 듣기";
}
// parts: [{who: "男" | "女" | "", text}]
function play(parts, rate = 0.9) {
  if (!("speechSynthesis" in window)) return;
  stopSound();
  const id = playing, vs = voices();
  const man = vs.find((v) => MALE.test(v.name)), woman = vs.find((v) => !MALE.test(v.name)) || vs[0];
  held = parts.map(({ who, text }) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP";
    u.rate = rate;
    const v = who === "男" && man ? man : woman;
    if (v) u.voice = v;
    u.pitch = who === "男" ? (man ? 1 : 0.6) : who === "女" ? 1.2 : 1;
    return u;
  });
  const end = () => { if (id === playing && $("play")) $("play").textContent = "▶ 다시 듣기"; };
  held.at(-1).onend = end;
  held.forEach((u) => { u.onerror = end; speechSynthesis.speak(u); });
  if ($("play")) $("play").textContent = "■ 멈추기";
}
const speak = (text) => play([{ who: "", text }]);

/* ---------- 모의고사 ---------- */

const RATE = { N5: 0.8, N4: 0.85, N3: 0.92, N2: 1, N1: 1.05 };
const exam = () => EXAMS[S.level];
const part = (s) => { const m = /^([男女]):(.*)$/.exec(s); return m ? { who: m[1], text: m[2] } : { who: "", text: s }; };

function shuffled(n) {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function newExam() {
  L.exam = { order: exam().map((q) => shuffled(q.opts.length)), ans: exam().map(() => null), pos: 0 };
  save();
}
function script(q, order) {
  const out = [];
  if (q.intro) out.push(part(q.intro));
  if (q.type !== "gaiyo") out.push(part(q.q));
  out.push(...q.dialog.map(part));
  if (q.type === "kadai" || q.type === "point" || q.type === "gaiyo") out.push(part(q.q));
  if (SPOKEN.has(q.type)) {
    const who = part(q.q).who;
    order.forEach((o, i) => out.push({ who: q.type === "sokuji" ? (who === "男" ? "女" : "男") : "", text: `${i + 1}番。${q.opts[o]}` }));
  }
  return out;
}
const mark = (s) => s.replace(/\{(.+?)\}/g, "<u>$1</u>").replace(/／/g, "<br>");
const num = (n) => String(Math.round(n * 10) / 10);

// 정답 보기는 항상 원래 순서의 0번
function grade(ex) {
  const r = { lang: 0, listen: 0, types: {} };
  exam().forEach((q, i) => {
    const ok = ex.ans[i] === 0;
    const t = (r.types[q.type] ||= { ok: 0, all: 0 });
    t.all++;
    if (ok) { t.ok++; r[q.part]++; }
  });
  return { ...r, langPt: r.lang * POINTS, listenPt: r.listen * POINTS, total: (r.lang + r.listen) * POINTS };
}

function examHome() {
  head("모의고사", "40문제 · 100점 만점", 0);
  const cnt = (p) => exam().filter((q) => q.part === p).length;
  const best = Math.max(...L.scores.map((s) => s.total));
  const answered = L.exam ? L.exam.ans.filter((a) => a !== null).length : 0;
  return `
    <div class="box">
      <div class="line" style="border:0"><span><b>1. 언어지식·독해</b><br><span class="sub">문자·어휘, 문법, 독해</span></span><span>${cnt("lang")}문제 · ${num(cnt("lang") * POINTS)}점</span></div>
      <div class="line"><span><b>2. 청해</b><br><span class="sub">대화와 짧은 말 듣기</span></span><span>${cnt("listen")}문제 · ${num(cnt("listen") * POINTS)}점</span></div>
      ${L.exam ? `<button class="big known" data-ex="resume">이어서 풀기 (${answered} / ${exam().length})</button><button class="big quiet" data-ex="start">처음부터 새로 풀기</button>`
        : `<button class="big known" data-ex="start">시험 시작</button>`}
    </div>
    ${voices().length || !("speechSynthesis" in window) || !speechSynthesis.getVoices().length ? "" : `<div class="box sub">이 기기에서 일본어 음성을 찾지 못했습니다. 청해 소리가 나오지 않을 수 있습니다.</div>`}
    ${L.scores.length ? `<div class="box"><h2>내 점수</h2><p class="sub">최고 ${num(best)}점</p>
      ${L.scores.slice(-5).reverse().map((s) => `<div class="line"><span>${s.date}</span><span>언어·독해 ${num(s.lang)} + 청해 ${num(s.listen)} = <b>${num(s.total)}점</b></span></div>`).join("")}
      <button class="big quiet" data-ex="last">마지막 시험 해설 보기</button></div>` : ""}
    <p class="sub">실제 시험의 문제 유형에 맞춰 새로 만든 연습 문제입니다. 실제 JLPT와는 문제 수와 점수 계산 방식이 다릅니다.</p>`;
}

function quizView() {
  const ex = L.exam, i = ex.pos, q = exam()[i], order = ex.order[i];
  const first = exam().findIndex((x) => x.part === q.part);
  const total = exam().filter((x) => x.part === q.part).length;
  head(q.part === "lang" ? "언어지식·독해" : "청해", `${i - first + 1} / ${total}`, (i + 1) / exam().length);
  const hideText = SPOKEN.has(q.type);
  return `
    <div class="kind">${TYPES[q.type][0]}</div>
    <div class="sub">${TYPES[q.type][1]}</div>
    ${q.passage ? `<div class="passage" lang="ja">${mark(q.passage)}</div>` : ""}
    ${q.part === "listen" ? `<button class="big quiet" id="play" data-ex="play">▶ 듣기</button><div style="height:14px"></div>` : `<div class="q" lang="ja">${mark(q.q)}</div>`}
    ${order.map((o, n) => `<button class="opt ${ex.ans[i] === o ? "sel" : ""}" data-opt="${o}" aria-pressed="${ex.ans[i] === o}"><b>${n + 1}</b><span lang="ja">${hideText ? "" : q.opts[o]}</span></button>`).join("")}
    <div class="row">
      <button data-ex="back" ${i ? "" : "disabled"}>‹ 이전</button>
      <button class="known" data-ex="fwd">${i === exam().length - 1 ? "답안 확인" : "다음 ›"}</button>
    </div>`;
}

function checkView() {
  const ex = L.exam, left = ex.ans.filter((a) => a === null).length;
  head("답안 확인", left ? `안 푼 문제 ${left}개` : "모두 풀었습니다", 1);
  const grid = (p) => { let n = 0; return `<div class="grid">${exam().map((q, i) => q.part === p ? `<button data-go="${i}" class="${ex.ans[i] === null ? "" : "sel"}" aria-label="${n + 1}번 ${ex.ans[i] === null ? "안 풂" : "풀었음"}">${++n}</button>` : "").join("")}</div>`; };
  return `<b>1. 언어지식·독해</b>${grid("lang")}<b>2. 청해</b>${grid("listen")}
    <p class="sub">${left ? "안 푼 문제는 틀린 것으로 채점됩니다. 번호를 누르면 그 문제로 갑니다." : "번호를 누르면 답을 바꿀 수 있습니다."}</p>
    <button class="big known" data-ex="submit">제출하고 채점하기</button>`;
}

function resultView() {
  const ex = L.last, r = grade(ex);
  head("시험 결과", L.scores.at(-1)?.date || "", r.total / 100);
  const items = exam().map((q, i) => {
    const ok = ex.ans[i] === 0;
    if (onlyWrong && ok) return "";
    const n = i - exam().findIndex((x) => x.part === q.part) + 1;
    const listen = q.part === "listen";
    return `<div class="res">
      <div class="${ok ? "ok" : "ng"}">${ok ? "○" : "✕"} ${listen ? "청해" : "언어·독해"} ${n}번 · ${TYPES[q.type][0]}</div>
      ${q.passage ? `<details><summary>지문 보기</summary><div class="passage" lang="ja">${mark(q.passage)}</div></details>` : ""}
      <div class="q" lang="ja">${mark(part(q.q).text)}</div>
      <ul lang="ja">${ex.order[i].map((o, k) => `<li class="${o === 0 ? "ok" : o === ex.ans[i] ? "ng" : ""}">${k + 1}. ${q.opts[o]}${o === 0 ? ` <span class="tag">← 정답</span>` : o === ex.ans[i] ? ` <span class="tag">← 내 답</span>` : ""}</li>`).join("")}</ul>
      ${ex.ans[i] === null ? `<div class="sub">답을 고르지 않았습니다.</div>` : ""}
      ${listen && q.dialog.length ? `<details><summary>대본 보기</summary><div class="passage" lang="ja">${q.dialog.join("<br>")}</div></details>` : ""}
      <div class="why">${q.why}</div>
      ${listen ? `<div class="row"><button class="quiet" data-replay="${i}">다시 듣기</button></div>` : ""}</div>`;
  }).join("");
  return `
    <div class="box" style="text-align:center"><div class="score">${num(r.total)}<span style="font-size:22px"> / 100점</span></div>
      <div class="line"><span>언어지식·독해</span><span>${r.lang} / 20문제 · <b>${num(r.langPt)}점</b></span></div>
      <div class="line"><span>청해</span><span>${r.listen} / 20문제 · <b>${num(r.listenPt)}점</b></span></div>
    </div>
    <div class="box"><h2>유형별 정답</h2>${Object.entries(r.types).map(([t, v]) => `<div class="line"><span>${TYPES[t][0]}</span><span>${v.ok} / ${v.all}</span></div>`).join("")}</div>
    <div class="row" style="margin:0 0 6px"><button class="${onlyWrong ? "known" : "quiet"}" data-ex="wrong">틀린 문제</button><button class="${onlyWrong ? "quiet" : "known"}" data-ex="all">전체 해설</button></div>
    ${items || `<p class="empty" style="padding:24px 0">틀린 문제가 없습니다.</p>`}
    <button class="big quiet" data-ex="home">모의고사 첫 화면으로</button>`;
}

function examClick(e) {
  const go = e.target.closest("[data-go]"), opt = e.target.closest("[data-opt]"), re = e.target.closest("[data-replay]");
  const act = e.target.closest("[data-ex]")?.dataset.ex;
  const ex = L.exam;
  if (re) { const i = +re.dataset.replay; return play(script(exam()[i], L.last.order[i]), RATE[S.level]); }
  if (opt) { ex.ans[ex.pos] = +opt.dataset.opt; save(); return render(false); }
  if (act === "play") {
    if ($("play").textContent.startsWith("■")) return stopSound();
    return play(script(exam()[ex.pos], ex.order[ex.pos]), RATE[S.level]);
  }
  if (go) { ex.pos = +go.dataset.go; view = "quiz"; }
  else if (act === "start") { newExam(); view = "quiz"; }
  else if (act === "resume") view = "quiz";
  else if (act === "back") ex.pos--;
  else if (act === "fwd") { if (ex.pos === exam().length - 1) view = "check"; else ex.pos++; }
  else if (act === "submit") {
    const r = grade(ex);
    L.last = { order: ex.order, ans: ex.ans };
    L.scores = [...L.scores, { date: today(), lang: r.langPt, listen: r.listenPt, total: r.total }].slice(-50);
    delete L.exam;
    onlyWrong = true;
    view = "result";
  }
  else if (act === "last") { onlyWrong = true; view = "result"; }
  else if (act === "wrong" || act === "all") onlyWrong = act === "wrong";
  else if (act === "home") view = "home";
  else return;
  stopSound();
  save();
  render(act !== "wrong" && act !== "all");
}

/* ---------- 화면 ---------- */

function head(title, sub, ratio) {
  $("title").textContent = title;
  $("sub").textContent = sub;
  $("bar").style.width = ratio * 100 + "%";
}

function render(scrollTop = true) {
  const home = tab === "home";
  const kana = tab === "kana";
  $("level").textContent = kana ? "초보" : S.level;
  $("close").hidden = home;
  $("prev").hidden = $("next").hidden = !home;
  // 후리가나 버튼은 바뀔 글자가 보일 때만 내놓는다
  const card = tab === "card" || tab === "review";
  $("furi").hidden = home || tab === "exam" || (kana && kview !== "table" && kview !== "write");
  $("furi").textContent = kana ? "한글" : "ふりがな";
  $("furi").lang = kana ? "ko" : "ja";
  $("furi").style.visibility = card && open < 2 ? "hidden" : "";
  const on = kana ? S.kana.hangul : S.furigana;
  $("furi").classList.toggle("on", on);
  $("furi").setAttribute("aria-pressed", on);
  document.body.classList.toggle("nofuri", !S.furigana);
  const top = $("main").scrollTop;
  $("main").innerHTML = tab === "home" ? homeView() : kana ? kanaView() : tab === "exam" ? { home: examHome, quiz: quizView, check: checkView, result: resultView }[view]() : studyView();
  $("main").scrollTop = scrollTop ? 0 : top;
  if (kana && kview === "write") startPad();
}

function setTab(t) {
  stopSound();
  $("pop").close();
  tab = t;
  if (t === "review") { queue = againWords(); pos = 0; open = 0; }
  else if (t === "exam") view = "home";
  else if (t === "kana") kview = "table";
  else if (t === "home") { month = today().slice(0, 7); goDay(L.days.length - 1); }
  else goDay(day);
  render();
}
function setLevel(l) {
  S.level = l;
  L = S.lv[l];
  if (!startDay()) goDay(L.days.length - 1);
  save();
  setTab("home");
}

// 초보 화면을 드나든다. 초보 화면에서 앱을 닫으면 다음에도 초보 화면으로 연다.
function goKana(on) {
  S.kana.on = on;
  save();
  setTab(on ? "kana" : "home");
}

/* ---------- 팝업 ---------- */

function popup(title, text, buttons) {
  stopSound();
  $("pop").innerHTML = `<div><h2>${title}</h2><p>${text}</p>${buttons}</div>`;
  $("pop").showModal();
}
// 뒤로가기는 항상 확인을 받는다. 시험 안에서는 모의고사 첫 화면으로, 그 밖에는 달력으로 간다.
function askLeave() {
  const inExam = tab === "exam" && view !== "home";
  const [title, text] = view === "result" && inExam ? ["시험 결과를 닫을까요?", "결과는 모의고사 화면에서 다시 볼 수 있습니다."]
    : inExam ? ["시험을 멈출까요?", "고른 답은 저장됩니다. 나중에 이어서 풀 수 있습니다."]
    : tab === "kana" && kview !== "table" ? ["글자표로 돌아갈까요?", kview === "quiz" ? "지금 푸는 퀴즈는 저장되지 않습니다." : "잘 쓴 글자는 저장되어 있습니다."]
    : tab === "card" && L.days[day].done.length < L.days[day].ids.length ? ["공부를 멈출까요?", `오늘 ${L.days[day].done.length}개를 학습했습니다. 기록은 저장됩니다.`]
    : ["달력으로 돌아갈까요?", "지금까지의 기록은 저장됩니다."];
  popup(title, text, `<div class="row"><button class="quiet">계속하기</button><button class="known" data-leave>나가기</button></div>`);
}
const askLevel = () => popup("급수 바꾸기", "학습 기록은 급수마다 따로 저장됩니다.",
  `<div class="levels"><button class="quiet wide" data-kana>초보 (히라가나 · 가타카나)</button>${LEVELS.map((l) => `<button data-level="${l}" class="${l === S.level ? "known" : "quiet"}" aria-pressed="${l === S.level}">${l}</button>`).join("")}</div><div class="row"><button class="quiet">닫기</button></div>`);

/* ---------- 기록 보관 ---------- */

const notice = (title, text) => popup(title, text, `<div class="row"><button class="known">확인</button></div>`);
async function exportFile() {
  const file = new File([JSON.stringify(S)], `JLPT-기록-${today()}.txt`, { type: "text/plain" });
  if (navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); }
    catch (e) { if (e.name === "AbortError") return; } // 사용자가 공유 창을 닫음
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
// 지금 기록을 지우지 않고 파일의 기록을 더한다. 같은 단어의 표시가 다르면 지금 것을 남긴다.
function merge(from) {
  S.kana.done = [...new Set([...S.kana.done, ...from.kana.done])];
  const isDate = (x) => /^\d{4}-\d\d-\d\d$/.test(x.date);
  for (const l of LEVELS) {
    const a = S.lv[l], b = from.lv[l], days = new Map(a.days.map((d) => [d.date, d]));
    for (const d of b.days.filter(isDate)) {
      const now = days.get(d.date);
      if (!now) { days.set(d.date, d); continue; }
      const done = [...new Set([...now.done, ...d.done])];
      days.set(d.date, { date: d.date, done, ids: [...new Set([...done, ...now.ids])].slice(0, Math.max(PER_DAY, done.length)) });
    }
    a.days = [...days.values()].sort((x, y) => (x.date < y.date ? -1 : 1));
    a.status = { ...b.status, ...a.status };
    const seen = new Set(a.scores.map((x) => JSON.stringify(x)));
    const scores = b.scores.filter(isDate).map((x) => ({ date: x.date, lang: +x.lang, listen: +x.listen, total: +x.total }));
    a.scores = [...a.scores, ...scores.filter((x) => !seen.has(JSON.stringify(x)))].sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0)).slice(-50);
    a.last ||= b.last;
    a.exam ||= b.exam;
  }
}
$("file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const raw = JSON.parse(await file.text());
    if (!raw?.lv && !raw?.days) throw 0;
    const from = normalize(raw);
    merge(from);
  } catch {
    S = load(); // 더하다 만 내용은 버린다
    L = S.lv[S.level];
    return notice("기록 파일이 아닙니다", "“기록 내보내기”로 저장한 파일을 골라 주세요.");
  }
  save();
  startDay();
  setTab("home");
  notice("기록을 가져왔습니다", "지금 있던 기록에 파일의 기록을 더했습니다.");
});
// 다른 창에서 바뀐 기록을 받는다. 그러지 않으면 이 창이 옛 기록으로 덮어쓴다.
addEventListener("storage", (e) => {
  if (e.key !== KEY || !e.newValue) return;
  const level = S.level;
  S = load();
  S.level = level;
  L = S.lv[level];
  startDay();
  setTab(tab === "kana" ? "kana" : "home");
});

$("pop").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b && e.target !== $("pop")) return; // 바깥을 누르면 그대로 닫힌다
  $("pop").close();
  if (b?.dataset.level) setLevel(b.dataset.level);
  else if (b && "kana" in b.dataset) goKana(true);
  else if (b && "leave" in b.dataset && tab === "kana") goKana(kview !== "table");
  else if (b && "leave" in b.dataset) setTab(tab === "exam" && view !== "home" ? "exam" : "home");
});
$("close").addEventListener("click", askLeave);

$("main").addEventListener("click", (e) => {
  if (tab === "exam") return examClick(e);
  if (tab === "kana") return kanaClick(e);
  const to = e.target.closest("[data-tab]");
  if (to) return setTab(to.dataset.tab);
  const cell = e.target.closest("[data-day]");
  if (cell) { goDay(+cell.dataset.day); tab = isLast(day) ? "card" : "list"; return render(); }
  const say = e.target.closest("[data-say]");
  if (say) return speak(words().find((w) => w.id === say.dataset.say).reading);
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!act) return;
  if (act === "level") return askLevel();
  if (act === "kana") return goKana(true);
  if (act === "export") return exportFile();
  if (act === "import") return $("file").click();
  const w = (tab === "review" ? queue : dayWords())[pos];
  if (act === "sentence") return speak(plain(w.sentence));
  if (act === "word") { speak(w.reading); open ||= 1; }
  else if (act === "more") {
    open = open || w.word === w.reading ? 2 : 1;
    if (open === 2) record(w, "seen");
  }
  else {
    stopSound();
    if (act === "again" || act === "known") {
      record(w, act);
    }
    if (act === "restart") { if (tab === "review") { queue = againWords(); pos = 0; } else goDay(day); }
    else pos += act === "back" ? -1 : 1;
    open = 0;
  }
  render();
});
$("main").addEventListener("keydown", (e) => {
  if (e.target.matches("[role=button]") && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.target.click(); }
});
function step(n) {
  const [y, m] = month.split("-").map(Number), d = new Date(y, m - 1 + n, 1);
  month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  render();
}
$("prev").addEventListener("click", () => step(-1));
$("next").addEventListener("click", () => step(1));
$("furi").addEventListener("click", () => {
  if (tab === "kana") { S.kana.hangul = !S.kana.hangul; save(); document.body.classList.toggle("nohangul", !S.kana.hangul); $("furi").classList.toggle("on", S.kana.hangul); $("furi").setAttribute("aria-pressed", S.kana.hangul); return; } // 쓰던 글씨를 지우지 않는다
  S.furigana = !S.furigana;
  save();
  render(false);
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopSound();
  else if (startDay() && tab !== "exam" && tab !== "kana") setTab("home"); // 시험을 푸는 중이면 화면을 바꾸지 않는다
});

const endSplash = () => $("splash").remove();
$("splash").onclick = $("splash").onanimationend = endSplash;
save(); // 옛 형식에서 옮긴 기록을 바로 저장한다
voices(); // 일부 브라우저는 처음 부를 때부터 음성 목록을 준비한다
startDay();
setTab(S.kana.on ? "kana" : "home");
if (sessionStorage.getItem("updated")) { sessionStorage.removeItem("updated"); endSplash(); } // 새 버전으로 다시 연 때는 표지를 건너뛴다

// 새 버전을 받으면 스스로 다시 연다. 이미 쓰는 중이면 앱을 나갔다 돌아올 때 바꾸고, 시험을 푸는 중이면 미룬다.
if ("serviceWorker" in navigator) {
  const sw = navigator.serviceWorker;
  let old = sw.controller, used = false, ready = false;
  const update = () => { sessionStorage.setItem("updated", 1); location.reload(); };
  document.addEventListener("click", () => { used = true; }, { capture: true, once: true });
  sw.addEventListener("controllerchange", () => {
    if (!old) old = true; // 처음 설치한 때
    else if (used) ready = true;
    else update();
  });
  sw.register("sw.js").then((reg) => document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    if (!ready) reg.update().catch(() => {});
    else if ((tab !== "exam" || view === "home") && (tab !== "kana" || kview === "table")) update();
  })).catch(() => {});
}
navigator.storage?.persist?.();
