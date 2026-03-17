// -------------------------
// Variables & State
// -------------------------
let currentLevel = 1;
const maxLevels = 5;
let chaosLevel = 0;
let clickAttempts = 0;
let isPlaying = false;
let messageId = 1;

let chaosInterval;
let eventInterval;

// DOM Elements
const bodyContainer = document.getElementById('body-container');
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const victoryScreen = document.getElementById('victory-screen');

const startBtn = document.getElementById('start-btn');
const mainBtn = document.getElementById('main-btn');
const fakeButtonsContainer = document.getElementById('fake-buttons-container');

const chaosText = document.getElementById('chaos-text');
const chaosFill = document.getElementById('chaos-fill');
const attemptsText = document.getElementById('attempts-text');
const levelText = document.getElementById('level-text');
const mainMessage = document.getElementById('main-message');
const consoleOutput = document.getElementById('console-output');

const statusChaos = document.getElementById('status-chaos');
const statusLevel = document.getElementById('status-level');
const statusVisible = document.getElementById('status-visible');

const loadingPopup = document.getElementById('loading-popup');
const loadingFill = document.getElementById('loading-fill');
const dinoContainer = document.getElementById('dino-container');
const updatingScreen = document.getElementById('updating-screen');
const levelPopup = document.getElementById('level-popup');
const levelPopupText = document.getElementById('level-popup-text');
const skipBtn = document.getElementById('skip-btn');

// -------------------------
// Core Functions
// -------------------------
function logMessage(text, colorClass = 'text-green-400') {
  const msgDiv = document.createElement('div');
  msgDiv.className = `break-words ${colorClass}`;
  msgDiv.textContent = `[${messageId++}] ${text}`;
  consoleOutput.appendChild(msgDiv);
  if (consoleOutput.children.length > 7) {
    consoleOutput.removeChild(consoleOutput.firstChild);
  }
  consoleOutput.scrollTop = consoleOutput.scrollHeight;
}

function changeMessage(msg) {
  mainMessage.textContent = msg;
}

function updateChaos(amount) {
  if (!isPlaying) return;
  chaosLevel = Math.min(100, chaosLevel + amount);
  chaosText.textContent = chaosLevel + '%';
  chaosFill.style.width = chaosLevel + '%';
  statusChaos.textContent = chaosLevel + '%';
}

function startGame() {
  // Hide start screen, show game screen
  startScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  
  isPlaying = true;
  logMessage('> Game started. Sabotage module activated.');
  logMessage('> Initializing website defenses...');

  // Chaos Passive Increase
  chaosInterval = setInterval(() => {
    updateChaos(2);
  }, 3000);

  // Random Event Loop
  checkEventLoop();
}

function startNextLevel() {
  currentLevel++;
  chaosLevel = 0;
  clickAttempts = 0;
  
  levelText.innerHTML = `${currentLevel}<span class="text-sm text-gray-500">/${maxLevels}</span>`;
  statusLevel.textContent = currentLevel;
  attemptsText.textContent = '0';
  chaosText.textContent = '0%';
  chaosFill.style.width = '0%';
  statusChaos.textContent = '0%';
  
  mainBtn.style.left = '45%';
  mainBtn.style.top = '45%';
  
  logMessage(`> system: Advancing to Level ${currentLevel}... Defenses upgraded.`, 'text-pink-400');
  
  isPlaying = true;
  // Restart intervals
  chaosInterval = setInterval(() => {
    updateChaos(2);
  }, 3000);
  checkEventLoop();
}

function checkEventLoop() {
  if (!isPlaying) return;

  // Base timeout gets faster at higher levels
  let baseTimeout = 5000 - (currentLevel * 500);
  let nextEventTime = Math.max(baseTimeout - (chaosLevel * 30), 1000);
  
  eventInterval = setTimeout(() => {
    // Trigger events regardless of chaos, but frequency is still controlled by level/chaos
    triggerRandomEvent();
    checkEventLoop(); // queue next
  }, nextEventTime);
}

// -------------------------
// Button Logic
// -------------------------
if(startBtn) {
  startBtn.addEventListener('click', startGame);
}

