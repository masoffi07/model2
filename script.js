// State Data Pemain (Sampel Awal)
let players = [
    { name: "Kelompok Aisyah (1)", type: "kelompok", score: 0 },
    { name: "Kelompok Umar (2)", type: "kelompok", score: 0 },
    { name: "Ahmad", type: "individu", score: 0 },
    { name: "Siti", type: "individu", score: 0 }
];

let activeTab = 'kelompok'; // Tab aktif default
let activePlayerIndex = 0; // Index global pemain aktif

// State Gameplay
let gameTimerInterval = null;
let gameTimeLeft = 60;
const WINNING_SCORE = 100;

// State Slot Picker
let isPicking = false;

/* ================= WEB AUDIO API & SPEECH SYNTHESIS ================= */
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'correct') {
        // Suara Ting/Chime Gembira
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, audioCtx.currentTime);
        osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
    } else if (type === 'wrong') {
        // Suara Buzz Rendah
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
    } else if (type === 'tick') {
        // Suara Detik Kayu/Ketik
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
    } else if (type === 'warning-tick') {
        // Suara Detik Waktu Kritis 10 Detik
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 High
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.08);
    } else if (type === 'victory') {
        // Suara Terompet Kemenangan
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, audioCtx.currentTime);
        osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.2);
        osc.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.4);
        gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.8);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.8);
    }
}

// FUNGSI PELAFALAN SUARA BAHASA ARAB FASIH (TTS)
function speakArabic(text) {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel(); // Hentikan suara sebelumnya jika ada
        const msg = new SpeechSynthesisUtterance(text);
        msg.lang = 'ar-SA';
        msg.rate = 0.85; // Kecepatan jelas
        window.speechSynthesis.speak(msg);
    }
}

/* ================= MANAJEMEN TAB & PEMAIN ================= */
window.onload = () => {
    renderScoreTable();
    selectPlayer(0);
};

function switchScoreTab(type) {
    activeTab = type;
    document.getElementById('tab-btn-kelompok').classList.toggle('active', type === 'kelompok');
    document.getElementById('tab-btn-individu').classList.toggle('active', type === 'individu');
    renderScoreTable();
}

function addPlayer() {
    const input = document.getElementById('input-player-name');
    const type = document.getElementById('input-player-type').value;
    const rawValue = input.value.trim();

    if (rawValue !== "") {
        const names = rawValue.split(',').map(n => n.trim()).filter(n => n !== "");
        names.forEach(name => {
            players.push({ name: name, type: type, score: 0 });
        });
        input.value = "";
        switchScoreTab(type);
    } else {
        alert("Ketik nama terlebih dahulu!");
    }
}

