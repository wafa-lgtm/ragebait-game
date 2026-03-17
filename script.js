// ============================================================
// VS Code Sabotage Edition - Game Logic
// ============================================================

// ---- State Variables ----
let difficulty = "medium";       // "medium" or "hard"
let chaosLevel = 0;              // 0-100
let currentTask = 0;             // index of current task
let gameActive = false;          // is the game running?
let chaosTimer = null;           // interval for passive chaos increase
let eventTimer = null;           // timeout for random sabotage events
let currentFile = "index.html";  // currently open file in editor

// ---- Task Definitions ----
const tasks = [
  { id: 0, label: "Open script.js",  done: false },
  { id: 1, label: "Run project",     done: false },
  { id: 2, label: "Fix error",       done: false },
  { id: 3, label: "Finish project",  done: false }
];

// ---- Fake File Contents (syntax highlighted) ----
const fileContents = {
  "index.html": [
    '<span class="syn-keyword">&lt;!DOCTYPE</span> <span class="syn-type">html</span><span class="syn-keyword">&gt;</span>',
    '<span class="syn-keyword">&lt;html</span> <span class="syn-variable">lang</span>=<span class="syn-string">"en"</span><span class="syn-keyword">&gt;</span>',
    '<span class="syn-keyword">&lt;head&gt;</span>',
    '  <span class="syn-keyword">&lt;meta</span> <span class="syn-variable">charset</span>=<span class="syn-string">"UTF-8"</span><span class="syn-keyword">&gt;</span>',
    '  <span class="syn-keyword">&lt;title&gt;</span>My Project<span class="syn-keyword">&lt;/title&gt;</span>',
    '  <span class="syn-keyword">&lt;link</span> <span class="syn-variable">rel</span>=<span class="syn-string">"stylesheet"</span> <span class="syn-variable">href</span>=<span class="syn-string">"style.css"</span><span class="syn-keyword">&gt;</span>',
    '<span class="syn-keyword">&lt;/head&gt;</span>',
    '<span class="syn-keyword">&lt;body&gt;</span>',
    '  <span class="syn-keyword">&lt;h1&gt;</span>Hello World<span class="syn-keyword">&lt;/h1&gt;</span>',
    '  <span class="syn-keyword">&lt;script</span> <span class="syn-variable">src</span>=<span class="syn-string">"script.js"</span><span class="syn-keyword">&gt;&lt;/script&gt;</span>',
    '<span class="syn-keyword">&lt;/body&gt;</span>',
    '<span class="syn-keyword">&lt;/html&gt;</span>'
  ],
  "style.css": [
    '<span class="syn-keyword">body</span> <span class="syn-bracket">{</span>',
    '  <span class="syn-variable">margin</span>: <span class="syn-number">0</span>;',
    '  <span class="syn-variable">padding</span>: <span class="syn-number">0</span>;',
    '  <span class="syn-variable">font-family</span>: <span class="syn-string">sans-serif</span>;',
    '  <span class="syn-variable">background</span>: <span class="syn-string">#1e1e1e</span>;',
    '  <span class="syn-variable">color</span>: <span class="syn-string">#d4d4d4</span>;',
    '<span class="syn-bracket">}</span>',
    '',
    '<span class="syn-keyword">h1</span> <span class="syn-bracket">{</span>',
    '  <span class="syn-variable">text-align</span>: <span class="syn-string">center</span>;',
    '  <span class="syn-variable">padding</span>: <span class="syn-number">40px</span>;',
    '<span class="syn-bracket">}</span>'
  ],
  "script.js": [
    '<span class="syn-keyword">function</span> <span class="syn-function">runProject</span><span class="syn-bracket">(</span><span class="syn-bracket">)</span> <span class="syn-bracket">{</span>',
    '  <span class="syn-variable">console</span>.<span class="syn-function">log</span><span class="syn-bracket">(</span><span class="syn-string">"Starting..."</span><span class="syn-bracket">)</span>;',
    '<span class="syn-bracket">}</span>',
    '',
    '<span class="syn-keyword">function</span> <span class="syn-function">init</span><span class="syn-bracket">(</span><span class="syn-bracket">)</span> <span class="syn-bracket">{</span>',
    '  <span class="syn-keyword">const</span> <span class="syn-variable">app</span> = <span class="syn-variable">document</span>.<span class="syn-function">getElementById</span><span class="syn-bracket">(</span><span class="syn-string">"app"</span><span class="syn-bracket">)</span>;',
    '  <span class="syn-variable">app</span>.<span class="syn-variable">innerHTML</span> = <span class="syn-string">"&lt;p&gt;Ready&lt;/p&gt;"</span>;',
    '  <span class="syn-function">runProject</span><span class="syn-bracket">(</span><span class="syn-bracket">)</span>;',
    '<span class="syn-bracket">}</span>',
    '',
    '<span class="syn-comment">// Initialize on load</span>',
    '<span class="syn-variable">window</span>.<span class="syn-function">addEventListener</span><span class="syn-bracket">(</span><span class="syn-string">"load"</span>, <span class="syn-variable">init</span><span class="syn-bracket">)</span>;'
  ],
  "README.md": [
    '<span class="syn-comment"># My Project</span>',
    '',
    '<span class="syn-comment">## Description</span>',
    'A simple web project.',
    '',
    '<span class="syn-comment">## How to run</span>',
    '<span class="syn-string">1. Open index.html in browser</span>',
    '<span class="syn-string">2. Or use live server</span>',
    '',
    '<span class="syn-comment">## License</span>',
    'MIT'
  ]
};

