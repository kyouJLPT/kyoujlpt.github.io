// 모의고사 문제 읽기. 보기는 첫 번째가 정답이며, 시험을 시작할 때마다 순서를 섞는다.
// 언어지식·독해: 유형|문제|정답|오답...|해설      (P|지문 은 바로 아래 dokkai 문제에 붙는다. ／ 는 줄바꿈)
// 청해:          유형|상황|질문|대화(男:/女:, / 로 구분)|정답|오답...|해설
const POINTS = 2.5; // 40문제 × 2.5점 = 100점
const TYPES = {
  kanji: ["한자 읽기", "밑줄 친 말의 읽는 법을 고르세요."],
  hyoki: ["한자 표기", "밑줄 친 말을 한자로 쓴 것을 고르세요."],
  goi: ["문맥 규정", "빈칸에 들어갈 가장 알맞은 말을 고르세요."],
  iikae: ["유의 표현", "밑줄 친 말과 뜻이 가장 가까운 것을 고르세요."],
  bunpo: ["문법 형식", "빈칸에 들어갈 가장 알맞은 말을 고르세요."],
  narabe: ["문장 배열", "문장을 완성할 때 ★ 자리에 들어갈 말을 고르세요."],
  dokkai: ["독해", "글을 읽고 질문에 답하세요."],
  kadai: ["과제 이해", "질문을 먼저 듣고, 대화를 들은 뒤 답을 고르세요."],
  point: ["포인트 이해", "질문을 먼저 듣고, 대화를 들은 뒤 답을 고르세요."],
  gaiyo: ["개요 이해", "이야기를 끝까지 들은 뒤, 질문과 보기를 듣고 고르세요."],
  hatsuwa: ["발화 표현", "상황을 듣고, 알맞은 말을 고르세요."],
  sokuji: ["즉시 응답", "짧은 말을 듣고, 알맞은 대답을 고르세요."],
};
const SPOKEN = new Set(["gaiyo", "hatsuwa", "sokuji"]); // 보기를 음성으로만 들려주는 유형

const EXAMS = {};
function addExam(level, language, listening) {
  const rows = (t) => t.trim().split("\n").map((l) => l.trim().split("|"));
  const qs = [];
  let passage = "";
  for (const [type, ...f] of rows(language)) {
    if (type === "P") { passage = f[0]; continue; }
    qs.push({ part: "lang", type, q: f[0], opts: f.slice(1, -1), why: f.at(-1), passage: type === "dokkai" ? passage : "" });
  }
  for (const [type, intro, q, dialog, ...f] of rows(listening)) {
    qs.push({ part: "listen", type, intro, q, dialog: dialog ? dialog.split("/") : [], opts: f.slice(0, -1), why: f.at(-1) });
  }
  EXAMS[level] = qs;
}
