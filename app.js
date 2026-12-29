const PER_DAY = 30;
const KEY = "daily-n3";
const LEVELS = ["N5", "N4", "N3", "N2", "N1"];
const $ = (id) => document.getElementById(id);

// 저장 내용
// lv[급수]: days 학습한 날 [{date, ids 그날의 단어, done 그날 학습한 단어}], status {단어: "known" | "again"},
//           exam 풀고 있는 시험 {order, ans, pos}, last 마지막으로 낸 시험, scores 점수 기록
let S = {};
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
if (S.days) S = { furigana: S.furigana, lv: { N3: { days: S.days, status: S.status } } }; // N3 전용이던 때의 기록 옮기기
S = { level: "N3", furigana: true, lv: {}, ...S };
for (const l of LEVELS) {
  const v = S.lv[l] = { days: [], status: {}, scores: [], ...S.lv[l] };
  // 날마다 30개씩 순서대로 열던 때의 기록 {date, start} 옮기기
  v.days = v.days.map((d) => {
    if (d.ids) return d;
    const ids = WORDS[l].slice(d.start, d.start + PER_DAY).map((w) => w.id);
    return { date: d.date, ids, done: ids.filter((id) => v.status[id]) };
  });
}
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

let L = S.lv[S.level];
let tab = "home", month = "", day = 0, pos = 0, open = false;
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
    // 모두 한 바퀴 돌았으면 "외웠어요" 표시를 지우고 처음부터 다시 시작한다.
    for (const w of words()) if (L.status[w.id] === "known") delete L.status[w.id];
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
// 학습한 날만 앞뒤로 넘긴다. 없으면 -1
function nearDay(step) {
  let n = day + step;
  while (L.days[n] && !isLast(n) && !L.days[n].done.length) n += step;
  return L.days[n] ? n : -1;
}

function goDay(n) {
  day = n;
  const i = isLast(n) ? dayWords().findIndex((w) => !L.days[n].done.includes(w.id)) : 0;
  pos = i < 0 ? 0 : i;
  open = false;
}

const dateText = (date) => { const [, m, d] = date.split("-"); return `${+m}월 ${+d}일`; };
const dayText = (d) => `${dateText(d.date)} (${d.done.length}개 학습)`;

