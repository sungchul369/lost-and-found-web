// matching.js — 분실자 조건과 등록 물건의 유사도 계산 (순수 함수).
(function (global) {
  // 두 날짜(YYYY-MM-DD) 사이 일수 차이 (절댓값)
  function dayDiff(a, b) {
    var d1 = new Date(a + "T00:00:00");
    var d2 = new Date(b + "T00:00:00");
    var ms = Math.abs(d1.getTime() - d2.getTime());
    return Math.round(ms / (1000 * 60 * 60 * 24));
  }

  // query(분실자 입력)와 item(등록 물건) 비교 → 0~100 점수. 입력 안 한 항목은 무시.
  function scoreItem(query, item) {
    var score = 0;
    if (query.물품종류 && query.물품종류 === item.물품종류) score += 40;
    if (query.장소_대분류 && query.장소_대분류 === item.장소_대분류) {
      score += 15;
      if (query.장소_소분류 && query.장소_소분류 === item.장소_소분류) score += 15;
    }
    if (query.습득일자 && item.습득일자) {
      var diff = dayDiff(query.습득일자, item.습득일자);
      if (diff === 0) score += 20;
      else if (diff <= 3) score += 10;
      else if (diff <= 7) score += 5;
    }
    if (query.습득물명 && item.습득물명) {
      var q = query.습득물명.trim();
      if (q.length > 0 && item.습득물명.indexOf(q) !== -1) score += 10;
    }
    return score;
  }

  // 점수 → 배지 라벨
  function classify(score) {
    if (score >= 70) return "매우 유사";
    if (score >= 40) return "유사";
    return "참고";
  }

  // 전체 목록 검색: '찾음' 제외 → 점수 계산 → 정렬(점수 내림차순, 동점이면 최근 등록순)
  function searchItems(query, items) {
    return items
      .filter(function (it) { return it.상태 !== "찾음"; })
      .map(function (it) {
        var s = scoreItem(query, it);
        return { item: it, score: s, label: classify(s) };
      })
      .sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return (b.item.등록시각 || 0) - (a.item.등록시각 || 0);
      });
  }

  global.Matching = {
    dayDiff: dayDiff, scoreItem: scoreItem, classify: classify, searchItems: searchItems
  };
})(typeof window !== "undefined" ? window : globalThis);

if (typeof module !== "undefined" && module.exports) {
  module.exports = (typeof window !== "undefined" ? window : globalThis).Matching;
}