// ---- Original file names for sidebar (used for chaos renaming) ----
const originalFiles = ["index.html", "style.css", "script.js", "README.md"];

// ---- DOM References ----
const difficultyScreen = document.getElementById("difficulty-screen");
const vscodeUI         = document.getElementById("vscode-ui");
const winOverlay       = document.getElementById("win-overlay");
const dinoOverlay      = document.getElementById("dino-overlay");

const chaosPercentEl   = document.getElementById("chaos-percent");
const chaosFillEl      = document.getElementById("chaos-fill");

const fileListEl       = document.getElementById("file-list");
const taskListEl       = document.getElementById("task-list");
const editorContent    = document.getElementById("editor-content");
const lineNumbers      = document.getElementById("line-numbers");
const terminalLogs     = document.getElementById("terminal-logs");
const runBtn           = document.getElementById("run-btn");

// ============================================================
// GAME START
// ============================================================

/**
 * Called when the player picks a difficulty.
 * Hides the difficulty screen and shows the VS Code UI.
 */
function startGame(diff) {
  difficulty = diff;

  // Hide difficulty screen, show VS Code UI
  difficultyScreen.classList.add("hidden");
  vscodeUI.classList.remove("hidden");

  gameActive = true;

  // Render initial state
  renderTasks();
  renderEditor(currentFile);

  // Initial terminal logs
  termLog("> system initialized", "system");
  termLog("> waiting for input...", "system");
  termLog("> difficulty: " + difficulty, "system");

  // Start passive chaos increase
  let chaosRate = difficulty === "hard" ? 2000 : 3500;
  chaosTimer = setInterval(function() {
    if (!gameActive) return;
    let amount = difficulty === "hard" ? 3 : 2;
    addChaos(amount);
  }, chaosRate);

  // Start random sabotage event loop
  scheduleNextEvent();
}

// ============================================================
// CHAOS SYSTEM
// ============================================================

/**
 * Increase the chaos level by given amount, capped at 100.
 */
function addChaos(amount) {
  if (!gameActive) return;
  chaosLevel = Math.min(100, chaosLevel + amount);
  chaosPercentEl.textContent = chaosLevel;
  chaosFillEl.style.width = chaosLevel + "%";
}

// ============================================================
// TERMINAL
// ============================================================

/**
 * Add a log line to the terminal.
 * type: "normal", "error", "warning", "ai", "system", "success"
 */
function termLog(text, type) {
  var line = document.createElement("div");
  line.className = "log-line";
  if (type) line.classList.add(type);
  line.textContent = text;
  terminalLogs.appendChild(line);
  terminalLogs.scrollTop = terminalLogs.scrollHeight;
}

// ============================================================
// TASKS
// ============================================================

/**
 * Render the task list in the sidebar.
 */
function renderTasks() {
  taskListEl.innerHTML = "";
  for (var i = 0; i < tasks.length; i++) {
    var task = tasks[i];
    var div = document.createElement("div");
    div.className = "task-item";

    // Mark done or active
    if (task.done) {
      div.classList.add("done");
    } else if (i === currentTask) {
      div.classList.add("active");
    }

    // Checkbox
    var check = document.createElement("div");
    check.className = "task-check";
    if (task.done) check.innerHTML = "&#10003;";

    // Label
    var label = document.createElement("span");
    label.textContent = task.label;

    div.appendChild(check);
    div.appendChild(label);

    // Click handler for the task
    (function(index) {
      div.addEventListener("click", function() {
        handleTaskClick(index);
      });
    })(i);

    taskListEl.appendChild(div);
  }
}