if(mainBtn) {
  mainBtn.addEventListener('mouseenter', () => {
    if (!isPlaying) return;
    
    const randomX = Math.random() * 80 + 10;
    const randomY = Math.random() * 80 + 10;
    
    mainBtn.style.left = randomX + '%';
    mainBtn.style.top = randomY + '%';
    
    clickAttempts++;
    attemptsText.textContent = clickAttempts;
    
    // Level scaling: higher level = more chaos added per hover
    let chaosToAdd = 2 + currentLevel; 
    updateChaos(chaosToAdd);
    logMessage('> button: Escape sequence initiated', 'text-yellow-400');
  });

  mainBtn.addEventListener('click', () => {
    winLevel();
  });
}

if(skipBtn) {
  skipBtn.addEventListener('click', () => {
    logMessage('> system: Unknown terminal override. Skipping protocol...', 'text-pink-400');
    winLevel();
  });
}

function winLevel() {
  if (!isPlaying) return;
  isPlaying = false;
  clearInterval(chaosInterval);
  clearTimeout(eventInterval);

  if (currentLevel < maxLevels) {
    // Show intermediate level popup
    logMessage(`> system: Level ${currentLevel} breached.`, 'text-pink-400');
    levelPopup.classList.remove('hidden');
    
    const messages = [
      "Prepare for increased hostility...",
      "The website is adapting...",
      "Security measures intensifying...",
      "Maximum defense protocols engaged..."
    ];
    levelPopupText.textContent = messages[currentLevel - 1];

    setTimeout(() => {
      levelPopup.classList.add('hidden');
      startNextLevel();
    }, 3000);
  } else {
    // Final Victory
    gameScreen.classList.add('hidden');
    victoryScreen.classList.remove('hidden');
    
    logMessage('> sabotage: Module disabled');
    logMessage('> system: Human persistence detected. Terminating.');

    createConfetti();
  }
}

// -------------------------
// Sabotage Events
// -------------------------
function triggerRandomEvent() {
  // Filter events based on current level progress
  let availableEvents = [roastMessage, buttonShrink]; // Level 1
  
  if (currentLevel >= 2) {
    availableEvents.push(darkModeFlicker, lagSimulation);
  }
  if (currentLevel >= 3) {
    availableEvents.push(slowCursor, fakeSystemUpdate, fakeError);
  }
  if (currentLevel >= 4) {
    availableEvents.push(multiplyButtons, fakeLoading);
  }
  if (currentLevel >= 5) {
    availableEvents.push(dinoEasterEgg);
  }

  const event = availableEvents[Math.floor(Math.random() * availableEvents.length)];
  event();
}

function fakeSystemUpdate() {
  changeMessage('⚠️ System Update Required. Estimated time: 97 years.');
  logMessage('> system.log: Forcing update sequence...', 'text-orange-400');
  
  mainBtn.classList.add('hidden');
  updatingScreen.classList.remove('hidden');
  statusVisible.textContent = 'No';
  statusVisible.className = 'text-red-400';

  setTimeout(() => {
    mainBtn.classList.remove('hidden');
    updatingScreen.classList.add('hidden');
    changeMessage('Update cancelled. For now...');
    logMessage('> User interrupted update. Attempting again soon.');
    statusVisible.textContent = 'Yes';
    statusVisible.className = 'text-green-400';
  }, 2000);
}

function fakeError() {
  changeMessage('❌ Error: Skill issue detected.');
  logMessage('> error: Developer.getSkill() returned NULL', 'text-red-400');
  bodyContainer.classList.add('animate-shake');
  setTimeout(() => bodyContainer.classList.remove('animate-shake'), 500);
  updateChaos(5);
}

