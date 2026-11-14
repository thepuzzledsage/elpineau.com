'use strict';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const keysEl = document.getElementById('keys');
const controlsEl = document.getElementById('controls');
const W = 480, H = 270;
const RES = 3; // render at 3x internal resolution so text stays sharp when scaled up
canvas.width = W * RES;
canvas.height = H * RES;
ctx.setTransform(RES, 0, 0, RES, 0, 0);
ctx.imageSmoothingEnabled = false;

function resize() {
  // Reserve room below the canvas for the buttons, so they are never cut off.
  const reserved = (controlsEl ? controlsEl.offsetHeight : 0) + (keysEl ? keysEl.offsetHeight : 0) + 32;
  const availH = Math.max(120, window.innerHeight - reserved);
  const scale = Math.min(window.innerWidth / W, availH / H);
  canvas.style.width = Math.floor(W * scale) + 'px';
  canvas.style.height = Math.floor(H * scale) + 'px';
}
window.addEventListener('resize', resize);
resize();

function px(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x | 0, y | 0, w | 0, h | 0); }
function text(str, x, y, size, color, align) {
  ctx.fillStyle = color; ctx.font = 'bold ' + size + 'px monospace';
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y);
}

// --- Locked word list (only these words, one at a time) ---
const WORDS = ('maze wheel grind treadmill loop cycle chase rush trap cage spin race rat hustle scramble crowd noise pressure clock deadline ' +
  'alone quiet still silence solitude inward shell shield wall guard armor ice frozen cold closed locked private distant retreat withdraw focus patience breathe hold keep protect endure survive persist steady calm').split(' ');

// --- Beat / typing state ---
const BPM = 69, BEAT = 60 / BPM, WINDOW = 0.21; // seconds either side of the beat
const STAGES = ['ASLEEP', 'STIRRING', 'HALF AWAKE', 'AWAKE'];
let audio = null, running = false, over = false, stopped = false;
let stage = 0, misses = 0, feedback = '', feedbackUntil = 0;
let word = '', letterIdx = 0, results = [], lastWord = '';
let slot = null; // {ch, beatTime, resolved}

function pickWord() {
  do { word = WORDS[Math.floor(Math.random() * WORDS.length)]; } while (word === lastWord);
  lastWord = word; letterIdx = 0; results = word.split('').map(() => '');
  buildKeys();
}
function buildKeys() {
  keysEl.innerHTML = '';
  word.split('').forEach((ch) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = ch.toUpperCase();
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); handleLetter(ch); });
    keysEl.appendChild(b);
  });
  resize();
}
function newSlot(beatTime) {
  if (letterIdx >= word.length) pickWord();
  slot = { ch: word[letterIdx], beatTime, resolved: false };
}
function resolve(hit) {
  if (!slot || slot.resolved) return;
  slot.resolved = true;
  results[letterIdx] = hit ? 'hit' : 'miss';
  feedback = hit ? 'HIT' : 'MISS';
  feedbackUntil = performance.now() + 260;
  if (!hit) {
    misses++;
    if (misses % 3 === 0 && stage < 3) { stage++; if (stage === 3) { over = true; running = false; } }
  }
  letterIdx++;
  if (!over) newSlot(slot.beatTime + BEAT);
}
function handleLetter(ch) {
  if (over || stopped) return;
  if (!running) { startGame(); return; }
  if (!slot || slot.resolved) return;
  const dt = audio.currentTime - slot.beatTime;
  if (Math.abs(dt) > WINDOW) resolve(false);       // off-beat
  else if (ch.toLowerCase() !== slot.ch) resolve(false); // wrong letter
  else resolve(true);
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (/^[a-zA-Z]$/.test(e.key)) handleLetter(e.key);
});
canvas.addEventListener('pointerdown', () => { if (!running && !over && !stopped) startGame(); });
document.getElementById('stopBtn').addEventListener('click', () => {
  if (!running) return;
  running = false; stopped = true;
  if (audio) audio.suspend();
});
document.getElementById('restartBtn').addEventListener('click', () => { stopped = false; startGame(); });

