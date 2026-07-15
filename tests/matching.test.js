const test = require("node:test");
const assert = require("node:assert");
const Matching = require("../js/matching.js");

test("물품종류 일치 시 40점", () => {
  const q = { 물품종류: "가방" };
  const item = { 물품종류: "가방", 상태: "보관중" };
  assert.strictEqual(Matching.scoreItem(q, item), 40);
});

test("장소 대분류만 일치 15점, 소분류까지 30점", () => {
  const item = { 장소_대분류: "교실", 장소_소분류: "2층" };
  assert.strictEqual(Matching.scoreItem({ 장소_대분류: "교실" }, item), 15);
  assert.strictEqual(Matching.scoreItem({ 장소_대분류: "교실", 장소_소분류: "2층" }, item), 30);
});

test("습득일자 근접 점수 (같은날 20 / 3일내 10 / 7일내 5 / 그외 0)", () => {
  const item = { 습득일자: "2026-07-10" };
  assert.strictEqual(Matching.scoreItem({ 습득일자: "2026-07-10" }, item), 20);
  assert.strictEqual(Matching.scoreItem({ 습득일자: "2026-07-12" }, item), 10);
  assert.strictEqual(Matching.scoreItem({ 습득일자: "2026-07-16" }, item), 5);
  assert.strictEqual(Matching.scoreItem({ 습득일자: "2026-08-10" }, item), 0);
});

test("습득물명 부분 일치 10점", () => {
  const item = { 습득물명: "파란색 백팩" };
  assert.strictEqual(Matching.scoreItem({ 습득물명: "백팩" }, item), 10);
  assert.strictEqual(Matching.scoreItem({ 습득물명: "지갑" }, item), 0);
});

test("classify 경계값", () => {
  assert.strictEqual(Matching.classify(70), "매우 유사");
  assert.strictEqual(Matching.classify(40), "유사");
  assert.strictEqual(Matching.classify(39), "참고");
});

test("searchItems: '찾음' 제외 & 점수 내림차순 정렬", () => {
  const items = [
    { id: "a", 물품종류: "가방", 상태: "보관중", 등록시각: 1 },
    { id: "b", 물품종류: "지갑", 상태: "보관중", 등록시각: 2 },
    { id: "c", 물품종류: "가방", 상태: "찾음", 등록시각: 3 }
  ];
  const res = Matching.searchItems({ 물품종류: "가방" }, items);
  assert.strictEqual(res.length, 2);        // 'c'(찾음) 제외
  assert.strictEqual(res[0].item.id, "a");  // 40점
  assert.strictEqual(res[1].item.id, "b");  // 0점
});
