// storage.js — 데이터 저장 담당 (IndexedDB). 브라우저 전용.
// ⭐ 나중에 인터넷 배포(B) 시, 이 파일의 함수 내부만 fetch('/api/...')로 바꾸면 됨.
//    함수 이름·반환(Promise)은 그대로 두면 app.js는 수정 불필요.
(function (global) {
  var DB_NAME = "lostfound";
  var STORE = "items";
  var _dbPromise = null;

  function openDB() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return _dbPromise;
  }

  function store(mode) {
    return openDB().then(function (db) {
      return db.transaction(STORE, mode).objectStore(STORE);
    });
  }

  function reqToPromise(request) {
    return new Promise(function (resolve, reject) {
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });
  }

  // 습득물 등록 → id/등록시각/상태 자동 부여 후 저장. 저장된 item 반환.
  function addItem(item) {
    item.id = "item-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
    item.등록시각 = Date.now();
    item.상태 = "보관중";
    return store("readwrite").then(function (s) {
      return reqToPromise(s.add(item)).then(function () { return item; });
    });
  }

  function getAllItems() {
    return store("readonly").then(function (s) { return reqToPromise(s.getAll()); });
  }

  function getItem(id) {
    return store("readonly").then(function (s) { return reqToPromise(s.get(id)); });
  }

  // 상태를 '찾음'으로 변경
  function markFound(id) {
    return store("readwrite").then(function (s) {
      return reqToPromise(s.get(id)).then(function (item) {
        if (!item) return null;
        item.상태 = "찾음";
        return reqToPromise(s.put(item)).then(function () { return item; });
      });
    });
  }

  // 이름이 브라우저 내장 Storage와 겹치지 않도록 AppStorage 사용
  global.AppStorage = {
    addItem: addItem, getAllItems: getAllItems, getItem: getItem, markFound: markFound
  };
})(window);