// --- Generated beat loop (Web Audio) ---
function playBeat(t, n) {
  const kick = audio.createOscillator(), kg = audio.createGain();
  kick.frequency.setValueAtTime(150, t); kick.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  kg.gain.setValueAtTime(0.55, t); kg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  kick.connect(kg).connect(audio.destination); kick.start(t); kick.stop(t + 0.18);
  const hat = audio.createOscillator(), hg = audio.createGain();
  hat.type = 'square'; hat.frequency.value = 6200;
  hg.gain.setValueAtTime(0.06, t + BEAT / 2); hg.gain.exponentialRampToValueAtTime(0.001, t + BEAT / 2 + 0.05);
  hat.connect(hg).connect(audio.destination); hat.start(t + BEAT / 2); hat.stop(t + BEAT / 2 + 0.06);
  const bass = audio.createOscillator(), bg = audio.createGain();
  bass.type = 'triangle'; bass.frequency.value = [55, 55, 65.4, 49][n % 4];
  bg.gain.setValueAtTime(0.16, t); bg.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
  bass.connect(bg).connect(audio.destination); bass.start(t); bass.stop(t + 0.32);
}
let beatCount = 0, nextSoundBeat = 0;
function scheduleAudio() {
  if (!audio) return;
  while (nextSoundBeat < audio.currentTime + 0.25) {
    if (nextSoundBeat >= audio.currentTime - 0.05) playBeat(Math.max(nextSoundBeat, audio.currentTime), beatCount);
    beatCount++; nextSoundBeat += BEAT;
  }
}
function startGame() {
  if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  pickWord(); stage = 0; misses = 0; over = false; stopped = false; running = true;
  const t0 = audio.currentTime + 0.6;
  nextSoundBeat = t0; beatCount = 0;
  newSlot(t0);
}