/**
 * Handle clicking on a task item.
 */
function handleTaskClick(index) {
  if (!gameActive) return;

  // Player can only work on the current task
  if (index !== currentTask) {
    termLog("> Complete the current task first!", "warning");
    return;
  }

  var task = tasks[index];

  // Task 0: Open script.js
  if (index === 0 && !task.done) {
    termLog("> Hint: Click script.js in the file explorer.", "warning");
    return;
  }

  // Task 1: Run project (must click Run button)
  if (index === 1 && !task.done) {
    termLog('> Hint: Click the Run Project button.', "warning");
    return;
  }

  // Task 2: Fix error (auto handled in handleRun after error)
  if (index === 2 && !task.done) {
    termLog("> Hint: Run the project again to fix the error.", "warning");
    return;
  }

  // Task 3: Finish project (auto handled in handleRun)
  if (index === 3 && !task.done) {
    termLog("> Hint: Run the project one more time to finish.", "warning");
    return;
  }
}

/**
 * Mark a task as done and move to the next one.
 */
function completeTask(index) {
  tasks[index].done = true;
  currentTask = index + 1;
  renderTasks();
  termLog("> Task completed: " + tasks[index].label, "success");

  // Check for win condition
  if (tasks.every(function(t) { return t.done; })) {
    triggerWin();
  }
}

// ============================================================
// FILE EXPLORER
// ============================================================

/**
 * Handle clicking a file in the sidebar.
 */
function clickFile(el) {
  if (!gameActive) return;

  var fileName = el.getAttribute("data-file");

  // Update selected state
  var items = fileListEl.querySelectorAll(".file-item");
  for (var i = 0; i < items.length; i++) {
    items[i].classList.remove("selected");
  }
  el.classList.add("selected");

  // Update tabs
  switchTabByName(fileName);

  // Show file content
  currentFile = fileName;
  renderEditor(fileName);

  termLog("> opened " + fileName, "normal");

  // Complete task 0 if clicking script.js
  if (fileName === "script.js" && currentTask === 0 && !tasks[0].done) {
    completeTask(0);
  }
}

/**
 * Handle clicking a tab at the top.
 */
function switchTab(tabEl) {
  if (!gameActive) return;

  var fileName = tabEl.getAttribute("data-file");
  switchTabByName(fileName);

  currentFile = fileName;
  renderEditor(fileName);

  // Update sidebar selection
  var items = fileListEl.querySelectorAll(".file-item");
  for (var i = 0; i < items.length; i++) {
    if (items[i].getAttribute("data-file") === fileName) {
      items[i].classList.add("selected");
    } else {
      items[i].classList.remove("selected");
    }
  }

  termLog("> opened " + fileName, "normal");

  // Complete task 0 if switching to script.js tab
  if (fileName === "script.js" && currentTask === 0 && !tasks[0].done) {
    completeTask(0);
  }
}

/**
 * Highlight the correct tab by file name.
 */
function switchTabByName(fileName) {
  var tabs = document.querySelectorAll("#top-bar .tab");
  for (var i = 0; i < tabs.length; i++) {
    if (tabs[i].getAttribute("data-file") === fileName) {
      tabs[i].classList.add("active");
    } else {
      tabs[i].classList.remove("active");
    }
  }
}

// ============================================================
// EDITOR
// ============================================================

/**
 * Render file content with line numbers in the editor.
 */
function renderEditor(fileName) {
  var lines = fileContents[fileName];
  if (!lines) {
    editorContent.innerHTML = '<span class="syn-comment">// File not found</span>';
    lineNumbers.innerHTML = '<div>1</div>';
    return;
  }

  // Line numbers
  var nums = "";
  for (var i = 0; i < lines.length; i++) {
    nums += "<div>" + (i + 1) + "</div>";
  }
  lineNumbers.innerHTML = nums;

  // Content
  editorContent.innerHTML = lines.join("\n");
}

// ============================================================
// RUN BUTTON
// ============================================================

/** Track the run state for task progression */
let runCount = 0;

/**
 * Handle the Run Project button click.
 */
