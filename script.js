// ============================================================
// VS Code Sabotage Edition — v4 (Level Progression)
// 3 levels per difficulty, per-level tasks, 6 new events,
// faah.mp3 for wrong actions, 7s video win/lose.
// ============================================================

// ---- Core State ----
var difficulty   = "medium";
var currentLevel = 1;          // 1, 2, 3
var chaosLevel   = 0;
var currentTask  = 0;          // index into tasks[]
var gameActive   = false;
var chaosTimer   = null;
var eventTimer   = null;
var currentFile  = "index.html";
var startTime    = 0;
var tasks        = [];         // set by getLevelTasks()

// ============================================================
// LEVEL CONFIGURATIONS
// ============================================================

// Task types used for logic branching
var T = {
  openIndex  : "open-index",
  deleteH1   : "delete-h1",
  openStyle  : "open-style",
  clickCSS   : "click-css",
  openScript : "open-script",
  runProject : "run-project",
  finish     : "finish"
};

// Deep-copy a task template array
function mkTasks(arr) {
  return arr.map(function(t) { return { label: t[0], type: t[1], done: false }; });
}

var TASK_DEFS = {
  medL1: [
    ["Open index.html",      T.openIndex ],
    ["Delete the <h1> line", T.deleteH1  ],
    ["Click ✓ Finish",       T.finish    ]
  ],
  medL2: [
    ["Open index.html",      T.openIndex ],
    ["Delete the <h1> line", T.deleteH1  ],
    ["Open style.css",       T.openStyle ],
    ["Click a CSS line",     T.clickCSS  ],
    ["Click ✓ Finish",       T.finish    ]
  ],
  // Medium L3 and all Hard levels share these 7 tasks
  full: [
    ["Open index.html",      T.openIndex ],
    ["Delete the <h1> line", T.deleteH1  ],
    ["Open style.css",       T.openStyle ],
    ["Click a CSS line",     T.clickCSS  ],
    ["Open script.js",       T.openScript],
    ["Click ▶ Run Project",  T.runProject],
    ["Click ✓ Finish",       T.finish    ]
  ]
};

function getLevelTasks(diff, level) {
  if (diff === "hard") return mkTasks(TASK_DEFS.full);
  if (level === 1)     return mkTasks(TASK_DEFS.medL1);
  if (level === 2)     return mkTasks(TASK_DEFS.medL2);
  return mkTasks(TASK_DEFS.full); // medium L3
}

// Chaos tick rates per difficulty/level
var RATES = {
  medium: { 1: [5000,1], 2: [4000,2], 3: [3500,2] },
  hard:   { 1: [3000,3], 2: [2500,3], 3: [2000,4] }
};

// Escape button config per difficulty/level [rangeX, rangeY, transitionMs]
var ESCAPE_CFG = {
  medium: { 1: [50,20,150], 2: [50,20,150], 3: [50,20,150] },
  hard:   { 1: [70,30,100], 2: [90,40,80],  3: [100,50,60] }
};

// ---- Fake File Contents ----
var fileContents = {
  "index.html": [
    '<span class="syn-keyword">&lt;!DOCTYPE</span> <span class="syn-type">html</span><span class="syn-keyword">&gt;</span>',
    '<span class="syn-keyword">&lt;html</span> <span class="syn-variable">lang</span>=<span class="syn-string">"en"</span><span class="syn-keyword">&gt;</span>',
    '<span class="syn-keyword">&lt;head&gt;</span>',
    '  <span class="syn-keyword">&lt;title&gt;</span>My Project<span class="syn-keyword">&lt;/title&gt;</span>',
    '<span class="syn-keyword">&lt;/head&gt;</span>',
    '<span class="syn-keyword">&lt;body&gt;</span>',
    '  <span id="h1-line" class="editor-line clickable-line syn-h1"><span class="syn-keyword">&lt;h1&gt;</span>Hello World<span class="syn-keyword">&lt;/h1&gt;</span></span>',
    '  <span class="syn-keyword">&lt;script</span> <span class="syn-variable">src</span>=<span class="syn-string">"script.js"</span><span class="syn-keyword">&gt;&lt;/script&gt;</span>',
    '<span class="syn-keyword">&lt;/body&gt;</span>',
    '<span class="syn-keyword">&lt;/html&gt;</span>'
  ],
  "style.css": [
    '<span class="syn-keyword">body</span> <span class="syn-bracket">{</span>',
    '  <span class="syn-variable">margin</span>: <span class="syn-number">0</span>;',
    '  <span class="syn-variable">background</span>: <span class="syn-string">#1e1e1e</span>;',
    '<span class="syn-bracket">}</span>',
    '',
    '<span class="syn-keyword">h1</span> <span class="syn-bracket">{</span>',
    '  <span id="css-line" class="editor-line clickable-line syn-css-line"><span class="syn-variable">text-align</span>: <span class="syn-string">center</span>;</span>',
    '<span class="syn-bracket">}</span>'
  ],
  "script.js": [
    '<span class="syn-keyword">function</span> <span class="syn-function">runProject</span><span class="syn-bracket">()</span> <span class="syn-bracket">{</span>',
    '  <span class="syn-variable">console</span>.<span class="syn-function">log</span><span class="syn-bracket">(</span><span class="syn-string">"Starting..."</span><span class="syn-bracket">)</span>;',
    '<span class="syn-bracket">}</span>',
    '',
    '<span class="syn-comment">// Initialize on load</span>',
    '<span class="syn-variable">window</span>.<span class="syn-function">addEventListener</span><span class="syn-bracket">(</span><span class="syn-string">"load"</span>, <span class="syn-variable">runProject</span><span class="syn-bracket">)</span>;'
  ],
  "README.md": [
    '<span class="syn-comment"># My Project</span>',
    '',
    'A simple web project.',
    '',
    '<span class="syn-string">Open index.html in browser</span>'
  ]
};

