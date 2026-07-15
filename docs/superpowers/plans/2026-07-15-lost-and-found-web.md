# 분실물 관리 웹앱 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 학교 분실물을 습득자가 등록하고 분실자가 유사도 순으로 검색·확인하는 모바일 웹앱을, 순수 HTML/CSS/JS로 한 기기 데모(C) 수준까지 만든다.

**Architecture:** 한 개의 `index.html` 안에 6개 화면을 `<section>`으로 넣고 JavaScript로 표시/숨김을 전환하는 SPA 스타일. 데이터는 `storage.js`(IndexedDB)에 격리 저장해, 나중에 이 파일만 서버 API로 교체하면 인터넷 배포(B)로 확장 가능. 유사도 계산은 순수 함수(`matching.js`)로 분리해 Node 내장 테스트로 검증.

**Tech Stack:** HTML5, CSS3(모바일 우선), 순수 JavaScript(ES5 스타일, 빌드 도구 없음), IndexedDB, Node.js 내장 테스트 러너(`node --test`), zero-dependency 정적 서버.

---

## 파일 구조

```
lost-and-found-web/
├─ index.html            # 6개 화면을 담는 단일 페이지
├─ css/
│   └─ style.css         # 모바일 우선 전체 스타일
├─ js/
│   ├─ constants.js      # 물품종류 / 장소(대분류→소분류) 목록 (브라우저·Node 공용)
│   ├─ matching.js       # 유사도 점수·정렬 (순수 함수, 브라우저·Node 공용)
│   ├─ storage.js        # ⭐ IndexedDB 저장 담당 (브라우저 전용). 나중에 여기만 교체 → B 배포
│   └─ app.js            # 화면 전환·폼·검색·상세 흐름 (브라우저 전용)
├─ tests/
│   └─ matching.test.js  # matching.js 자동 테스트 (node --test)
├─ tools/
│   ├─ serve.js          # zero-dependency 정적 서버 (폰 접속 테스트용)
│   └─ to-utf8bom.ps1    # 한국어 Windows 편집기 호환용 UTF-8 BOM 변환
├─ package.json          # test / start 스크립트
├─ .gitignore
└─ docs/superpowers/...  # 설계·계획 문서
```

**책임 분리 원칙**
- `constants.js`: 목록 데이터만. 로직 없음.
- `matching.js`: 순수 계산만. DOM·저장소 접근 없음 → 테스트 쉬움.
- `storage.js`: 저장/조회만. 화면은 이 인터페이스만 사용 → B 전환 시 여기만 수정.
- `app.js`: 화면 전환·이벤트 연결·위 3개 조립.

---

## ⚠️ 공통 규칙 (모든 태스크 적용)

1. **인코딩 (중요)**: 이 환경은 한글이 UTF-8 BOM 없이는 편집기·미리보기에서 깨진다. 그래서
   (a) 파일을 만들 때 **내용 맨 앞에 BOM 문자(U+FEFF)를 넣어** 저장하고,
   (b) 만약을 위해 태스크 끝에서 `powershell -ExecutionPolicy Bypass -File tools/to-utf8bom.ps1`도 실행한다.
   (`package.json`·`.gitignore`는 BOM 대상에서 제외 — 도구 호환성 때문.)