function handleRun() {
  if (!gameActive) return;

  runCount++;

  // Task 1: First run triggers the task completion + a fake error
  if (currentTask === 1 && !tasks[1].done) {
    termLog("> running project...", "system");

    // Fake run button sabotage: sometimes fails on hard
    if (difficulty === "hard" && Math.random() < 0.4) {
      termLog("> Error: Build process terminated unexpectedly.", "error");
      termLog("> Try running again...", "warning");
      addChaos(5);
      triggerShake();
      return;
    }

    setTimeout(function() {
      completeTask(1);
      // Immediately show a fake error for task 2
      termLog("> Error: Unexpected token at line 7", "error");
      termLog("> TypeError: Cannot read property 'innerHTML' of null", "error");
      termLog("> Fix the error to continue.", "warning");
    }, 800);
    return;
  }

  // Task 2: Running again "fixes" the error
  if (currentTask === 2 && !tasks[2].done) {
    termLog("> running project...", "system");

    // Sabotage: might fail
    if (difficulty === "hard" && Math.random() < 0.3) {
      termLog("> Error: Segmentation fault (core dumped)", "error");
      termLog("> That wasn't supposed to happen...", "ai");
      addChaos(5);
      triggerShake();
      return;
    }

    setTimeout(function() {
      termLog("> Patching error...", "system");
      setTimeout(function() {
        termLog("> Error fixed successfully.", "success");
        completeTask(2);
        termLog("> Run the project one more time to finish.", "system");
      }, 600);
    }, 800);
    return;
  }

  // Task 3: Final run completes the project
  if (currentTask === 3 && !tasks[3].done) {
    termLog("> compiling project...", "system");

    // Sabotage: fake success trap
    if (Math.random() < 0.5) {
      triggerFakeSuccess();
      return;
    }

    // Sabotage: might fail on hard
    if (difficulty === "hard" && Math.random() < 0.35) {
      termLog("> Error: Permission denied. Are you even a developer?", "error");
      termLog("> Skill issue detected.", "ai");
      addChaos(8);
      triggerShake();
      return;
    }

    setTimeout(function() {
      termLog("> Build complete.", "success");
      completeTask(3);
    }, 1000);
    return;
  }

  // If all tasks done or no matching task
  termLog("> project already running.", "normal");
}

// ============================================================
// SABOTAGE EVENTS
// ============================================================

/**
 * Schedule the next random sabotage event.
 */
function scheduleNextEvent() {
  if (!gameActive) return;

  // Events come faster at higher chaos and on hard mode
  var baseDelay = difficulty === "hard" ? 3000 : 5000;
  var chaosReduction = chaosLevel * 20; // up to 2000ms faster
  var delay = Math.max(baseDelay - chaosReduction, 1500);

  // Add some randomness
  delay += Math.random() * 2000;

  eventTimer = setTimeout(function() {
    if (!gameActive) return;
    triggerRandomEvent();
    scheduleNextEvent();
  }, delay);
}

/**
 * Pick and trigger a random sabotage event.
 */
function triggerRandomEvent() {
  // Build the list of possible events based on chaos level
  var events = [
    eventFakeError,
    eventConsoleAI,
    eventFileNameChaos
  ];

  // Add more events as chaos rises
  if (chaosLevel >= 15) {
    events.push(eventFlicker);
    events.push(eventCursorSabotage);
  }
  if (chaosLevel >= 30) {
    events.push(eventShake);
    events.push(eventFakeFileAppear);
    events.push(eventDelayedClicks);
  }
  if (chaosLevel >= 50) {
    events.push(eventDino);
    events.push(eventFileMove);
  }
  if (chaosLevel >= 70) {
    events.push(eventFakeSuccess);
  }

  // On hard mode, add extra events earlier
  if (difficulty === "hard") {
    events.push(eventCursorSabotage);
    events.push(eventShake);
    if (chaosLevel >= 20) events.push(eventDino);
  }

  // Pick a random event
  var idx = Math.floor(Math.random() * events.length);
  events[idx]();
}

// ---- Event: Fake Errors in Console ----
function eventFakeError() {
  var errors = [
    "Error: Unexpected bug at line " + (Math.floor(Math.random() * 200) + 1),
    "Error: Motivation not found",
    "Skill issue detected",
    "TypeError: undefined is not a function (it never was)",
    "Error: coffee.exe has stopped responding",
    "Warning: Infinite loop detected in developer's brain",
    "Error: Cannot read property 'hope' of undefined",
    "SyntaxError: Unexpected token 'despair'",
    "Error: Stack overflow in patience module"
  ];
  var msg = errors[Math.floor(Math.random() * errors.length)];
  termLog("> " + msg, "error");
  addChaos(2);
}