function multiplyButtons() {
  changeMessage('🎭 Which one is real? Good luck!');
  logMessage('> security: Multiple targets deployed');
  
  fakeButtonsContainer.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const fakeBtn = document.createElement('button');
    fakeBtn.className = "absolute px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white font-bold text-lg rounded-lg opacity-80 cursor-pointer";
    fakeBtn.style.left = (Math.random() * 80 + 10) + '%';
    fakeBtn.style.top = (Math.random() * 80 + 10) + '%';
    fakeBtn.textContent = "Finish Project";
    
    fakeBtn.addEventListener('click', () => {
      changeMessage('😂 Nice try! That was a fake button!');
      logMessage('> security: Fake button clicked.', 'text-red-400');
      updateChaos(5);
      bodyContainer.classList.add('animate-shake');
      setTimeout(() => bodyContainer.classList.remove('animate-shake'), 500);
      fakeBtn.remove();
    });
    
    fakeButtonsContainer.appendChild(fakeBtn);
  }

  setTimeout(() => {
    fakeButtonsContainer.innerHTML = '';
  }, 4000);
}

function slowCursor() {
  changeMessage('🐌 Cursor slow mode / Confusion activated!');
  logMessage('> mouse_driver: Speed reduced, mapping corrupted', 'text-yellow-400');
  bodyContainer.classList.add('cursor-slow');
  setTimeout(() => {
    bodyContainer.classList.remove('cursor-slow');
    changeMessage('Speed restored. You\'re welcome.');
    logMessage('> mouse_driver: Speed restored');
  }, 3000);
}

function lagSimulation() {
  changeMessage('📡 Internet lag detected...');
  logMessage('> network: Simulating slow WiFi...');
  setTimeout(() => {
    mainBtn.style.left = (Math.random() * 80 + 10) + '%';
    mainBtn.style.top = (Math.random() * 80 + 10) + '%';
    logMessage('> network: Button teleported due to lag');
  }, 1500);
}

function darkModeFlicker() {
  changeMessage('💡 The lights are haunted.');
  logMessage('> ui: Corruption detected in visual layer');
  bodyContainer.classList.add('animate-glitch');
  setTimeout(() => bodyContainer.classList.remove('animate-glitch'), 300);
}

function buttonShrink() {
  changeMessage('📉 Button shrinking...');
  logMessage('> ui: Reducing click probability...');
  mainBtn.style.transform = 'scale(0.3)';
  setTimeout(() => {
    mainBtn.style.transform = 'scale(1)';
    logMessage('> ui: Button scale restored');
  }, 3000);
}

function fakeLoading() {
  changeMessage('💾 Saving project...');
  logMessage('> filesystem: Initiating save sequence...');
  loadingPopup.classList.remove('hidden');
  
  let progress = 0;
  const interval = setInterval(() => {
    progress += Math.random() * 30;
    if (progress >= 95) {
      progress = 100;
      clearInterval(interval);
      setTimeout(() => {
        loadingPopup.classList.add('hidden');
        logMessage('> filesystem: Save complete (file was never actually saved)');
      }, 1000);
    }
    loadingFill.style.width = progress + '%';
  }, 300);
}

function dinoEasterEgg() {
  changeMessage('🦖 Connection lost. Launching offline mode.');
  logMessage('> network: Connection timeout - Chrome dinosaur deployed');
  dinoContainer.classList.remove('hidden');
  setTimeout(() => {
    dinoContainer.classList.add('hidden');
  }, 4000);
}

function roastMessage() {
  const roasts = [
    '404: Motivation Not Found',
    'The website is disappointed in you.',
    'Have you tried debugging yourself?',
    'You almost had it... almost.',
    'This is why we can\'t have nice things.',
    'Skill issue tbh.',
    'Process.quit() recommended.'
  ];
  const roast = roasts[Math.floor(Math.random() * roasts.length)];
  changeMessage(roast);
  logMessage(`> browser.ai: ${roast}`, 'text-orange-400');
}

// -------------------------
// Victory Visuals
// -------------------------
function createConfetti() {
  const container = document.getElementById('confetti-container');
  container.classList.remove('hidden');
  const colors = ['#06b6d4', '#a855f7', '#ec4899', '#10b981', '#f59e0b'];
  
  for (let i = 0; i < 50; i++) {
    const piece = document.createElement('div');
    piece.className = 'absolute w-3 h-3 animate-confetti';
    piece.style.left = Math.random() * 100 + '%';
    piece.style.top = '-10px';
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDelay = (Math.random() * 2) + 's';
    piece.style.animationDuration = (3 + Math.random() * 2) + 's';
    container.appendChild(piece);
  }
}