2. **실행 방법**: 앱은 `node tools/serve.js`로 띄우고 브라우저에서 `http://localhost:8080` 접속. (IndexedDB·경로 문제를 피하려 file:// 이 아닌 http로 실행.)
3. **JS 스타일**: 초보자가 읽을 수 있도록 `var`/`function` 위주의 단순 문법과 한글 주석을 사용한다.
4. **커밋**: 각 태스크 끝에서 커밋한다. git은 PATH에 등록돼 있어 `git`으로 실행.

---

## Task 1: 프로젝트 뼈대 & 정적 서버

**Files:**
- Create: `index.html` (임시 뼈대)
- Create: `css/style.css` (빈 파일)
- Create: `tools/serve.js`
- Create: `tools/to-utf8bom.ps1`
- Create: `package.json`
- Create: `.gitignore`

- [ ] **Step 1: `.gitignore` 작성** (BOM 없이, ASCII 주석만)

```
# 의존성 (향후 B 배포 단계)
node_modules/
# 브레인스토밍 임시 파일
.superpowers/
# OS
Thumbs.db
.DS_Store
```

- [ ] **Step 2: `package.json` 작성** (Korean 없이 — 인코딩 안전)

```json
{
  "name": "lost-and-found-web",
  "version": "0.1.0",
  "description": "School lost-and-found mobile web (phase 1 demo)",
  "scripts": {
    "test": "node --test",
    "start": "node tools/serve.js"
  }
}
```

- [ ] **Step 3: `tools/to-utf8bom.ps1` 작성**

```powershell
# 프로젝트 내 텍스트 파일을 UTF-8(BOM 포함)로 변환 — 한국어 Windows 편집기 호환용.
# package.json / .gitignore 는 BOM이 도구 호환성을 해칠 수 있어 제외한다.
$root = Split-Path $PSScriptRoot -Parent
$exts = @("*.html", "*.css", "*.js", "*.md")
$utf8bom = New-Object System.Text.UTF8Encoding($true)
foreach ($ext in $exts) {
  Get-ChildItem -Path $root -Recurse -Filter $ext -File |
    Where-Object { $_.FullName -notmatch "\\node_modules\\" -and $_.FullName -notmatch "\\\.git\\" } |
    ForEach-Object {
      $t = [System.IO.File]::ReadAllText($_.FullName, [System.Text.Encoding]::UTF8)
      [System.IO.File]::WriteAllText($_.FullName, $t, $utf8bom)
    }
}
Write-Host "UTF-8 BOM 변환 완료"
```

- [ ] **Step 4: `tools/serve.js` 작성**

```js
// tools/serve.js — 빌드 도구 없는 zero-dependency 정적 서버.
// 실행: node tools/serve.js  →  http://localhost:8080
// 같은 와이파이의 폰에서도 http://<이-PC의-IP>:8080 으로 접속해 테스트 가능.
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const PORT = 8080;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml"
};

http.createServer(function (req, res) {
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  const filePath = path.join(root, urlPath);
  if (!filePath.startsWith(root)) { res.writeHead(403); res.end("Forbidden"); return; }
  fs.readFile(filePath, function (err, data) {
    if (err) { res.writeHead(404); res.end("Not found"); return; }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream" });
    res.end(data);
  });
}).listen(PORT, "0.0.0.0", function () {
  console.log("서버 실행: http://localhost:" + PORT);
  console.log("폰에서 접속: http://<이-PC의-IP>:" + PORT + " (같은 와이파이)");
});
```

- [ ] **Step 5: 임시 `index.html` 작성**

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>분실물 찾기</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <h1>분실물 찾기 (준비 중)</h1>
</body>
</html>
```

- [ ] **Step 6: 빈 `css/style.css` 생성** (내용 없음, 다음 태스크에서 채움)

- [ ] **Step 7: 인코딩 변환 실행**

Run: `powershell -ExecutionPolicy Bypass -File tools/to-utf8bom.ps1`
Expected: `UTF-8 BOM 변환 완료`

- [ ] **Step 8: 서버로 확인**

Run: `node tools/serve.js` (백그라운드로 실행), 브라우저에서 `http://localhost:8080` 열기
Expected: "분실물 찾기 (준비 중)" 제목이 한글 깨짐 없이 보인다. 확인 후 서버 종료.

- [ ] **Step 9: 커밋**

```bash
git add -A
git commit -m "프로젝트 뼈대 + 정적 서버 + 인코딩 도구 추가"
```

---

## Task 2: 목록 데이터 (`constants.js`)

**Files:**
- Create: `js/constants.js`

- [ ] **Step 1: `js/constants.js` 작성**

```js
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
```

- [ ] **Step 2: Node로 정상 로드 확인**

Run: `node -e "const c=require('./js/constants.js'); console.log(c.ITEM_TYPES.length, Object.keys(c.PLACES).length, c.PLACES['특활실'].join(','))"`
Expected: `12 4 음악실,AI실,야자실`

- [ ] **Step 3: 인코딩 변환**

Run: `powershell -ExecutionPolicy Bypass -File tools/to-utf8bom.ps1`

- [ ] **Step 4: 커밋**

```bash
git add js/constants.js
git commit -m "물품종류/장소 목록 상수 추가"
```

---

## Task 3: 유사도 계산 (`matching.js`) — TDD

**Files:**
- Create: `tests/matching.test.js`
- Create: `js/matching.js`

- [ ] **Step 1: 실패하는 테스트 작성 — `tests/matching.test.js`**

```js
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
```

- [ ] **Step 2: 테스트 실행 → 실패 확인**

Run: `node --test`
Expected: FAIL — `Cannot find module '../js/matching.js'` (아직 파일 없음)

- [ ] **Step 3: `js/matching.js` 구현**

```js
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
```

- [ ] **Step 4: 테스트 실행 → 통과 확인**

Run: `node --test`
Expected: PASS — `# pass 6`, `# fail 0`

- [ ] **Step 5: 인코딩 변환 & 커밋**

```bash
powershell -ExecutionPolicy Bypass -File tools/to-utf8bom.ps1
git add js/matching.js tests/matching.test.js
git commit -m "유사도 계산 로직 + 테스트 추가"
```

---

## Task 4: 저장소 (`storage.js`, IndexedDB)

**Files:**
- Create: `js/storage.js`

- [ ] **Step 1: `js/storage.js` 작성**

```js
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
```

- [ ] **Step 2: 임시로 index.html에 storage.js 연결 후 브라우저 콘솔 확인**

`index.html` `</body>` 앞에 임시로 추가:
```html
<script src="js/storage.js"></script>
```
Run: `node tools/serve.js` → 브라우저 `http://localhost:8080` → 개발자도구 콘솔에서:
```js
AppStorage.addItem({물품종류:"가방", 습득물명:"테스트"}).then(()=>AppStorage.getAllItems()).then(console.log)
```
Expected: 배열에 방금 넣은 항목(id·등록시각·상태 "보관중" 포함)이 출력됨. 새로고침 후 다시 `AppStorage.getAllItems().then(console.log)` 해도 유지됨. (이 임시 script 태그는 Task 5에서 정식 배치되므로 그대로 둬도 됨.)

- [ ] **Step 3: 인코딩 변환 & 커밋**

```bash
powershell -ExecutionPolicy Bypass -File tools/to-utf8bom.ps1
git add js/storage.js index.html
git commit -m "IndexedDB 저장소(AppStorage) 추가"
```

---

## Task 5: 화면 마크업 & 스타일 (`index.html`, `css/style.css`)

**Files:**
- Modify: `index.html` (전체 교체)
- Modify: `css/style.css` (전체 작성)

- [ ] **Step 1: `index.html` 전체 작성**

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>분실물 찾기</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div class="app">

    <!-- 1. 시작 (역할 선택) -->
    <section id="screen-home" class="screen active">
      <div class="home-hero">
        <div class="logo">🔎</div>
        <h1>분실물 찾기</h1>
        <p class="muted">우리 학교 분실물 관리</p>
      </div>
      <div class="home-actions">
        <button id="btn-lose" class="pbtn lose">🙁 물건을 잃어버렸어요</button>
        <button id="btn-find" class="pbtn find">🙂 물건을 주웠어요</button>
      </div>
    </section>

    <!-- 2. 체크리스트 (공통) -->
    <section id="screen-form" class="screen">
      <h2 id="form-title">체크리스트</h2>

      <!-- 습득자 전용: 사진 -->
      <div id="finder-only">
        <div class="field">
          <label>사진</label>
          <label for="photo-input" class="photo" id="photo-preview">📷<span>사진 찍기 / 앨범에서 선택</span></label>
          <input id="photo-input" type="file" accept="image/*" capture="environment" hidden>
        </div>
      </div>

      <div class="field">
        <label>물품 종류 (하나 선택)</label>
        <div id="item-type-chips" class="chips"></div>
      </div>
      <div class="field">
        <label>습득물명</label>
        <input id="item-name" class="inp" type="text" placeholder="예) 곰돌이 미끄럼 케이스">
      </div>
      <div class="field">
        <label>습득일자</label>
        <input id="item-date" class="inp" type="date">
      </div>
      <div class="field">
        <label>장소</label>
        <div class="row2">
          <select id="place-major" class="inp"></select>
          <select id="place-minor" class="inp"><option value="">소분류 선택</option></select>
        </div>
      </div>

      <!-- 습득자 전용: 보관장소 -->
      <div class="field" id="storage-field">
        <label>보관장소</label>
        <input id="storage-place" class="inp" type="text" placeholder="예) 2층 교무실">
      </div>

      <button id="submit-btn" class="pbtn primary">등록하기</button>
      <button class="pbtn ghost to-home">← 처음으로</button>
    </section>

    <!-- 3. 등록 완료 -->
    <section id="screen-registered" class="screen">
      <div class="center-msg">
        <div class="big-emoji">✅</div>
        <h2>등록되었습니다!</h2>
        <p class="muted">주인이 찾을 수 있도록 목록에 올렸어요.<br>감사합니다 🙏</p>
      </div>
      <button class="pbtn find to-home">처음으로</button>
    </section>

    <!-- 4. 조회중 -->
    <section id="screen-loading" class="screen">
      <div class="center-msg">
        <div class="spinner"></div>
        <h2>비슷한 물건을 찾는 중…</h2>
        <p class="muted">입력하신 정보와 대조하고 있어요</p>
      </div>
    </section>

    <!-- 5. 검색 결과 -->
    <section id="screen-results" class="screen">
      <h2>🗂️ 이런 물건들이 있어요</h2>
      <p id="results-count" class="muted"></p>
      <div id="results-list"></div>
      <button class="pbtn ghost to-home">← 처음으로</button>
    </section>

    <!-- 6. 상세 -->
    <section id="screen-detail" class="screen">
      <div id="detail-photo" class="big-photo">📦</div>
      <h2 id="detail-name"></h2>
      <div id="detail-info"></div>
      <div id="detail-store" class="store"></div>
      <button id="found-btn" class="pbtn primary">✅ 이 물건을 찾았어요!</button>
      <button id="back-to-results" class="pbtn ghost">← 목록으로</button>
    </section>

  </div>

  <script src="js/constants.js"></script>
  <script src="js/matching.js"></script>
  <script src="js/storage.js"></script>
  <script src="js/app.js"></script>
</body>
</html>
```

- [ ] **Step 2: `css/style.css` 전체 작성**

```css
/* style.css — 모바일 우선 분실물 앱 */
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: -apple-system, "Segoe UI", "Malgun Gothic", sans-serif;
  background: #f2f2f7; color: #1c1c1e;
}
.app {
  max-width: 480px; margin: 0 auto; min-height: 100vh;
  background: #fff; padding: 20px 16px 40px;
}
.screen { display: none; }
.screen.active { display: block; }