// ---- DOM References ----
var vscodeUI       = document.getElementById("vscode-ui");
var winOverlay     = document.getElementById("win-overlay");
var loseOverlay    = document.getElementById("lose-overlay");
var dinoOverlay    = document.getElementById("dino-overlay");
var chaosPercentEl = document.getElementById("chaos-percent");
var chaosFillEl    = document.getElementById("chaos-fill");
var fileListEl     = document.getElementById("file-list");
var taskListEl     = document.getElementById("task-list");
var editorContent  = document.getElementById("editor-content");
var lineNumbers    = document.getElementById("line-numbers");
var terminalLogs   = document.getElementById("terminal-logs");
var runBtn         = document.getElementById("run-btn");
var finishBtn      = document.getElementById("finish-btn");
var levelIndicator = document.getElementById("level-indicator");

// ============================================================
// FAAH.MP3 — wrong actions, fake buttons, fake errors, "just kidding"
// Rules: 1s cooldown, play max 1s, restart each time, no overlap.
// ============================================================
var _faahAudio = null;
var _faahLast  = 0;

(function() {
  try { _faahAudio = new Audio("assets/faah.mp3"); _faahAudio.preload = "auto"; } catch(e) {}
})();

function playFaah() {
  if (!_faahAudio) return;
  var now = Date.now();
  if (now - _faahLast < 1000) return; // 1s cooldown
  _faahLast = now;
  _faahAudio.pause();
  _faahAudio.currentTime = 0;
  _faahAudio.play().catch(function(){});
  setTimeout(function() { if (_faahAudio) _faahAudio.pause(); }, 1000);
}

// ---- Small UI tones (non-win/lose) ----
var _audioCtx = null;
var _toneCD   = {};