// ---- Event: Console AI Messages ----
function eventConsoleAI() {
  var messages = [
    "You are still trying?",
    "This won't end well.",
    "Impressive persistence.",
    "I admire your stubbornness.",
    "Have you considered a different career?",
    "The code doesn't want to be fixed.",
    "I've seen better debugging from a toaster.",
    "You do realize I control everything, right?",
    "Each click brings you closer to madness.",
    "I'm not the bug. You are.",
    "sudo rm -rf /hope",
    "Task failed successfully."
  ];
  var msg = messages[Math.floor(Math.random() * messages.length)];
  termLog("> " + msg, "ai");
}

// ---- Event: File Name Chaos ----
function eventFileNameChaos() {
  var funnyNames = [
    "not_a_virus.exe", "definitely_safe.bat", "help_me.py",
    "why.html", "pain.css", "tears.js", "error.log",
    "ragequit.sh", "hope.deleted", "bug_factory.ts"
  ];

  var items = fileListEl.querySelectorAll(".file-item");
  if (items.length === 0) return;

  // Pick a random file to rename temporarily
  var idx = Math.floor(Math.random() * items.length);
  var item = items[idx];
  var original = item.textContent.trim();
  var fakeName = funnyNames[Math.floor(Math.random() * funnyNames.length)];

  item.querySelector(".file-icon").nextSibling.textContent = " " + fakeName;
  termLog("> file renamed: " + original + " -> " + fakeName, "warning");
  addChaos(2);

  // Revert after a few seconds
  setTimeout(function() {
    if (!gameActive) return;
    var dataFile = item.getAttribute("data-file");
    var icons = { "index.html": "\u{1F4C4}", "style.css": "\u{1F3A8}", "script.js": "\u2699", "README.md": "\u{1F4D6}" };
    var icon = icons[dataFile] || "\u{1F4C4}";
    item.innerHTML = '<span class="file-icon">' + icon + '</span> ' + dataFile;
  }, 4000);
}

// ---- Event: Screen Shake ----
function eventShake() {
  termLog("> earthquake.js loaded", "warning");
  triggerShake();
  addChaos(3);
}

function triggerShake() {
  var ui = document.getElementById("vscode-ui");
  ui.classList.add("shake");
  setTimeout(function() {
    ui.classList.remove("shake");
  }, 400);
}

// ---- Event: Flicker ----
function eventFlicker() {
  termLog("> display driver crashed momentarily", "warning");
  var ui = document.getElementById("vscode-ui");
  ui.classList.add("flicker");
  setTimeout(function() {
    ui.classList.remove("flicker");
  }, 600);
  addChaos(2);
}

// ---- Event: Delayed Clicks ----
function eventDelayedClicks() {
  termLog("> input lag detected (300ms)", "warning");
  document.body.classList.add("click-delay");
  addChaos(3);

  setTimeout(function() {
    document.body.classList.remove("click-delay");
    termLog("> input restored", "system");
  }, 1500);
}

// ---- Event: Cursor Sabotage ----
function eventCursorSabotage() {
  var sabotages = ["cursor-hidden", "cursor-crosshair", "cursor-wait"];
  var pick = sabotages[Math.floor(Math.random() * sabotages.length)];

  var labels = {
    "cursor-hidden": "cursor vanished",
    "cursor-crosshair": "cursor replaced with crosshair",
    "cursor-wait": "cursor stuck in loading mode"
  };

  document.body.classList.add(pick);
  termLog("> " + labels[pick], "warning");
  addChaos(3);

  setTimeout(function() {
    document.body.classList.remove(pick);
    termLog("> cursor restored", "system");
  }, 3000);
}