// --- Drawing ---
function drawSid(s) {
  // Passenger LEFT — lanky, blond slick hair, teal shirt. Pose rises with stage.
  const lift = [0, 5, 13, 22][s], eye = s;
  px(78, 148 - lift, 28, 26, '#eec39a');           // narrower face
  px(78, 148 - lift, 28, 8, '#d9b84a');            // blond slick hair
  px(78, 148 - lift, 6, 20, '#d9b84a');
  px(104, 160 - lift, 5, 4, '#eec39a');            // pointy nose
  if (eye === 0) px(85, 161 - lift, 12, 3, '#171b30');
  else if (eye === 1) { px(85, 161 - lift, 5, 3, '#171b30'); px(97, 161 - lift, 5, 2, '#171b30'); }
  else { px(85, 159 - lift, 5, 5, '#171b30'); px(98, 159 - lift, 5, 5, '#e8ecff'); px(99, 160 - lift, 3, 3, '#171b30'); }
  px(66, 174 - lift, 54, 50, '#2f7f7a'); px(66, 174 - lift, 54, 9, '#256662'); // teal shirt, slimmer body
  px(66, 192 - lift, 54, 4, '#e8ecff');
  if (s === 1) px(60, 198, 9, 6, '#eec39a'); // stirring hand twitch
}
function drawCooler(x, y) {
  px(x, y, 84, 62, '#dfe9f5'); px(x, y, 84, 14, '#9fc3e8'); px(x + 8, y + 22, 68, 32, '#bfe0ff');
  px(x + 34, y + 28, 16, 14, '#e33e4e'); px(x + 30, y + 32, 24, 10, '#e33e4e'); px(x + 38, y + 42, 8, 8, '#e33e4e');
}
function drawScene() {
  // The cab itself: roof, pillars, windshield with road, dash, doors, seats.
  px(0, 0, W, H, '#141830');
  // Through the windshield: night sky, hills, road narrowing to a vanishing point
  px(30, 16, 420, 100, '#1d2c52');
  px(30, 16, 420, 26, '#16223f');
  ctx.fillStyle = '#2c4470';
  ctx.beginPath(); ctx.moveTo(30, 72); ctx.lineTo(150, 48); ctx.lineTo(250, 64); ctx.lineTo(360, 46); ctx.lineTo(450, 70); ctx.lineTo(450, 84); ctx.lineTo(30, 84); ctx.fill();
  ctx.fillStyle = '#39496e';
  ctx.beginPath(); ctx.moveTo(170, 116); ctx.lineTo(232, 78); ctx.lineTo(252, 78); ctx.lineTo(330, 116); ctx.fill(); // road
  px(238, 104, 6, 10, '#d8c56a'); px(240, 90, 4, 8, '#d8c56a'); px(241, 81, 3, 5, '#d8c56a'); // lane marks
  px(70, 62, 5, 34, '#0f1526'); px(66, 58, 13, 6, '#ffd94a');   // streetlight left
  px(404, 62, 5, 34, '#0f1526'); px(400, 58, 13, 6, '#ffd94a'); // streetlight right
  // Cab frame: roof lining, sun visors, chunky A-pillars, side mirrors
  px(0, 0, W, 14, '#2c3358'); px(0, 0, W, 4, '#3d4670');
  px(52, 14, 92, 12, '#232842'); px(336, 14, 92, 12, '#232842'); // sun visors
  px(0, 0, 30, 168, '#2c3358'); px(450, 0, 30, 168, '#2c3358'); // A-pillars
  px(0, 0, 10, 168, '#3d4670'); px(470, 0, 10, 168, '#3d4670');
  px(2, 52, 22, 30, '#171c33'); px(456, 52, 22, 30, '#171c33'); // side mirrors
  px(5, 55, 16, 20, '#4a90c2'); px(459, 55, 16, 20, '#4a90c2');
  // Ribbon hanging from the rear-view mirror, top centre
  px(222, 10, 36, 13, '#171c33'); px(225, 12, 30, 9, '#4a90c2');
  px(236, 23, 8, 8, '#c9333e');
  px(228, 27, 10, 14, '#c9333e'); px(242, 27, 10, 14, '#c9333e'); // ribbon tails
  px(233, 24, 14, 8, '#e04a56');                                    // ribbon bow
  // Dashboard: padded top, glovebox (left), vents + radio (centre), gauges (right, at the wheel)
  px(0, 116, W, 48, '#2c3358'); px(0, 116, W, 7, '#454f7d'); px(0, 158, W, 6, '#171c33');
  px(34, 128, 104, 26, '#232842'); px(38, 132, 96, 3, '#454f7d'); // glovebox + seam
  px(196, 126, 12, 18, '#171c33'); px(216, 126, 12, 18, '#171c33'); px(236, 126, 12, 18, '#171c33'); // vents
  px(198, 148, 48, 10, '#10231c'); px(202, 151, 28, 4, '#5dd65d'); // radio display
  ctx.strokeStyle = '#e8ecff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(352, 138, 11, 0, Math.PI * 2); ctx.arc(380, 138, 13, 0, Math.PI * 2); ctx.arc(406, 138, 11, 0, Math.PI * 2); ctx.stroke();
  px(379, 138, 8, 2, '#e33e4e');
  // Door panels with handles, floor, centre console, seat backs + headrests
  px(0, 164, 34, 106, '#232842'); px(446, 164, 34, 106, '#232842');
  px(6, 196, 22, 5, '#8a93ad'); px(452, 196, 22, 5, '#8a93ad'); // door handles
  px(0, 164, W, 106, '#171b30'); px(0, 164, 34, 106, '#232842'); px(446, 164, 34, 106, '#232842');
  px(168, 226, 106, 44, '#1d2340'); px(176, 232, 90, 6, '#313a5e'); // centre console between seats
  px(34, 172, 154, 98, '#2c3358'); px(292, 172, 154, 98, '#2c3358'); // seat backs
  px(58, 140, 62, 30, '#232842'); px(322, 138, 68, 30, '#232842');   // headrests

  if (over) {
    // Payoff: Sly Sid sits up delighted holding the cooler; Newman horrified.
    drawSid(3);
    px(96, 196, 12, 8, '#eec39a');
    drawCooler(104, 196);
    px(336, 136, 42, 26, '#a06a42'); px(336, 136, 42, 9, '#14121e'); px(336, 156, 42, 6, '#14121e');
    px(346, 148, 6, 6, '#e8ecff'); px(347, 149, 3, 3, '#171b30');
    px(364, 148, 6, 6, '#e8ecff'); px(365, 149, 3, 3, '#171b30');
    px(354, 158, 8, 6, '#171b30'); // horrified open mouth
    px(324, 162, 70, 62, '#7a3f3f'); px(324, 162, 70, 10, '#633232');
    px(316, 170, 10, 30, '#d9b08c'); px(392, 170, 10, 30, '#d9b08c'); // hands up
    text('SLY SID GOT THE HEART', W / 2, 40, 17, '#e33e4e');
    text('GAME OVER', W / 2, 64, 13, '#e8ecff');
    return;
  }

  drawSid(stage);
  drawCooler(177, 170); // centred (x 177-261, centre 219) between Sid's and Newman's bodies, on the console
  // Newman — driver, RIGHT: broader build, dark curly hair + beard, maroon shirt
  px(336, 136, 42, 26, '#a06a42'); px(336, 136, 42, 9, '#14121e'); // head + hair
  px(336, 156, 42, 6, '#14121e');                                  // beard
  px(364, 149, 5, 4, '#171b30');
  px(318, 162, 82, 62, '#7a3f3f'); px(318, 162, 82, 10, '#633232'); px(350, 172, 14, 10, '#e8ecff'); // maroon shirt + collar
  px(328, 196, 36, 11, '#a06a42');
  ctx.strokeStyle = '#0d0f1f'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(382, 204, 27, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#4a5178'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(382, 204, 27, 0, Math.PI * 2); ctx.stroke();
  px(379, 179, 6, 50, '#4a5178'); px(357, 201, 50, 6, '#4a5178'); px(376, 198, 12, 12, '#232842');

  // Beat pulse + word + stage HUD
  if (audio && running && slot) {
    const phase = 1 - Math.min(1, Math.abs(audio.currentTime - slot.beatTime) / BEAT);
    ctx.strokeStyle = '#d8c56a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(W / 2, 46, 8 + phase * 7, 0, Math.PI * 2); ctx.stroke();
  }
  if (stopped) { text('STOPPED', W / 2, 42, 20, '#ffd94a'); text('PRESS RESTART TO GO AGAIN', W / 2, 66, 11, '#9fc3e8'); }
  else if (!running && !over) { text('NEW MAN', W / 2, 42, 20, '#e8ecff'); text('TAP OR PRESS A LETTER TO START', W / 2, 66, 11, '#9fc3e8'); }
  if (running && word) {
    const startX = W / 2 - (word.length * 18) / 2;
    word.split('').forEach((ch, i) => {
      const col = results[i] === 'hit' ? '#5dd65d' : results[i] === 'miss' ? '#e33e4e' : i === letterIdx ? '#ffd94a' : '#e8ecff';
      text(ch.toUpperCase(), startX + i * 18 + 9, 46, 19, col);
      if (i === letterIdx) {
        px(startX + i * 18 + 2, 58, 14, 3, '#ffd94a');
        if (audio) {
          // Incoming-beat cue: ring closes on the next letter as its beat arrives.
          const p = Math.max(0, Math.min(1, 1 - (slot.beatTime - audio.currentTime) / BEAT));
          const inWindow = Math.abs(audio.currentTime - slot.beatTime) <= WINDOW;
          ctx.strokeStyle = inWindow ? '#5dd65d' : '#ffd94a';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(startX + i * 18 + 9, 46, 27 - 15 * p, 0, Math.PI * 2); ctx.stroke();
          // Beat track: dot travels to the target line exactly on the beat.
          px(W / 2 - 70, 72, 140, 2, '#313a5e');
          px(W / 2 + 68, 66, 3, 14, inWindow ? '#5dd65d' : '#ffd94a');
          px(W / 2 - 70 + 137 * p, 69, 7, 7, inWindow ? '#5dd65d' : '#e8ecff');
        }
      }
    });
    if (letterIdx + 1 < word.length) text('NEXT ' + word[letterIdx + 1].toUpperCase(), W / 2, 96, 10, '#9fc3e8');
  }
  if (performance.now() < feedbackUntil) text(feedback, W / 2, 82, 13, feedback === 'HIT' ? '#5dd65d' : '#e33e4e');
  text('SLY SID: ' + STAGES[stage], 78, 132, 10, stage === 0 ? '#9fc3e8' : '#ffd94a', 'left');
  for (let i = 0; i < 3; i++) px(392 + i * 14, 128, 10, 8, i < (misses % 3) ? '#e33e4e' : '#313a5e');
}

function frame() {
  try {
    if (running && audio) {
      scheduleAudio();
      if (slot && !slot.resolved && audio.currentTime > slot.beatTime + WINDOW) resolve(false); // beat passed unplayed
    }
    drawScene();
  } finally { requestAnimationFrame(frame); }
}
pickWord();
requestAnimationFrame(frame);