function homeView() {
  const now = L.days.at(-1), n = now.done.length, all = now.ids.length;
  const before = L.days.at(-2);
  const carried = before ? now.ids.filter((id) => before.ids.includes(id) && !before.done.includes(id)).length : 0;
  const [y, m] = month.split("-").map(Number);
  head(`${y}년 ${m}월`, `${S.level} · 오늘 ${n} / ${all} 학습`, n / all);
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

function cardView(list) {
  const w = list[pos];
  const reading = S.furigana || w.word === w.reading ? "" : `<div class="reading" lang="ja">${w.reading}</div>`;
  return `
    <div class="card" data-act="flip" role="button" tabindex="0">
      <div class="word" lang="ja">${wordRuby(w)}</div>
      ${open ? `${reading}<div class="meaning">${w.meaning}</div>` : ""}
      <div class="sentence" lang="ja">${ruby(w.sentence)}</div>
      <div class="${open ? "tr" : "hint"}">${open ? w.translation : "눌러서 뜻 보기"}</div>
    </div>
    <div class="row">
      <button class="quiet" data-act="say-word">단어 듣기</button>
      <button class="quiet" data-act="say-sentence">예문 듣기</button>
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
      ${st ? `<span class="state ${st === "again" ? "a" : ""}">${st === "again" ? "다시 보기" : "✓ 외움"}</span>` : ""}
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
    review ? `${S.level} 복습` : `${dateText(L.days[day].date)}${newest ? " · 오늘" : ""}`,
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
  head(`${S.level} 모의고사`, "40문제 · 100점 만점", 0);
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
  head(q.part === "lang" ? "언어지식·독해" : "청해", `${S.level} · ${i - first + 1} / ${total}`, (i + 1) / exam().length);
  const hideText = SPOKEN.has(q.type);
  return `
    <button class="quit" data-ex="home">나가기</button>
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
  head(`${S.level} 시험 결과`, L.scores.at(-1)?.date || "", r.total / 100);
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
  const studying = tab === "card" || tab === "list" || tab === "home";
  $("levels").hidden = tab === "exam" && view !== "home";
  document.querySelectorAll("[data-level]").forEach((b) => { b.classList.toggle("on", b.dataset.level === S.level); b.setAttribute("aria-pressed", b.dataset.level === S.level); });
  $("furi").hidden = tab === "exam" || tab === "home";
  $("furi").classList.toggle("on", S.furigana);
  $("furi").setAttribute("aria-pressed", S.furigana);
  document.body.classList.toggle("nofuri", !S.furigana);
  $("prev").style.visibility = $("next").style.visibility = studying ? "visible" : "hidden";
  $("prev").disabled = tab !== "home" && nearDay(-1) < 0;
  $("next").disabled = tab !== "home" && nearDay(1) < 0;
  $("prev").setAttribute("aria-label", tab === "home" ? "이전 달" : "이전 날");
  $("next").setAttribute("aria-label", tab === "home" ? "다음 달" : "다음 날");
  $("badge").textContent = againWords().length || "";
  document.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  const top = $("main").scrollTop;
  $("main").innerHTML = tab === "home" ? homeView() : tab === "exam" ? { home: examHome, quiz: quizView, check: checkView, result: resultView }[view]() : studyView();
  $("main").scrollTop = scrollTop ? 0 : top;
}

function setTab(t) {
  stopSound();
  tab = t;
  if (t === "review") { queue = againWords(); pos = 0; open = false; }
  else if (t === "exam") view = "home";
  else if (t === "home") { month = today().slice(0, 7); goDay(L.days.length - 1); }
  else goDay(day);
  render();
}
function setLevel(l) {
  S.level = l;
  L = S.lv[l];
  if (!startDay()) goDay(L.days.length - 1);
  save();
  setTab(tab);
}

$("main").addEventListener("click", (e) => {
  if (tab === "exam") return examClick(e);
  const cell = e.target.closest("[data-day]");
  if (cell) { goDay(+cell.dataset.day); tab = isLast(day) ? "card" : "list"; return render(); }
  const say = e.target.closest("[data-say]");
  if (say) return speak(words().find((w) => w.id === say.dataset.say).reading);
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!act) return;
  const w = (tab === "review" ? queue : dayWords())[pos];
  if (act === "say-word") return speak(w.reading);
  if (act === "say-sentence") return speak(plain(w.sentence));
  if (act === "flip") open = !open;
  else {
    if (act === "again" || act === "known") {
      L.status[w.id] = act;
      const done = L.days[day].done;
      if (tab === "card" && !done.includes(w.id)) done.push(w.id);
      save();
    }
    if (act === "restart") { if (tab === "review") { queue = againWords(); pos = 0; } else goDay(day); }
    else pos += act === "back" ? -1 : 1;
    open = false;
  }
  render();
});
$("main").addEventListener("keydown", (e) => {
  if (e.target.dataset.act === "flip" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.target.click(); }
});
document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
document.querySelectorAll("[data-level]").forEach((b) => b.addEventListener("click", () => setLevel(b.dataset.level)));
function step(n) {
  if (tab === "home") { const [y, m] = month.split("-").map(Number), d = new Date(y, m - 1 + n, 1); month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; }
  else goDay(nearDay(n));
  render();
}
$("prev").addEventListener("click", () => step(-1));
$("next").addEventListener("click", () => step(1));
$("furi").addEventListener("click", () => { S.furigana = !S.furigana; save(); render(false); });

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopSound();
  else if (startDay() && tab !== "exam") setTab("home"); // 시험을 푸는 중이면 화면을 바꾸지 않는다
});

const endSplash = () => $("splash").remove();
$("splash").onclick = $("splash").onanimationend = endSplash;
voices(); // 일부 브라우저는 처음 부를 때부터 음성 목록을 준비한다
startDay();
setTab("home");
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
    else if (tab !== "exam" || view === "home") update();
  })).catch(() => {});
}
navigator.storage?.persist?.();