function renderScoreTable() {
    const tbody = document.getElementById('player-table-body');
    tbody.innerHTML = "";

    const filtered = players.filter(p => p.type === activeTab);

    document.getElementById('count-kelompok').innerText = players.filter(p => p.type === 'kelompok').length;
    document.getElementById('count-individu').innerText = players.filter(p => p.type === 'individu').length;

    filtered.forEach((player) => {
        const globalIndex = players.indexOf(player);
        const tr = document.createElement('tr');
        tr.className = `player-row ${activePlayerIndex === globalIndex ? 'selected' : ''}`;
        
        tr.innerHTML = `
            <td>${player.name}</td>
            <td><strong>${player.score}</strong></td>
            <td>
                <button class="btn btn-select" onclick="selectPlayer(${globalIndex})">
                    ${activePlayerIndex === globalIndex ? '✓ Dipilih' : 'Pilih'}
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function selectPlayer(globalIndex) {
    if (players.length === 0) return;
    activePlayerIndex = globalIndex;
    const player = players[globalIndex];
    document.getElementById('current-player-tag').innerText = `${player.name} (${player.type.toUpperCase()})`;
    
    if (activeTab !== player.type) {
        switchScoreTab(player.type);
    } else {
        renderScoreTable();
    }
}

/* ================= NAVIGASI & ARENA GAMEPLAY ================= */
function launchGame(zoneType) {
    if (activePlayerIndex === null || players.length === 0) {
        alert("Pilih nama pemain terlebih dahulu!");
        return;
    }
    switchView('view-gameplay');
    setupGameZone(zoneType);
}

function switchView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
    
    if (viewId === 'view-dashboard') {
        stopGameTimer();
        renderScoreTable();
    }
}

function setupGameZone(zoneType) {
    const player = players[activePlayerIndex];
    
    document.getElementById('hud-player-name').innerText = player.name;
    document.getElementById('hud-player-score').innerText = `${player.score} / ${WINNING_SCORE}`;
    document.getElementById('game-feedback').innerText = '';
    document.getElementById('hud-timer-box').classList.remove('danger-time');

    startGameTimer(60); // 60 detik

    const arenaEl = document.getElementById('game-arena');
    if (zoneType === 'mufrodat') {
        document.getElementById('active-game-title').innerText = "🧩 Zona 1: Teka-Teki Kartu Memori";
        loadMemoryGame(arenaEl);
    } else {
        document.getElementById('active-game-title').innerText = "Zona Permainan";
        arenaEl.innerHTML = `<p style="margin-top:2rem;">Modul game ini siap dikembangkan.</p>`;
    }
}

/* ================= TIMER & LOGIKA SKOR ================= */
function startGameTimer(seconds) {
    stopGameTimer();
    gameTimeLeft = seconds;
    document.getElementById('hud-timer-display').innerText = `${gameTimeLeft} detik`;

    gameTimerInterval = setInterval(() => {
        gameTimeLeft--;
        document.getElementById('hud-timer-display').innerText = `${gameTimeLeft} detik`;

        // EFEK SUARA WAKTU MENIPIS (10 DETIK MUNDUR)
        if (gameTimeLeft <= 10 && gameTimeLeft > 0) {
            playSound('warning-tick');
            document.getElementById('hud-timer-box').classList.add('danger-time');
        }

        if (gameTimeLeft <= 0) {
            stopGameTimer();
            playSound('wrong');
            speakArabic("انْتَهَى الوَقْتُ"); // Waktu Habis (Intaha al-waqt)
            alert(`⏱️ WAKTU HABIS! Permainan berakhir untuk ${players[activePlayerIndex].name}. Total Skor: ${players[activePlayerIndex].score}`);
            switchView('view-dashboard');
        }
    }, 1000);
}

function stopGameTimer() {
    if (gameTimerInterval) clearInterval(gameTimerInterval);
}

function updateScore(points) {
    const player = players[activePlayerIndex];
    player.score += points;

    document.getElementById('hud-player-score').innerText = `${player.score} / ${WINNING_SCORE}`;

    if (player.score >= WINNING_SCORE) {
        stopGameTimer();
        playSound('victory');
        speakArabic("مُـمْتَاز! مَبْرُوك عَلَى الفَوْزِ"); // ممتاز! مبروك على الفوز (Luar biasa! Selamat atas kemenangannya)
        setTimeout(() => {
            alert(`🎉 SELAMAT! ${player.name} BERHASIL MENCAPAI SKOR 100! 🏆`);
            switchView('view-dashboard');
        }, 500);
    }
}

/* ================= GAMEPLAY KARTU MEMORI ================= */
const memoryData = [
    { ar: 'مَدْرَسَةٌ', id: 'Sekolah' },
    { ar: 'كِتَابٌ', id: 'Buku' },
    { ar: 'أُسْتَاذٌ', id: 'Guru' },
    { ar: 'قَلَمٌ', id: 'Pena' }
];
let flippedCards = [];

function loadMemoryGame(container) {
    flippedCards = [];
    container.innerHTML = '';

    let cards = [];
    memoryData.forEach((item, index) => {
        cards.push({ id: index, text: item.ar });
        cards.push({ id: index, text: item.id });
    });

    cards.sort(() => Math.random() - 0.5);

    const grid = document.createElement('div');
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(130px, 1fr))';
    grid.style.gap = '1rem';

    cards.forEach((cardData) => {
        const card = document.createElement('div');
        card.style.background = '#0d9488';
        card.style.color = 'white';
        card.style.height = '95px';
        card.style.borderRadius = '10px';
        card.style.display = 'flex';
        card.style.alignItems = 'center';
        card.style.justifyContent = 'center';
        card.style.fontSize = '1.3rem';
        card.style.cursor = 'pointer';
        card.style.fontWeight = 'bold';
        card.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
        card.innerText = '❓';

        card.dataset.id = cardData.id;
        card.dataset.text = cardData.text;

        card.onclick = () => flipCard(card);
        grid.appendChild(card);
    });

    container.appendChild(grid);
}

function flipCard(card) {
    if (flippedCards.length < 2 && !card.dataset.matched && !flippedCards.includes(card)) {
        playSound('tick');
        card.innerText = card.dataset.text;
        card.style.background = '#f59e0b';
        flippedCards.push(card);

        if (flippedCards.length === 2) {
            const [c1, c2] = flippedCards;
            const fb = document.getElementById('game-feedback');

            if (c1.dataset.id === c2.dataset.id) {
                // JAWABAN BENAR + SUARA BAHASA ARAB BENAR
                playSound('correct');
                speakArabic("أَحْسَنْتَ! إِجَابَةٌ صَحِيحَةٌ"); // Bagus sekali! Jawaban benar
                
                c1.style.background = '#22c55e';
                c2.style.background = '#22c55e';
                c1.dataset.matched = 'true';
                c2.dataset.matched = 'true';
                flippedCards = [];

                fb.className = 'feedback success';
                fb.innerText = `✨ أَحْسَنْتَ! (Jawaban Benar) Skor +25 untuk ${players[activePlayerIndex].name}`;
                updateScore(25);
            } else {
                // JAWABAN SALAH + SUARA BAHASA ARAB SALAH
                playSound('wrong');
                speakArabic("حَاوِلْ مَرَّةً أُخْرَى! إِجَابَةٌ خَاطِئَةٌ"); // Coba lagi! Jawaban salah
                
                fb.className = 'feedback error';
                fb.innerText = '❌ إِجَابَةٌ خَاطِئَةٌ (Jawaban Salah! Skor Tidak Bertambah)';
                
                setTimeout(() => {
                    c1.innerText = '❓';
                    c2.innerText = '❓';
                    c1.style.background = '#0d9488';
                    c2.style.background = '#0d9488';
                    flippedCards = [];
                }, 1200);
            }
        }
    }
}

/* ================= LOGIKA KOTAK ACAK (SLOT MACHINE PICKER) ================= */
function openPickerModal() {
    const list = players.filter(p => p.type === activeTab);
    if (list.length < 2) {
        alert(`Minimal harus ada 2 nama di tab ${activeTab.toUpperCase()} untuk mengacak giliran!`);
        return;
    }
    document.getElementById('picker-category-label').innerText = activeTab.toUpperCase();
    document.getElementById('modal-picker').classList.add('active');
    document.getElementById('winner-announcement').innerText = '';
    
    const cardBox = document.getElementById('slot-display-box');
    cardBox.classList.remove('winner-glow');
    document.getElementById('slot-name-text').innerText = 'Siap Mengacak...';
}

function closePickerModal() {
    if (isPicking) return;
    document.getElementById('modal-picker').classList.remove('active');
}

function startSlotPicker() {
    if (isPicking) return;
    isPicking = true;

    const list = players.filter(p => p.type === activeTab);
    const btn = document.getElementById('btn-start-picker');
    const nameText = document.getElementById('slot-name-text');
    const cardBox = document.getElementById('slot-display-box');

    btn.disabled = true;
    cardBox.classList.remove('winner-glow');
    document.getElementById('winner-announcement').innerText = 'Mengacak...';

    let counter = 0;
    let speed = 50; // Kecepatan awal acak (ms)
    let totalRounds = 35; // Berapa kali nama berganti
    let selectedPlayer = null;

    function shuffle() {
        const randomIndex = Math.floor(Math.random() * list.length);
        selectedPlayer = list[randomIndex];
        nameText.innerText = selectedPlayer.name;
        playSound('tick');

        counter++;
        if (counter < totalRounds) {
            speed += 10; // Perlambat acakan secara bertahap
            setTimeout(shuffle, speed);
        } else {
            // SELESAI MENGACAK (PEMENANG TERPILIH)
            isPicking = false;
            btn.disabled = false;
            cardBox.classList.add('winner-glow');

            const globalIndex = players.indexOf(selectedPlayer);
            selectPlayer(globalIndex);

            playSound('correct');
            document.getElementById('winner-announcement').innerText = `🎉 Giliran: ${selectedPlayer.name}!`;

            // SEBUTKAN NAMA KELOMPOK/SISWA TERPILIH DALAM BAHASA ARAB FASIH
            speakArabic(`الدَّوْرُ الآنَ لِـ ${selectedPlayer.name}`); // Ad-dauru al-ana li... (Sekarang giliran...)
        }
    }

    shuffle();
}