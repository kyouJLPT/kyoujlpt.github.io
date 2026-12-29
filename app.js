const PER_DAY = 30;
const KEY = "daily-n3";
const $ = (id) => document.getElementById(id);
const byId = new Map(WORDS.map((w) => [w.id, w]));

// days: 학습한 날 [{date, start}], status: {단어: "known" | "again"}
let S = { days: [], status: {}, furigana: true };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

let tab = "card", day = 0, pos = 0, open = false;
let queue = []; // 복습 탭에서 이번에 볼 단어

const today = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};

// 날짜가 바뀌면 다음 30개를 연다. 앱을 열지 않은 날은 건너뛰지 않는다.
function startDay() {
  const last = S.days.at(-1);
  if (last && today() <= last.date) return false;
  const start = last && last.start + PER_DAY < WORDS.length ? last.start + PER_DAY : 0;
  // 단어를 한 바퀴 돌아 다시 나온 날은 "외웠어요" 표시를 지우고 새로 시작한다.
  if (S.days.some((d) => d.start === start)) {
    for (const w of WORDS.slice(start, start + PER_DAY)) if (S.status[w.id] === "known") delete S.status[w.id];
  }
  S.days.push({ date: today(), start });
  save();
  goDay(S.days.length - 1);
  return true;
}
const dayWords = () => WORDS.slice(S.days[day].start, S.days[day].start + PER_DAY);
const againWords = () => WORDS.filter((w) => S.status[w.id] === "again");

function goDay(n) {
  day = n;
  const i = dayWords().findIndex((w) => !S.status[w.id]);
  pos = i < 0 ? 0 : i;
  open = false;
}

const ruby = (s) => s.replace(/([\u3400-\u9fff々]+)\[([^\]]+)\]/g, "<ruby>$1<rt>$2</rt></ruby>");
const plain = (s) => s.replace(/\[[^\]]+\]/g, "");

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ja-JP";
  u.rate = 0.9;
  const v = speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-") === "ja-JP");
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

function cardView(words) {
  const w = words[pos];
  const reading = w.word === w.reading ? "" : `<div class="reading" lang="ja">${w.reading}</div>`;
  return `
    <div class="card" data-act="flip" role="button" tabindex="0">
      <div class="word" lang="ja">${w.word}</div>
      ${open ? `${reading}<div class="meaning">${w.meaning}</div>` : ""}
      <div class="sentence" lang="ja">${open ? ruby(w.sentence) : plain(w.sentence)}</div>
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
      <button data-act="skip" ${pos < words.length - 1 ? "" : "disabled"}>다음 ›</button>
    </div>`;
}

function listView(words) {
  return words.map((w) => {
    const st = S.status[w.id];
    return `<div class="item"><div>
      <span class="w" lang="ja">${w.word}</span>${w.word === w.reading ? "" : `<span class="r" lang="ja">${w.reading}</span>`}
      ${st ? `<span class="state ${st === "again" ? "a" : ""}">${st === "again" ? "다시 보기" : "✓ 외움"}</span>` : ""}
      <div>${w.meaning}</div>
      <div class="sentence" lang="ja">${ruby(w.sentence)}</div>
      <div class="tr">${w.translation}</div></div>
      <button class="speak" data-say="${w.id}" aria-label="${w.word} 듣기">듣기</button></div>`;
  }).join("");
}

function render(scrollTop = true) {
  const review = tab === "review";
  const words = review ? queue : dayWords();
  const again = againWords().length;
  const done = review ? pos : words.filter((w) => S.status[w.id]).length;

  $("title").textContent = review ? "복습" : `${day + 1}일차${day === S.days.length - 1 ? " · 오늘" : ""}`;
  $("sub").textContent = review
    ? (words.length ? `${Math.min(pos + 1, words.length)} / ${words.length}` : "다시 볼 단어")
    : tab === "card" ? `${Math.min(pos + 1, words.length)}번째 단어 · ${done} / ${words.length} 완료` : `${done} / ${words.length} 완료`;
  $("bar").style.width = (words.length ? (done / words.length) * 100 : 0) + "%";
  $("prev").style.visibility = $("next").style.visibility = review ? "hidden" : "visible";
  $("prev").disabled = day === 0;
  $("next").disabled = day === S.days.length - 1;
  $("badge").textContent = again || "";
  document.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  $("furi").classList.toggle("on", S.furigana);
  $("furi").setAttribute("aria-pressed", S.furigana);
  document.body.classList.toggle("nofuri", !S.furigana);

  let html;
  if (tab === "list") html = listView(words);
  else if (pos < words.length) html = cardView(words);
  else if (review) html = again
    ? `<div class="empty"><h2>복습 끝!</h2><p>아직 ${again}개가 남아 있어요.</p><div class="row"><button class="known" data-act="restart">다시 복습하기</button></div></div>`
    : `<div class="empty"><h2>복습할 단어가 없어요</h2><p>카드에서 “다시 볼래요”를 누르면<br>여기에 모입니다.</p></div>`;
  else html = `<div class="empty"><h2>${words.length}개를 모두 봤어요</h2><p>${day === S.days.length - 1 ? "내일 새 단어가 열립니다." : "이 날의 단어를 모두 봤습니다."}</p><div class="row"><button class="quiet" data-act="restart">처음부터 다시 보기</button></div></div>`;
  $("main").innerHTML = html;
  if (scrollTop) $("main").scrollTop = 0;
}

function setTab(t) {
  tab = t;
  if (t === "review") { queue = againWords(); pos = 0; open = false; }
  else if (t === "card") goDay(day);
  render();
}

$("main").addEventListener("click", (e) => {
  const say = e.target.closest("[data-say]");
  if (say) return speak(byId.get(say.dataset.say).reading);
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!act) return;
  const w = (tab === "review" ? queue : dayWords())[pos];
  if (act === "say-word") return speak(w.reading);
  if (act === "say-sentence") return speak(plain(w.sentence));
  if (act === "flip") open = !open;
  else {
    if (act === "again" || act === "known") { S.status[w.id] = act; save(); }
    if (act === "restart") { if (tab === "review") queue = againWords(); pos = 0; }
    else pos += act === "back" ? -1 : 1;
    open = false;
  }
  render();
});
$("main").addEventListener("keydown", (e) => {
  if (e.target.dataset.act === "flip" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.target.click(); }
});
document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
$("prev").addEventListener("click", () => { goDay(day - 1); render(); });
$("next").addEventListener("click", () => { goDay(day + 1); render(); });
$("furi").addEventListener("click", () => { S.furigana = !S.furigana; save(); render(false); });

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && startDay()) { tab = "card"; render(); }
});

if (!startDay()) goDay(S.days.length - 1);
render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
navigator.storage?.persist?.();