// ---- Event: Fake Files Appear ----
function eventFakeFileAppear() {
  var fakeNames = [
    "virus.exe", "system32.dll", "hacker.py",
    "passwords.txt", "dont_open.bat", "chaos.min.js"
  ];
  var name = fakeNames[Math.floor(Math.random() * fakeNames.length)];

  // Create fake file item
  var fakeItem = document.createElement("div");
  fakeItem.className = "file-item";
  fakeItem.setAttribute("data-file", name);
  fakeItem.innerHTML = '<span class="file-icon">&#9888;</span> ' + name;
  fakeItem.style.color = "#f44747";

  fakeItem.addEventListener("click", function() {
    termLog("> WARNING: " + name + " is not a real file!", "error");
    addChaos(3);
    triggerShake();
    fakeItem.remove();
  });

  fileListEl.appendChild(fakeItem);
  termLog("> new file appeared: " + name, "warning");
  addChaos(2);

  // Remove after a while if not clicked
  setTimeout(function() {
    if (fakeItem.parentNode) {
      fakeItem.remove();
    }
  }, 8000);
}

// ---- Event: Files Move Positions ----
function eventFileMove() {
  var items = fileListEl.querySelectorAll(".file-item");
  if (items.length < 2) return;

  // Shuffle the file list DOM elements
  var arr = Array.from(items);
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    fileListEl.appendChild(arr[j]);
  }

  termLog("> file explorer reshuffled", "warning");
  addChaos(3);
}

// ---- Event: Dino ----
function eventDino() {
  if (!dinoOverlay.classList.contains("hidden")) return; // prevent stacking

  dinoOverlay.classList.remove("hidden");
  termLog("> connection lost - offline dinosaur deployed", "error");
  addChaos(5);

  // Reset animation
  var runner = document.getElementById("dino-runner");
  runner.style.animation = "none";
  // Force reflow
  void runner.offsetWidth;
  runner.style.animation = "dinoRun 3.5s linear forwards";

  setTimeout(function() {
    dinoOverlay.classList.add("hidden");
    termLog("> connection restored", "system");
  }, 4000);
}

// ---- Event: Fake Success Trap ----
function eventFakeSuccess() {
  triggerFakeSuccess();
  addChaos(5);
}

function triggerFakeSuccess() {
  // Show "Build Successful"
  termLog("> Build Successful!", "success");

  var banner = document.createElement("div");
  banner.id = "fake-success-banner";
  banner.textContent = "Build Successful!";
  document.body.appendChild(banner);

  // After 1.5s, reveal the truth
  setTimeout(function() {
    banner.textContent = "Just kidding.";
    banner.style.background = "#4a1111";
    banner.style.color = "#f44747";
    banner.style.borderColor = "#f44747";
    termLog("> Just kidding.", "ai");
    triggerShake();

    setTimeout(function() {
      if (banner.parentNode) banner.remove();
    }, 1500);
  }, 1500);
}

// ============================================================
// WIN CONDITION
// ============================================================

/**
 * Trigger the win screen with confetti.
 */
function triggerWin() {
  gameActive = false;

  // Stop timers
  clearInterval(chaosTimer);
  clearTimeout(eventTimer);

  // Final terminal messages
  termLog("> system shutdown...", "system");
  termLog("> human persistence detected", "ai");
  termLog("> sabotage module disabled", "success");
  termLog("> PROJECT COMPLETED", "success");

  // Show win overlay after a short delay
  setTimeout(function() {
    vscodeUI.classList.add("hidden");
    winOverlay.classList.remove("hidden");
    startConfetti();
  }, 1500);
}

// ============================================================
// CONFETTI EFFECT
// ============================================================

/**
 * Draw confetti particles on the canvas.
 */
function startConfetti() {
  var canvas = document.getElementById("confetti-canvas");
  var ctx = canvas.getContext("2d");

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  var particles = [];
  var colors = ["#4ec9b0", "#569cd6", "#dcdcaa", "#ce9178", "#c586c0", "#f44747", "#6a9955"];

  // Create particles
  for (var i = 0; i < 150; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height, // start above screen
      w: Math.random() * 8 + 4,
      h: Math.random() * 6 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      speedY: Math.random() * 3 + 2,
      speedX: Math.random() * 2 - 1,
      rotation: Math.random() * 360,
      rotSpeed: Math.random() * 6 - 3
    });
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    var allDone = true;

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.y += p.speedY;
      p.x += p.speedX;
      p.rotation += p.rotSpeed;

      if (p.y < canvas.height + 20) {
        allDone = false;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (!allDone) {
      requestAnimationFrame(animate);
    }
  }

  animate();
}

// ============================================================
// WINDOW RESIZE HANDLER
// ============================================================
window.addEventListener("resize", function() {
  var canvas = document.getElementById("confetti-canvas");
  if (canvas && !winOverlay.classList.contains("hidden")) {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
});
