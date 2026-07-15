// constants.js — 물품 종류 / 장소 목록. 브라우저(window)와 Node(module) 양쪽에서 사용.
(function (global) {
  // 물품 종류 (택1)
  var ITEM_TYPES = [
    "가방", "키링", "도서용품", "스포츠용품", "악기", "의류",
    "전자기기", "지갑", "카드", "현금", "휴대폰", "기타"
  ];

  // 장소: 대분류 → 소분류 목록
  var PLACES = {
    "교실": ["1층", "2층", "3층", "4층", "5층", "6층"],
    "복도": ["1층", "2층", "3층", "4층", "5층", "6층"],
    "특활실": ["음악실", "AI실", "야자실"],
    "교외(타건물)": ["운동장", "급식실", "독보기념관", "체육관"]
  };

  global.Constants = { ITEM_TYPES: ITEM_TYPES, PLACES: PLACES };
})(typeof window !== "undefined" ? window : globalThis);

// Node 테스트용 내보내기 (브라우저에서는 무시됨)
if (typeof module !== "undefined" && module.exports) {
  module.exports = (typeof window !== "undefined" ? window : globalThis).Constants;
}