h1 { font-size: 26px; margin: 8px 0 2px; }
h2 { font-size: 20px; margin: 0 0 12px; }
h4 { margin: 0 0 4px; font-size: 15px; }
.muted { color: #8a8a8e; font-size: 14px; }

/* 버튼 */
.pbtn {
  display: block; width: 100%; text-align: center;
  padding: 15px; border-radius: 14px; font-weight: 700; font-size: 16px;
  border: none; margin-top: 12px; cursor: pointer;
}
.pbtn.primary { background: #2563eb; color: #fff; }
.pbtn.lose { background: #ffe1e1; color: #b42318; }
.pbtn.find { background: #dbeafe; color: #1d4ed8; }
.pbtn.ghost { background: transparent; color: #8a8a8e; }
.pbtn:disabled { opacity: .5; cursor: default; }

/* 시작 화면 */
.home-hero { text-align: center; margin: 48px 0 40px; }
.home-hero .logo { font-size: 48px; }
.home-actions { margin-top: 20px; }

/* 입력 폼 */
.field { margin-top: 16px; }
.field label { display: block; font-size: 13px; font-weight: 700; color: #555; margin-bottom: 6px; }
.inp {
  width: 100%; padding: 12px; border: 1px solid #d5d5da;
  border-radius: 10px; font-size: 15px; background: #fafafc; color: #333;
}
.row2 { display: flex; gap: 8px; }
.row2 > * { flex: 1; }

/* 물품종류 칩 */
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip {
  padding: 8px 14px; border-radius: 999px; border: 1px solid #d5d5da;
  background: #fafafc; color: #444; font-size: 14px; cursor: pointer;
}
.chip.on { background: #2563eb; color: #fff; border-color: #2563eb; }

/* 사진 */
.photo {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 6px; height: 140px; border: 2px dashed #c9c9d0; border-radius: 14px;
  color: #9a9a9e; font-size: 14px; background: #fafafc; cursor: pointer; overflow: hidden;
}
.photo img { width: 100%; height: 100%; object-fit: cover; }

/* 결과 카드 */
.card {
  display: flex; gap: 12px; border: 1px solid #e5e5ea;
  border-radius: 14px; padding: 12px; margin-top: 12px; cursor: pointer;
}
.thumb {
  width: 68px; height: 68px; border-radius: 10px; background: #ececf1; flex: none;
  display: flex; align-items: center; justify-content: center; font-size: 26px; overflow: hidden;
}
.thumb img { width: 100%; height: 100%; object-fit: cover; }
.card-body { min-width: 0; }
.badge { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
.badge-high { background: #dcfce7; color: #15803d; }
.badge-mid { background: #fef9c3; color: #a16207; }
.badge-low { background: #eee; color: #777; }
.empty { text-align: center; color: #8a8a8e; padding: 48px 0; }

/* 상세 */
.big-photo {
  height: 200px; border-radius: 14px; background: #ececf1;
  display: flex; align-items: center; justify-content: center; font-size: 40px;
  margin-bottom: 12px; overflow: hidden;
}
.big-photo img { width: 100%; height: 100%; object-fit: cover; }
.kv { display: flex; justify-content: space-between; font-size: 15px; padding: 10px 0; border-bottom: 1px solid #f0f0f3; }
.kv .k { color: #8a8a8e; }
.store {
  background: #fff7ed; border: 1px solid #fed7aa; color: #9a3412;
  border-radius: 12px; padding: 14px; font-size: 15px; margin-top: 16px;
}

/* 로딩 / 완료 */
.center-msg { text-align: center; margin: 60px 0 24px; }
.big-emoji { font-size: 56px; }
.spinner {
  width: 48px; height: 48px; margin: 0 auto 20px;
  border: 5px solid #e5e5ea; border-top-color: #2563eb; border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
```

- [ ] **Step 3: 화면 렌더 확인 (app.js는 아직 없음)**

Run: `node tools/serve.js` → `http://localhost:8080`
Expected: 시작 화면(로고·두 버튼)이 보인다. (버튼 동작은 다음 태스크. 콘솔에 app.js 404가 뜨는 건 정상 — 다음 태스크에서 생성.)

- [ ] **Step 4: 인코딩 변환 & 커밋**

```bash
powershell -ExecutionPolicy Bypass -File tools/to-utf8bom.ps1
git add index.html css/style.css
git commit -m "6개 화면 마크업 + 모바일 우선 스타일 추가"
```

---

## Task 6: 앱 컨트롤러 (`app.js`)

**Files:**
- Create: `js/app.js`

- [ ] **Step 1: `js/app.js` 전체 작성**

```js
// app.js — 화면 전환, 폼 처리, 검색/상세 흐름을 담당하는 컨트롤러.
(function () {
  var role = null;            // "분실자" | "습득자"
  var pendingPhoto = "";      // 등록 대기 중인 사진 dataURL
  var currentDetailId = null; // 현재 상세로 보고 있는 항목 id

  // ── 화면 전환 ─────────────────────────────
  function show(screenId) {
    var screens = document.querySelectorAll(".screen");
    for (var i = 0; i < screens.length; i++) screens[i].classList.remove("active");
    document.getElementById(screenId).classList.add("active");
    window.scrollTo(0, 0);
  }

  // ── 드롭다운 / 칩 채우기 ───────────────────
  function fillItemTypes() {
    var wrap = document.getElementById("item-type-chips");
    wrap.innerHTML = "";
    Constants.ITEM_TYPES.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = t;
      b.addEventListener("click", function () {
        var chips = wrap.querySelectorAll(".chip");
        for (var i = 0; i < chips.length; i++) chips[i].classList.remove("on");
        b.classList.add("on");
        wrap.dataset.value = t;
      });
      wrap.appendChild(b);
    });
    wrap.dataset.value = "";
  }

  function fillPlaceMajor() {
    var sel = document.getElementById("place-major");
    sel.innerHTML = '<option value="">대분류 선택</option>';
    Object.keys(Constants.PLACES).forEach(function (k) {
      var o = document.createElement("option");
      o.value = k; o.textContent = k; sel.appendChild(o);
    });
  }

  function onMajorChange() {
    var major = document.getElementById("place-major").value;
    var minor = document.getElementById("place-minor");
    minor.innerHTML = '<option value="">소분류 선택</option>';
    if (major && Constants.PLACES[major]) {
      Constants.PLACES[major].forEach(function (m) {
        var o = document.createElement("option");
        o.value = m; o.textContent = m; minor.appendChild(o);
      });
    }
  }

  // ── 사진 리사이즈 (가로 최대 maxW) → dataURL ──
  function readAndResizePhoto(file, maxW, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, maxW / img.width);
        var w = Math.round(img.width * scale);
        var h = Math.round(img.height * scale);
        var canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  // ── 폼 열기 (역할별 초기화) ────────────────
  function openForm(selectedRole) {
    role = selectedRole;
    pendingPhoto = "";
    var isFinder = (role === "습득자");
    document.getElementById("form-title").textContent = isFinder ? "✍️ 습득물 등록" : "🔎 분실물 찾기";
    document.getElementById("finder-only").style.display = isFinder ? "block" : "none";
    document.getElementById("storage-field").style.display = isFinder ? "block" : "none";
    document.getElementById("submit-btn").textContent = isFinder ? "등록하기" : "이 조건으로 찾기";

    // 입력값 리셋
    document.getElementById("item-name").value = "";
    document.getElementById("item-date").value = isFinder ? new Date().toISOString().slice(0, 10) : "";
    document.getElementById("place-major").value = "";
    onMajorChange();
    document.getElementById("storage-place").value = "";
    document.getElementById("photo-preview").innerHTML = "📷<span>사진 찍기 / 앨범에서 선택</span>";
    var chips = document.querySelectorAll("#item-type-chips .chip");
    for (var i = 0; i < chips.length; i++) chips[i].classList.remove("on");
    document.getElementById("item-type-chips").dataset.value = "";

    show("screen-form");
  }

  // 폼 값 모으기
  function collectForm() {
    return {
      물품종류: document.getElementById("item-type-chips").dataset.value || "",
      습득물명: document.getElementById("item-name").value.trim(),
      습득일자: document.getElementById("item-date").value || "",
      장소_대분류: document.getElementById("place-major").value || "",
      장소_소분류: document.getElementById("place-minor").value || "",
      보관장소: document.getElementById("storage-place").value.trim(),
      사진: pendingPhoto
    };
  }

  // ── 습득자: 등록 ───────────────────────────
  function submitFinder() {
    var data = collectForm();
    if (!data.물품종류 || !data.습득물명 || !data.습득일자 || !data.장소_대분류) {
      alert("물품 종류, 습득물명, 습득일자, 장소(대분류)는 꼭 입력해주세요.");
      return;
    }
    AppStorage.addItem(data).then(function () {
      show("screen-registered");
    }).catch(function (e) {
      alert("저장 중 오류가 발생했어요: " + e);
    });
  }

  // ── 분실자: 검색 ───────────────────────────
  function submitLoser() {
    var query = collectForm();
    show("screen-loading");
    setTimeout(function () {   // 조회중 연출
      AppStorage.getAllItems().then(function (items) {
        renderResults(Matching.searchItems(query, items));
        show("screen-results");
      }).catch(function (e) {
        alert("검색 중 오류가 발생했어요: " + e);
        show("screen-form");
      });
    }, 800);
  }

  function renderResults(results) {
    var list = document.getElementById("results-list");
    var count = document.getElementById("results-count");
    list.innerHTML = "";
    if (results.length === 0) {
      count.textContent = "";
      list.innerHTML = '<div class="empty">조건에 맞는 물건이 아직 없어요 🥲</div>';
      return;
    }
    count.textContent = "총 " + results.length + "개 · 유사한 순으로 정렬";
    results.forEach(function (r) {
      var it = r.item;
      var badgeClass = r.label === "매우 유사" ? "badge-high" : (r.label === "유사" ? "badge-mid" : "badge-low");
      var card = document.createElement("div");
      card.className = "card";
      card.innerHTML =
        '<div class="thumb">' + (it.사진 ? '<img src="' + it.사진 + '" alt="">' : '📦') + '</div>' +
        '<div class="card-body">' +
          '<h4>' + escapeHtml(it.습득물명) + ' <span class="badge ' + badgeClass + '">' + r.label + '</span></h4>' +
          '<div class="muted">' + escapeHtml(it.습득일자) + ' · ' + escapeHtml(it.장소_대분류) + ' ' + escapeHtml(it.장소_소분류) + '</div>' +
          '<div class="muted">분류: ' + escapeHtml(it.물품종류) + '</div>' +
        '</div>';
      card.addEventListener("click", function () { openDetail(it.id); });
      list.appendChild(card);
    });
  }

  // ── 상세 & 찾았어요 ────────────────────────
  function openDetail(id) {
    currentDetailId = id;
    AppStorage.getItem(id).then(function (it) {
      if (!it) return;
      document.getElementById("detail-photo").innerHTML = it.사진 ? '<img src="' + it.사진 + '" alt="">' : '📦';
      document.getElementById("detail-name").textContent = it.습득물명;
      document.getElementById("detail-info").innerHTML =
        kv("물품 분류", it.물품종류) + kv("습득일자", it.습득일자) +
        kv("습득장소", it.장소_대분류 + " " + it.장소_소분류);
      document.getElementById("detail-store").innerHTML =
        '📍 보관장소: <b>' + escapeHtml(it.보관장소 || "미입력") + '</b><br><span class="muted">여기로 찾으러 가세요!</span>';
      var btn = document.getElementById("found-btn");
      if (it.상태 === "찾음") { btn.textContent = "이미 찾은 물건입니다"; btn.disabled = true; }
      else { btn.textContent = "✅ 이 물건을 찾았어요!"; btn.disabled = false; }
      show("screen-detail");
    });
  }

  function foundIt() {
    if (!currentDetailId) return;
    AppStorage.markFound(currentDetailId).then(function () {
      alert("찾으셨군요! 🎉 보관장소로 가서 수령하세요.");
      openDetail(currentDetailId);  // 상태 갱신 반영
    });
  }

  // ── 유틸 ───────────────────────────────────
  function kv(k, v) {
    return '<div class="kv"><span class="k">' + escapeHtml(k) + '</span><span>' + escapeHtml(v) + '</span></div>';
  }
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // ── 초기화 (이벤트 연결) ───────────────────
  function init() {
    fillItemTypes();
    fillPlaceMajor();
    document.getElementById("place-major").addEventListener("change", onMajorChange);
    document.getElementById("btn-lose").addEventListener("click", function () { openForm("분실자"); });
    document.getElementById("btn-find").addEventListener("click", function () { openForm("습득자"); });
    document.getElementById("photo-input").addEventListener("change", function (e) {
      var file = e.target.files[0];
      if (!file) return;
      readAndResizePhoto(file, 1024, function (dataUrl) {
        pendingPhoto = dataUrl;
        document.getElementById("photo-preview").innerHTML = '<img src="' + dataUrl + '" alt="">';
      });
    });
    document.getElementById("submit-btn").addEventListener("click", function () {
      if (role === "습득자") submitFinder(); else submitLoser();
    });
    document.getElementById("found-btn").addEventListener("click", foundIt);
    document.getElementById("back-to-results").addEventListener("click", function () { show("screen-results"); });
    var homes = document.querySelectorAll(".to-home");
    for (var i = 0; i < homes.length; i++) {
      homes[i].addEventListener("click", function () { show("screen-home"); });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
```

- [ ] **Step 2: 홈 + 폼 동작 확인**

Run: `node tools/serve.js` → `http://localhost:8080`
Expected:
- "물건을 주웠어요" 클릭 → 폼 제목 "✍️ 습득물 등록", 사진·보관장소 칸 보임, 날짜 오늘 자동 입력.
- 물품종류 칩 12개 표시, 하나 클릭 시 파란색으로 선택됨.
- 장소 대분류에서 "특활실" 선택 → 소분류가 음악실/AI실/야자실로 바뀜.
- "← 처음으로" → 시작 화면 복귀. "물건을 잃어버렸어요" 클릭 시 사진·보관장소 칸 숨김.

- [ ] **Step 3: 인코딩 변환 & 커밋**

```bash
powershell -ExecutionPolicy Bypass -File tools/to-utf8bom.ps1
git add js/app.js
git commit -m "앱 컨트롤러(화면전환·폼·검색·상세) 추가"
```

---

## Task 7: 습득자 등록 흐름 검증 (end-to-end)

**Files:** (코드 변경 없음 — 실제 앱을 구동해 확인. 버그 발견 시 해당 파일 수정.)

- [ ] **Step 1: 서버 실행 후 등록 시나리오 수행**

Run: `node tools/serve.js` → `http://localhost:8080`
수행:
1. "물건을 주웠어요" → 사진 선택(아무 이미지) → 미리보기 표시 확인.
2. 물품종류 "가방", 습득물명 "파란색 백팩", 날짜 오늘, 장소 "특활실"→"음악실", 보관장소 "2층 교무실" 입력.
3. "등록하기" 클릭.
Expected: "등록되었습니다!" 완료 화면. "처음으로" 클릭 시 시작 화면.

- [ ] **Step 2: 필수값 검증 확인**

수행: "물건을 주웠어요" → 아무것도 입력 안 하고 "등록하기".
Expected: "물품 종류, 습득물명, 습득일자, 장소(대분류)는 꼭 입력해주세요." alert. 등록 안 됨.

- [ ] **Step 3: 저장 지속성 확인**

수행: 등록물 2~3개 더 넣고 브라우저 새로고침(F5).
브라우저 콘솔: `AppStorage.getAllItems().then(console.log)`
Expected: 등록한 항목들이 모두 남아 있음(사진 dataURL 포함, 상태 "보관중").

- [ ] **Step 4: 문제 없으면 그대로 진행, 수정했으면 커밋**

```bash
git add -A
git commit -m "습득자 등록 흐름 검증 및 수정"
```
(수정 사항이 없으면 커밋 생략 가능.)

---

## Task 8: 분실자 검색 흐름 검증

**Files:** (코드 변경 없음 — 확인. 버그 시 수정.)

- [ ] **Step 1: 검색 시나리오 수행**

전제: Task 7에서 "가방/음악실" 물건이 등록돼 있음.
수행: "물건을 잃어버렸어요" → 물품종류 "가방", 장소 "특활실"→"음악실" → "이 조건으로 찾기".
Expected: "조회중…" 스피너가 잠깐 보인 뒤, 결과 목록에 해당 물건이 상단에 "매우 유사"(초록) 배지로 표시. "총 N개 · 유사한 순으로 정렬" 문구.

- [ ] **Step 2: 정렬 확인**

수행: 물품종류만 "가방"으로 검색.
Expected: 가방류가 위, 관련 없는 물품은 아래("참고" 배지). 점수 높은 순 정렬.

- [ ] **Step 3: 빈 결과 확인**

수행: 브라우저 콘솔에서 DB 비우기 →
```js
indexedDB.deleteDatabase("lostfound");
```
후 새로고침, "물건을 잃어버렸어요" → 아무 조건 → 찾기.
Expected: "조건에 맞는 물건이 아직 없어요 🥲" 빈 상태. (확인 후 Task 7 물건 다시 등록해두기.)

- [ ] **Step 4: 수정했으면 커밋**

```bash
git add -A
git commit -m "분실자 검색 흐름 검증 및 수정"
```

---

## Task 9: 상세 & "찾았어요" 흐름 검증

**Files:** (코드 변경 없음 — 확인. 버그 시 수정.)

- [ ] **Step 1: 상세 진입 확인**

수행: 검색 결과에서 물건 카드 클릭.
Expected: 상세 화면 — 큰 사진, 습득물명, 물품분류/습득일자/습득장소, 주황 박스에 "📍 보관장소: 2층 교무실", "✅ 이 물건을 찾았어요!" 버튼.

- [ ] **Step 2: 찾았어요 처리 확인**

수행: "이 물건을 찾았어요!" 클릭.
Expected: "찾으셨군요! 🎉..." alert. 버튼이 "이미 찾은 물건입니다"(비활성)로 바뀜.

- [ ] **Step 3: 검색 목록 제외 확인**

수행: "← 목록으로" 또는 "처음으로" → 다시 같은 조건으로 검색.
Expected: 방금 "찾음" 처리한 물건은 결과 목록에 더 이상 나오지 않음.

- [ ] **Step 4: 수정했으면 커밋**

```bash
git add -A
git commit -m "상세 및 찾았어요 흐름 검증 및 수정"
```

---

## Task 10: 모바일 확인 & 마무리

**Files:**
- Create: `README.md`

- [ ] **Step 1: 모바일 레이아웃 확인**

Run: `node tools/serve.js` → 브라우저 개발자도구의 기기 모드(예: iPhone SE, 375px)에서 전체 흐름 재확인.
Expected: 버튼·입력칸·카드가 화면 폭에 맞게 보이고 가로 스크롤이 생기지 않음.

- [ ] **Step 2: (선택) 실제 폰에서 확인**

PC의 IP 확인: `ipconfig`의 IPv4 주소.
폰(같은 와이파이)에서 `http://<PC-IP>:8080` 접속 → 카메라로 사진 등록까지 확인.
Expected: 폰에서 앱이 동작. (안 되면 PC 방화벽에서 8080 인바운드 허용 필요 — 안내만.)

- [ ] **Step 3: `README.md` 작성**

```markdown
# 분실물 찾기 (학교 분실물 관리 웹앱)

학교에서 물건을 주운 사람이 등록하고, 잃어버린 사람이 유사도 순으로 검색해 찾는 모바일 웹앱입니다.
현재는 **한 기기 데모(C)** 단계로, 데이터는 브라우저(IndexedDB)에 저장됩니다.

## 실행 방법
1. Node.js가 설치돼 있어야 합니다.
2. 프로젝트 폴더에서: `node tools/serve.js`
3. 브라우저에서 `http://localhost:8080` 접속.
4. 같은 와이파이의 폰에서 테스트하려면 `http://<이-PC의-IP>:8080` 접속.

## 테스트
- 유사도 로직 자동 테스트: `npm test` (또는 `node --test`)

## 폴더 구조
- `index.html` — 화면
- `css/style.css` — 스타일
- `js/constants.js` — 물품종류·장소 목록
- `js/matching.js` — 유사도 계산
- `js/storage.js` — 데이터 저장 (IndexedDB) ← 인터넷 배포(B) 시 이 파일만 교체
- `js/app.js` — 화면 전환·흐름
- `tools/serve.js` — 로컬 서버

## 향후 계획 (B: 인터넷 배포)
`js/storage.js`의 함수 내부를 서버 API 호출로 바꾸고, 백엔드+DB+이미지 저장을 붙이면
여러 사람이 각자 폰에서 접속·공유할 수 있습니다.
```

- [ ] **Step 4: 전체 자동 테스트 재실행**

Run: `node --test`
Expected: PASS — `# fail 0`

- [ ] **Step 5: 인코딩 변환 & 최종 커밋**

```bash
powershell -ExecutionPolicy Bypass -File tools/to-utf8bom.ps1
git add -A
git commit -m "모바일 확인 + README 추가 (1차 데모 완료)"
```

---

## 자체 검토 (Self-Review) 결과

**1. 스펙 커버리지**
- 역할 선택 / 공통 체크리스트 / 습득자 전용(사진·보관장소): Task 5·6·7 ✅
- 장소 대분류→소분류 연동: Task 2·6 (`onMajorChange`) ✅
- 물품종류 택1: Task 6 (칩) ✅
- 유사도 점수·배지·정렬·찾음 제외: Task 3 ✅
- 습득자 등록→완료: Task 7 ✅
- 분실자 조회중→목록→상세→찾았어요→등록정보 표시: Task 8·9 ✅
- IndexedDB 저장·지속성: Task 4·7 ✅
- storage 추상화(B 대비): Task 4 (`AppStorage`) ✅
- 사진 리사이즈: Task 6 (`readAndResizePhoto`) ✅
- 예외(필수값·빈 결과): Task 7·8 ✅
- 수동 테스트 시나리오: Task 7~10 ✅

**2. 플레이스홀더**: 없음 (모든 코드 전체 기재).

**3. 타입/이름 일관성**: `AppStorage.{addItem,getAllItems,getItem,markFound}`, `Matching.{scoreItem,classify,searchItems,dayDiff}`, `Constants.{ITEM_TYPES,PLACES}`, 데이터 필드(`물품종류/습득물명/습득일자/장소_대분류/장소_소분류/보관장소/사진/상태/등록시각`) 전 태스크 일치 ✅

**참고(설계 대비 단순화)**: 스펙 8절의 `savePhoto/getPhoto`는 사진을 항목 레코드 안에 dataURL로 함께 저장하는 방식으로 통합(IndexedDB는 용량 여유가 있어 문제 없음). 인터페이스는 `AppStorage` 4개 함수로 유지.