function playTone(type) {
  var ctx;
  try { ctx = _audioCtx || (_audioCtx = new (window.AudioContext||window.webkitAudioContext)()); } catch(e){ return; }
  var now = Date.now();
  if (_toneCD[type] && now - _toneCD[type] < 600) return;
  _toneCD[type] = now;
  var o = ctx.createOscillator(), g = ctx.createGain();
  o.connect(g); g.connect(ctx.destination);
  if (type === "blip") {
    o.type = "square"; o.frequency.value = 440;
    g.gain.setValueAtTime(0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
    o.start(); o.stop(ctx.currentTime + 0.12);
  } else if (type === "glitch") {
    o.type = "sine"; o.frequency.value = 880;
    o.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.8);
    g.gain.setValueAtTime(0.18, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
    o.start(); o.stop(ctx.currentTime + 0.8);
  }
}

// ============================================================
// INTRO FLOW
// ============================================================
function transitionIntro(fromId, toId) {
  var from = document.getElementById(fromId), to = document.getElementById(toId);
  from.classList.remove("active");
  setTimeout(function() {
    from.classList.add("hidden"); to.classList.remove("hidden");
    void to.offsetWidth; to.classList.add("active");
  }, 500);
}
function showHowToPlay() { transitionIntro("warning-screen", "howtoplay-screen"); }
function showDifficulty() { transitionIntro("howtoplay-screen", "difficulty-screen"); }
function handleExit() {
  var ws = document.getElementById("warning-screen");
  ws.classList.remove("active");
  setTimeout(function() { ws.classList.remove("hidden"); void ws.offsetWidth; ws.classList.add("active"); }, 600);
}

// ============================================================
// GAME START
// ============================================================
function startGame(diff) {
  difficulty   = diff;
  currentLevel = 1;
  _masterFired = false;
  document.getElementById("difficulty-screen").classList.remove("active");
  setTimeout(function() {
    document.getElementById("difficulty-screen").classList.add("hidden");
    initLevel();
  }, 500);
}

// ============================================================
// INIT LEVEL — sets up state for current difficulty + level
// ============================================================
function initLevel() {
  // Reset state
  tasks            = getLevelTasks(difficulty, currentLevel);
  currentTask      = 0;
  chaosLevel       = 0;
  gameActive       = true;
  startTime        = Date.now();
  currentFile      = "index.html";
  _escapes         = {};
  _fakeRunsActive  = false;
  _runClickCount   = 0;
  _finishClickCount= 0;
  _ghostActive     = false;
  _timePressActive = false;
  _miniFreeze      = false;

  // Reset UI
  chaosPercentEl.textContent = "0";
  chaosFillEl.style.width    = "0%";
  terminalLogs.innerHTML     = "";
  finishBtn.classList.add("hidden");
  finishBtn.style.transform  = "";
  runBtn.style.transform     = "";
  runBtn.style.display       = "";
  clearFakeRunButtons();
  vscodeUI.classList.remove("hidden");
  winOverlay.classList.add("hidden");
  loseOverlay.classList.add("hidden");

  updateLevelBadge();
  renderTasks();
  renderEditor(currentFile);

  termLog("> " + difficulty.toUpperCase() + " – Level " + currentLevel + " of 3", "system");
  termLog("> Task 1: " + tasks[0].label, "warning");

  // Start chaos timer
  clearInterval(chaosTimer);
  var rate = RATES[difficulty][currentLevel];
  chaosTimer = setInterval(function() { if (gameActive) addChaos(rate[1]); }, rate[0]);

  // Escaping buttons
  setupEscaping(runBtn,    "run");
  setupEscaping(finishBtn, "finish");

  // Event loop
  clearTimeout(eventTimer);
  scheduleNextEvent();
}

function updateLevelBadge() {
  if (!levelIndicator) return;
  var d = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
  levelIndicator.textContent = "Level: " + d + " " + currentLevel + " / 3";
}

// ============================================================
// LEVEL ADVANCE
// ============================================================
function advanceLevel() {
  gameActive = false;
  clearInterval(chaosTimer);
  clearTimeout(eventTimer);

  var from = currentLevel, to = currentLevel + 1;
  termLog("> Level " + from + " complete! Loading Level " + to + "...", "success");

  // Show interstitial
  var overlay = document.getElementById("level-complete-overlay");
  var msg     = document.getElementById("level-complete-msg");
  var sub     = document.getElementById("level-complete-sub");
  var fill    = document.getElementById("level-complete-fill");
  if (overlay) {
    if (msg) msg.textContent = "LEVEL " + from + " COMPLETE";
    if (sub) sub.textContent = "Get ready for Level " + to;
    // Restart the fill animation by re-inserting the fill element
    if (fill) { fill.style.animation = "none"; void fill.offsetWidth; fill.style.animation = ""; }
    overlay.classList.remove("hidden");
  }

  setTimeout(function() {
    if (overlay) overlay.classList.add("hidden");
    currentLevel = to;
    initLevel();
  }, 2200);
}

// ============================================================
// ESCAPING BUTTON SYSTEM
// ============================================================
var _escapes = {};

function setupEscaping(btnEl, key) {
  _escapes[key] = 0;
  // Clone to remove old mouseenter listeners
  var newBtn = btnEl.cloneNode(true);
  btnEl.parentNode.replaceChild(newBtn, btnEl);
  if (key === "run")    { runBtn    = newBtn; newBtn.onclick = handleRun;    }
  if (key === "finish") { finishBtn = newBtn; newBtn.onclick = handleFinish; }

  newBtn.style.position   = "relative";
  newBtn.style.willChange = "transform";
  newBtn.addEventListener("mouseenter", function() {
    if (gameActive) doEscape(newBtn, key);
  });
}

function doEscape(btnEl, key) {
  if ((_escapes[key] || 0) >= 3) return;
  _escapes[key] = (_escapes[key] || 0) + 1;
  var cfg  = ESCAPE_CFG[difficulty][currentLevel];
  var dx   = (Math.random() > 0.5 ? 1 : -1) * (cfg[0] * 0.6 + Math.random() * cfg[0] * 0.4);
  var dy   = (Math.random() > 0.5 ? 1 : -1) * (cfg[1] * 0.5 + Math.random() * cfg[1] * 0.5);
  btnEl.style.transition = "transform " + cfg[2] + "ms ease-out";
  btnEl.style.transform  = "translate(" + dx + "px, " + dy + "px)";
  playTone("blip");
  addChaos(1);
  termLog("> button escaped (" + _escapes[key] + "/3)", "warning");
  if (_escapes[key] >= 3) {
    setTimeout(function() {
      btnEl.style.transition = "transform 0.5s ease";
      btnEl.style.transform  = "translate(0,0)";
      termLog("> button stabilized.", "system");
    }, 500);
  }
}

// ============================================================
// CHAOS
// ============================================================
function addChaos(amount) {
  if (!gameActive) return;
  chaosLevel = Math.min(100, chaosLevel + amount);
  chaosPercentEl.textContent = Math.round(chaosLevel);
  chaosFillEl.style.width    = chaosLevel + "%";
  if (chaosLevel >= 100) triggerLose();
}

// ============================================================
// TERMINAL
// ============================================================
function termLog(text, type) {
  var line = document.createElement("div");
  line.className = "log-line";
  if (type) line.classList.add(type);
  line.textContent = text;
  terminalLogs.appendChild(line);
  terminalLogs.scrollTop = terminalLogs.scrollHeight;
}

// ============================================================
// TASK SYSTEM
// ============================================================
function renderTasks() {
  taskListEl.innerHTML = "";
  tasks.forEach(function(task, i) {
    var div = document.createElement("div");
    div.className = "task-item";
    if (task.done)            div.classList.add("done");
    else if (i === currentTask) div.classList.add("active");
    var chk = document.createElement("div");
    chk.className = "task-check";
    if (task.done) chk.innerHTML = "&#10003;";
    var lbl = document.createElement("span");
    lbl.textContent = task.label;
    div.appendChild(chk); div.appendChild(lbl);
    (function(idx) { div.addEventListener("click", function() { showHint(idx); }); })(i);
    taskListEl.appendChild(div);
  });
}

var HINTS = {
  "open-index" : "> HINT: Click index.html in EXPLORER.",
  "delete-h1"  : "> HINT: Click the highlighted <h1> line in editor.",
  "open-style" : "> HINT: Click style.css in EXPLORER.",
  "click-css"  : "> HINT: Click the highlighted CSS line in the editor.",
  "open-script": "> HINT: Click script.js in EXPLORER.",
  "run-project": "> HINT: Hover over ▶ Run Project (watch out!).",
  "finish"     : "> HINT: Hover over ✓ Finish to complete the level."
};

function showHint(idx) {
  if (!gameActive) return;
  if (idx !== currentTask) { termLog("> Finish current task first!", "warning"); playFaah(); return; }
  termLog(HINTS[tasks[idx].type] || "> Follow the task.", "warning");
}

/** Complete the task at currentTask index if its type matches. */
function completeByType(type) {
  if (!gameActive) return false;
  var t = tasks[currentTask];
  if (!t || t.type !== type) return false;
  t.done = true;
  var idx = currentTask;
  currentTask++;
  renderTasks();
  termLog("> ✔ " + t.label, "success");
  playTone("blip");

  // Show Finish button when the next task is "finish"
  if (currentTask < tasks.length && tasks[currentTask].type === "finish") {
    finishBtn.classList.remove("hidden");
    termLog("> Finish button appeared. Watch out!", "warning");
  }
  if (currentTask < tasks.length) termLog("> Next: " + tasks[currentTask].label, "warning");

  // Check completion
  if (tasks.every(function(t) { return t.done; })) {
    if (currentLevel >= 3) triggerWin();
    else advanceLevel();
  }
  return true;
}

/** Check active task type without completing */
function activeType(type) { return tasks[currentTask] && tasks[currentTask].type === type; }

// ============================================================
// FILE EXPLORER
// ============================================================
var _fileClicks = {};

function clickFile(el) {
  if (!gameActive) return;
  var fn = el.getAttribute("data-file");

  // Pattern detection: >2 clicks on same file
  _fileClicks[fn] = (_fileClicks[fn] || 0) + 1;
  if (_fileClicks[fn] > 2) {
    termLog("> pattern detected", "ai"); console.log("[SYSTEM] pattern detected");
    el.style.transform = "translateX(" + (Math.random()*8-4) + "px)"; addChaos(1);
  }

  document.querySelectorAll(".file-item").forEach(function(i){ i.classList.remove("selected"); });
  el.classList.add("selected");
  switchTabByName(fn); currentFile = fn; renderEditor(fn);
  termLog("> opened " + fn, "normal");

  if (fn === "index.html") completeByType(T.openIndex);
  if (fn === "style.css")  completeByType(T.openStyle);
  if (fn === "script.js")  completeByType(T.openScript);
}

function switchTab(tabEl) {
  if (!gameActive) return;
  var fn = tabEl.getAttribute("data-file");
  switchTabByName(fn); currentFile = fn; renderEditor(fn);
  document.querySelectorAll(".file-item").forEach(function(i){
    i.classList.toggle("selected", i.getAttribute("data-file") === fn);
  });
  termLog("> opened " + fn, "normal");
  if (fn === "index.html") completeByType(T.openIndex);
  if (fn === "style.css")  completeByType(T.openStyle);
  if (fn === "script.js")  completeByType(T.openScript);
}

function switchTabByName(fn) {
  document.querySelectorAll("#top-bar .tab").forEach(function(t){
    t.classList.toggle("active", t.getAttribute("data-file") === fn);
  });
}

// ============================================================
// EDITOR
// ============================================================
function renderEditor(fn) {
  var lines = fileContents[fn];
  if (!lines) { editorContent.innerHTML = '<span class="syn-comment">// File not found</span>'; lineNumbers.innerHTML = "<div>1</div>"; return; }
  var nums = "";
  for (var i = 0; i < lines.length; i++) nums += "<div>" + (i+1) + "</div>";
  lineNumbers.innerHTML = nums;
  editorContent.innerHTML = lines.join("\n");
  var h1 = document.getElementById("h1-line");
  if (h1) h1.addEventListener("click", function(){ handleH1Click(h1); });
  var cl = document.getElementById("css-line");
  if (cl) cl.addEventListener("click", function(){ handleCssClick(cl); });
}

function handleH1Click(el) {
  if (!gameActive || !activeType(T.deleteH1)) return;
  el.classList.add("line-deleting"); termLog("> <h1> deleted!", "success"); playTone("blip");
  setTimeout(function() { el.style.display = "none"; completeByType(T.deleteH1); }, 500);
}

function handleCssClick(el) {
  if (!gameActive || !activeType(T.clickCSS)) return;
  el.classList.add("line-deleting"); termLog("> CSS line edited!", "success"); playTone("blip");
  setTimeout(function() { el.style.display = "none"; completeByType(T.clickCSS); }, 500);
}

// ============================================================
// RUN BUTTON
// ============================================================
var _runClickCount  = 0;
var _fakeRunsActive = false;

function handleRun() {
  if (!gameActive) return;
  _runClickCount++;
  if (_runClickCount > 2) { termLog("> pattern detected", "ai"); console.log("[SYSTEM] pattern detected"); }

  // Find run-project task index
  var runIdx = -1;
  for (var i = 0; i < tasks.length; i++) { if (tasks[i].type === T.runProject) { runIdx = i; break; } }

  if (runIdx === -1) { termLog("> not needed right now.", "normal"); playFaah(); addChaos(1); return; }

  // Clicked before run task is active → trap on hard L2+
  if (currentTask < runIdx) {
    termLog("> not so fast", "ai"); console.log("[SYSTEM] not so fast");
    playFaah(); addChaos(3);
    if (difficulty === "hard" && currentLevel >= 2 && !_fakeRunsActive) spawnFakeRunButtons();
    return;
  }

  // Active task is run-project
  if (currentTask === runIdx && !tasks[runIdx].done) {
    if (difficulty === "hard" && currentLevel >= 2 && (_escapes["run"] || 0) < 3) {
      termLog("> catch me if you can...", "ai"); return;
    }
    termLog("> running project...", "system");
    // Hard L3: occasional build failure
    if (difficulty === "hard" && currentLevel >= 3 && Math.random() < 0.4) {
      termLog("> Error: Build terminated.", "error"); playFaah(); addChaos(5); triggerShake(); return;
    }
    setTimeout(function() { termLog("> Build complete.", "success"); completeByType(T.runProject); }, 800);
    return;
  }
  termLog("> already running.", "normal");
}

function spawnFakeRunButtons() {
  _fakeRunsActive = true;
  var count   = 2 + Math.floor(Math.random() * 2);
  var realIdx = Math.floor(Math.random() * count);
  var sidebar = document.getElementById("sidebar");
  document.querySelectorAll(".fake-run-btn").forEach(function(b){ b.remove(); });
  for (var i = 0; i < count; i++) {
    (function(isReal) {
      var btn = document.createElement("button");
      btn.className = "fake-run-btn"; btn.textContent = "▶ Run Project";
      btn.addEventListener("click", function() {
        if (isReal) {
          clearFakeRunButtons(); termLog("> Found the real one!", "success"); playTone("blip");
          setTimeout(function() { completeByType(T.runProject); }, 400);
        } else {
          termLog("> That was fake.", "ai"); playFaah(); addChaos(4); triggerShake();
          clearFakeRunButtons(); setTimeout(spawnFakeRunButtons, 700);
        }
      });
      sidebar.insertBefore(btn, finishBtn);
    })(i === realIdx);
  }
  runBtn.style.display = "none";
  termLog("> Multiple run buttons. Find the real one.", "error");
}

function clearFakeRunButtons() {
  document.querySelectorAll(".fake-run-btn").forEach(function(b){ b.remove(); });
  runBtn.style.display = ""; _fakeRunsActive = false;
}

// ============================================================
// FINISH BUTTON
// ============================================================
var _finishClickCount = 0;

function handleFinish() {
  if (!gameActive) return;
  _finishClickCount++;
  if (_finishClickCount > 2) { termLog("> pattern detected", "ai"); console.log("[SYSTEM] pattern detected"); }
  if (!activeType(T.finish)) { termLog("> Finish previous tasks first!", "warning"); playFaah(); return; }
  if (difficulty === "hard" && currentLevel >= 3 && (_escapes["finish"] || 0) < 3) {
    termLog("> not yet...", "ai"); return;
  }
  termLog("> Finishing level...", "system");
  setTimeout(function() { completeByType(T.finish); }, 400);
}

// ============================================================
// SABOTAGE EVENT SCHEDULE
// ============================================================
function scheduleNextEvent() {
  if (!gameActive) return;
  var base = (difficulty === "hard") ? (3500 - currentLevel * 400) : (5500 - currentLevel * 500);
  var delay = Math.max(base - chaosLevel * 12, 1500) + Math.random() * 1500;
  eventTimer = setTimeout(function() {
    if (!gameActive) return;
    triggerRandomEvent(); scheduleNextEvent();
  }, delay);
}

function triggerRandomEvent() {
  var pool = [eventFakeError, eventConsoleAI, eventFileNameChaos];
  if (currentLevel >= 2 || difficulty === "hard") {
    pool.push(eventFlicker, eventCursorSabotage, eventSlowMotion,
              eventFakeDisable, eventGhostClick, eventWrongHighlight);
  }
  if (currentLevel >= 3 || (difficulty === "hard" && currentLevel >= 2)) {
    pool.push(eventShake, eventFakeFileAppear, eventDelayedClicks,
              eventButtonSwap, eventTaskMislead, eventSuddenJump, eventMiniFreeze);
  }
  if ((difficulty === "hard" && currentLevel >= 3) || chaosLevel >= 50) {
    pool.push(eventDino, eventFileMove, eventLoadingLoop, eventTimePressure);
  }
  if (chaosLevel >= 70) pool.push(eventFakeSuccess, eventFakeRestart);
  pool[Math.floor(Math.random() * pool.length)]();
}

// ============================================================
// MASTER "I KNOW YOU" EVENT — fires once at chaos ≥ 35%
// ============================================================
var _masterFired = false;
var _masterWatch = setInterval(function() {
  if (!gameActive || _masterFired || chaosLevel < 35) return;
  clearInterval(_masterWatch); triggerMasterEvent();
}, 700);

function triggerMasterEvent() {
  _masterFired = true; playTone("glitch");
  [[0,"analyzing player behavior...","ai"],[1300,"you click without thinking","ai"],
   [2600,"you trust the system too much","ai"],[3900,"let's change that","ai"]
  ].forEach(function(m){ setTimeout(function(){ termLog("> "+m[1],m[2]); console.log("[SYSTEM]",m[1]); }, m[0]); });
  setTimeout(function() {
    termLog("> controls reversed. adapt.", "error");
    addGlitch(); addChaos(difficulty === "hard" ? 18 : 12); reverseControlsFor(2000);
  }, 4500);
}

var _reverseTimer = null;
function reverseControlsFor(ms) {
  document.body.classList.add("controls-reversed");
  clearTimeout(_reverseTimer);
  _reverseTimer = setTimeout(function() { document.body.classList.remove("controls-reversed"); termLog("> controls restored","system"); }, ms);
}

function addGlitch() {
  var ui = document.getElementById("vscode-ui"); ui.classList.add("glitch-active");
  var n = 0, iv = setInterval(function() {
    ui.classList.toggle("glitch-frame");
    if (++n > 16) { clearInterval(iv); ui.classList.remove("glitch-active","glitch-frame"); }
  }, 75);
}

// ============================================================
// SABOTAGE EVENTS — EXISTING
// ============================================================
function eventFakeError() {
  var msgs = ["Error: Unexpected bug at line "+(Math.floor(Math.random()*200)+1),
    "Error: Motivation not found","TypeError: undefined is not a function (it never was)",
    "Error: coffee.exe stopped responding","Error: Cannot read property 'hope' of undefined",
    "SyntaxError: Unexpected token 'despair'","Error: Stack overflow in patience module"];
  termLog("> "+msgs[Math.floor(Math.random()*msgs.length)], "error");
  playFaah(); addChaos(2);
}

function eventConsoleAI() {
  var msgs = ["You are still trying?","This won't end well.","Impressive persistence.",
    "Have you considered a different career?","I've seen better debugging from a toaster.",
    "You do realize I control everything, right?","sudo rm -rf /hope","Task failed successfully."];
  termLog("> "+msgs[Math.floor(Math.random()*msgs.length)], "ai");
}

function eventFileNameChaos() {
  var names = ["not_a_virus.exe","definitely_safe.bat","help_me.py","tears.js","ragequit.sh","hope.deleted"];
  var items = fileListEl.querySelectorAll(".file-item");
  if (!items.length) return;
  var item = items[Math.floor(Math.random()*items.length)];
  var fn   = names[Math.floor(Math.random()*names.length)];
  var icon = item.querySelector(".file-icon");
  if (icon && icon.nextSibling) icon.nextSibling.textContent = " "+fn;
  termLog("> file renamed → "+fn, "warning"); addChaos(2);
  setTimeout(function() {
    if (!gameActive) return;
    var df = item.getAttribute("data-file");
    var icons = {"index.html":"📄","style.css":"🎨","script.js":"⚙","README.md":"📖"};
    item.innerHTML = '<span class="file-icon">'+(icons[df]||"📄")+'</span> '+df;
  }, 4000);
}

function eventShake() { termLog("> earthquake.js loaded","warning"); triggerShake(); addChaos(3); }
function triggerShake() {
  var ui = document.getElementById("vscode-ui"); ui.classList.add("shake");
  setTimeout(function(){ ui.classList.remove("shake"); }, 400);
}

function eventFlicker() {
  var ui = document.getElementById("vscode-ui"); ui.classList.add("flicker");
  termLog("> display driver crashed","warning");
  setTimeout(function(){ ui.classList.remove("flicker"); }, 600); addChaos(2);
}

function eventDelayedClicks() {
  termLog("> input lag (300ms)","warning"); document.body.classList.add("click-delay"); addChaos(3);
  setTimeout(function(){ document.body.classList.remove("click-delay"); termLog("> input restored","system"); }, 1800);
}

function eventCursorSabotage() {
  var s = ["cursor-hidden","cursor-crosshair","cursor-wait"];
  var p = s[Math.floor(Math.random()*s.length)];
  var l = {"cursor-hidden":"cursor vanished","cursor-crosshair":"cursor: crosshair","cursor-wait":"cursor: loading"};
  document.body.classList.add(p); termLog("> "+l[p],"warning"); addChaos(3);
  setTimeout(function(){ document.body.classList.remove(p); termLog("> cursor restored","system"); }, 3000);
}

function eventFakeFileAppear() {
  var names = ["virus.exe","passwords.txt","dont_open.bat","chaos.min.js"];
  var name  = names[Math.floor(Math.random()*names.length)];
  var fk = document.createElement("div");
  fk.className = "file-item"; fk.setAttribute("data-file",name);
  fk.innerHTML = '<span class="file-icon">⚠</span> '+name; fk.style.color = "#f44747";
  fk.addEventListener("click", function(){ termLog("> "+name+" is fake!","error"); playFaah(); addChaos(3); triggerShake(); fk.remove(); });
  fileListEl.appendChild(fk); termLog("> suspicious file: "+name,"warning"); addChaos(2);
  setTimeout(function(){ if(fk.parentNode) fk.remove(); }, 8000);
}

function eventFileMove() {
  var items = fileListEl.querySelectorAll(".file-item"); if(items.length<2) return;
  var arr = Array.from(items);
  for(var i=arr.length-1;i>0;i--) fileListEl.appendChild(arr[Math.floor(Math.random()*(i+1))]);
  termLog("> explorer shuffled","warning"); addChaos(3);
}

function eventDino() {
  if(!dinoOverlay.classList.contains("hidden")) return;
  dinoOverlay.classList.remove("hidden"); termLog("> connection lost — dino mode","error"); addChaos(5);
  var runner = document.getElementById("dino-runner");
  runner.style.animation = "none"; void runner.offsetWidth; runner.style.animation = "dinoRun 3.5s linear forwards";
  setTimeout(function(){ dinoOverlay.classList.add("hidden"); termLog("> connection restored","system"); }, 4000);
}

function eventFakeSuccess() {
  termLog("> Build Successful!","success");
  var b = document.createElement("div"); b.id = "fake-success-banner"; b.textContent = "Build Successful!";
  document.body.appendChild(b);
  setTimeout(function() {
    b.textContent = "Just kidding."; b.style.background="#4a1111"; b.style.color="#f44747"; b.style.borderColor="#f44747";
    termLog("> Just kidding.","ai"); playFaah(); triggerShake();
    setTimeout(function(){ if(b.parentNode) b.remove(); }, 1500);
  }, 1500);
  addChaos(5);
}

function eventFakeRestart() {
  var o = document.getElementById("fake-restart-overlay"); if(!o.classList.contains("hidden")) return;
  o.classList.remove("hidden"); termLog("> IDE restart required","warning"); addChaos(4);
}
function dismissFakeRestart(now) {
  document.getElementById("fake-restart-overlay").classList.add("hidden");
  if(now){ termLog("> Restarting...","system"); triggerShake(); setTimeout(function(){ termLog("> Just kidding. Probably.","ai"); },800); }
  else termLog("> Update postponed.","system");
}

function eventButtonSwap() {
  var items = document.querySelectorAll(".task-item"); if(items.length<2) return;
  var a=items[0], b=items[items.length-1];
  a.classList.add("btn-swap-right"); b.classList.add("btn-swap-left");
  termLog("> task order scrambled","warning"); addChaos(3);
  setTimeout(function(){ a.classList.remove("btn-swap-right"); b.classList.remove("btn-swap-left"); renderTasks(); }, 900);
}

var _misleadActive = false;
function eventTaskMislead() {
  if(_misleadActive) return; _misleadActive = true;
  var span = document.querySelector(".task-item.active span"); if(!span){ _misleadActive=false; return; }
  var orig = span.textContent;
  var fakes = ["Delete system32","npm install everything","Rewrite in Rust","Ask Stack Overflow","sudo make it work"];
  span.textContent = fakes[Math.floor(Math.random()*fakes.length)];
  termLog("> task auto-updated","ai"); addChaos(3);
  setTimeout(function(){ if(span) span.textContent=orig; _misleadActive=false; }, 5000);
}

var _slowActive = false;
function eventSlowMotion() {
  if(_slowActive) return; _slowActive = true;
  document.getElementById("vscode-ui").classList.add("slow-motion");
  termLog("> performance mode: dramatic","warning"); addChaos(3);
  setTimeout(function(){ document.getElementById("vscode-ui").classList.remove("slow-motion"); termLog("> restored","system"); _slowActive=false; }, 5000);
}

var _loadingActive = false;
function eventLoadingLoop() {
  if(_loadingActive) return; _loadingActive = true;
  var o=document.getElementById("loading-overlay"), m=document.getElementById("loading-msg");
  o.classList.remove("hidden"); termLog("> loading dependencies...","system"); addChaos(5);
  var msgs=["Loading deps...","Resolving packages...","Installing 847 packages...","Running tests (0/∞)..."];
  var idx=0, iv=setInterval(function(){ if(!_loadingActive){clearInterval(iv);return;} m.textContent=msgs[idx++%msgs.length]; },700);
  setTimeout(function(){ clearInterval(iv); o.classList.add("hidden"); termLog("> loaded (finally)","success"); _loadingActive=false; }, 4000);
}

// ============================================================
// NEW SABOTAGE EVENTS
// ============================================================

// 1. FAKE DISABLE — button looks disabled but still works
function eventFakeDisable() {
  var btn = (!finishBtn.classList.contains("hidden")) ? finishBtn : runBtn;
  btn.classList.add("fake-disabled");
  termLog("> button appears disabled (it's not)","ai"); addChaos(2);
  setTimeout(function(){ btn.classList.remove("fake-disabled"); }, 4000);
}

// 2. GHOST CLICK — first click is silently swallowed
var _ghostActive = false;
function eventGhostClick() {
  if(_ghostActive) return; _ghostActive = true;
  document.body.classList.add("ghost-click-active");
  termLog("> input anomaly detected","warning"); addChaos(2);
  document.addEventListener("click", function ghost(e){
    e.stopPropagation(); e.preventDefault();
    playFaah(); termLog("> click void","ai");
    document.body.classList.remove("ghost-click-active");
    _ghostActive = false;
    document.removeEventListener("click", ghost, true);
  }, { capture: true, once: true });
}

// 3. WRONG HIGHLIGHT — flash wrong file as selected
function eventWrongHighlight() {
  var items = fileListEl.querySelectorAll(".file-item"); if(!items.length) return;
  var item  = items[Math.floor(Math.random()*items.length)];
  item.classList.add("wrong-highlight");
  termLog("> file auto-selected","warning");
  setTimeout(function(){ item.classList.remove("wrong-highlight"); }, 2000);
}

// 4. SUDDEN JUMP — button snaps position once then returns
function eventSuddenJump() {
  var btn = (!finishBtn.classList.contains("hidden")) ? finishBtn : runBtn;
  var dx  = (Math.random()>0.5?1:-1) * (30 + Math.random()*40);
  var dy  = (Math.random()>0.5?1:-1) * 15;
  btn.style.transition = "transform 0.05s";
  btn.style.transform  = "translate("+dx+"px,"+dy+"px)";
  termLog("> button jumped","warning"); addChaos(2);
  setTimeout(function(){ btn.style.transition="transform 0.5s ease"; btn.style.transform="translate(0,0)"; }, 1500);
}

// 5. MINI FREEZE — UI non-interactive for 1s
var _miniFreeze = false;
function eventMiniFreeze() {
  if(_miniFreeze) return; _miniFreeze = true;
  document.body.classList.add("mini-freeze");
  termLog("> UI frozen 1s","error"); addChaos(2); playFaah();
  setTimeout(function(){ document.body.classList.remove("mini-freeze"); termLog("> UI unfrozen","system"); _miniFreeze=false; }, 1000);
}

// 6. TIME PRESSURE — slight zoom + faster events briefly (chaos > 60 only)
var _timePressActive = false;
function eventTimePressure() {
  if(_timePressActive || chaosLevel < 60) return; _timePressActive = true;
  document.getElementById("editor").classList.add("time-pressure-zoom");
  termLog("> TIME PRESSURE — faster events","error"); addChaos(3);
  setTimeout(function(){
    document.getElementById("editor").classList.remove("time-pressure-zoom");
    _timePressActive = false;
  }, 5000);
}

// ============================================================
// WIN — 7 seconds of happyhappyhappy.mp4 then pause
// ============================================================
function triggerWin() {
  gameActive = false; clearInterval(chaosTimer); clearTimeout(eventTimer);
  var elapsed = Math.round((Date.now()-startTime)/1000);
  var score   = Math.max(0, 10000 - elapsed*5 - Math.round(chaosLevel)*20);
  termLog("> ALL 3 LEVELS CLEARED. YOU WON!", "success");
  termLog("> Score: "+score+" pts | Time: "+elapsed+"s", "success");

  setTimeout(function() {
    vscodeUI.classList.add("hidden"); winOverlay.classList.remove("hidden");
    var sc = document.getElementById("win-score-text");
    if(sc) sc.textContent = "Score: "+score+" pts  |  Time: "+elapsed+"s";

    var vid = document.getElementById("win-video");
    if(vid) {
      vid.muted = true;
      vid.play().then(function(){
        vid.muted = false;
        setTimeout(function(){ vid.pause(); }, 7000); // stop after 7s
      }).catch(function(){
        var fb = document.getElementById("win-video-fallback");
        if(fb) fb.style.display = "block";
        console.log("[Fallback] assets/happyhappyhappy.mp4 missing.");
      });
    }
    startConfetti();
  }, 1200);
}

// ============================================================
// LOSE — gif.mp4 fullscreen, 7 seconds then pause on last frame
// ============================================================
function triggerLose() {
  if(!gameActive) return;
  gameActive = false; clearInterval(chaosTimer); clearTimeout(eventTimer);
  termLog("> CHAOS 100% — SYSTEM WINS.", "error");

  setTimeout(function() {
    vscodeUI.classList.add("hidden"); loseOverlay.classList.remove("hidden");
    var vid = document.getElementById("lose-video");
    if(vid) {
      vid.muted = true;
      vid.play().then(function(){
        vid.muted = false;
        setTimeout(function(){ vid.pause(); }, 7000); // stop after 7s, last frame stays
      }).catch(function(){
        var fb = document.getElementById("lose-fallback");
        if(fb) fb.style.display = "flex";
        console.log("[Fallback] assets/gif.mp4 missing.");
      });
    }
  }, 600);
}

// ============================================================
// CONFETTI
// ============================================================
function startConfetti() {
  var canvas = document.getElementById("confetti-canvas"); if(!canvas) return;
  var ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  var colors = ["#4ec9b0","#569cd6","#dcdcaa","#ce9178","#c586c0","#f44747"];
  var parts = [];
  for(var i=0;i<150;i++) parts.push({
    x:Math.random()*canvas.width, y:Math.random()*canvas.height-canvas.height,
    w:Math.random()*8+4, h:Math.random()*6+3, color:colors[Math.floor(Math.random()*colors.length)],
    sy:Math.random()*3+2, sx:Math.random()*2-1, rot:Math.random()*360, rs:Math.random()*6-3
  });
  function draw() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    var done=true;
    parts.forEach(function(p){ p.y+=p.sy; p.x+=p.sx; p.rot+=p.rs; if(p.y<canvas.height+20) done=false;
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot*Math.PI/180);
      ctx.fillStyle=p.color; ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h); ctx.restore();
    });
    if(!done) requestAnimationFrame(draw);
  }
  draw();
}

window.addEventListener("resize", function() {
  var c = document.getElementById("confetti-canvas");
  if(c && !winOverlay.classList.contains("hidden")) { c.width=window.innerWidth; c.height=window.innerHeight; }
});

// ============================================================
// INIT
// ============================================================
(function() {
  var ws = document.getElementById("warning-screen");
  ws.style.opacity = "0";
  requestAnimationFrame(function() {
    requestAnimationFrame(function() { ws.style.transition="opacity 0.6s ease"; ws.style.opacity="1"; });
  });
})();
