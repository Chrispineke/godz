let tasks = JSON.parse(localStorage.getItem('core_tasks')) || [];
let completedCount = JSON.parse(localStorage.getItem('completed_count')) || 0;
let myChart, activeInput;
const themes = ['theme-blue', 'theme-red', 'theme-green', 'theme-purple'];
let themeIdx = 0;

// --- AUDIO SYNTHESIS ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(freq, duration, type = 'sine') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + duration);
}

// --- DRAGGABLE ENGINE ---
function initDraggable(el, handle) {
    let p1=0, p2=0, p3=0, p4=0;
    handle.onmousedown = (e) => {
        p3=e.clientX; p4=e.clientY;
        document.onmousemove = (e) => {
            p1=p3-e.clientX; p2=p4-e.clientY; p3=e.clientX; p4=e.clientY;
            el.style.top=(el.offsetTop-p2)+"px"; el.style.left=(el.offsetLeft-p1)+"px";
            el.style.bottom="auto";
        };
        document.onmouseup = () => document.onmousemove = null;
    };
}

// --- KEYBOARD LOGIC ---
function initKeyboard() {
    const keys = ['1','2','3','4','5','6','7','8','9','0','back','q','w','e','r','t','y','u','i','o','p','a','s','d','f','g','h','j','k','enter','z','x','c','v','b','n','m','space'];
    const container = document.getElementById('keyboard-keys');
    keys.forEach(k => {
        const btn = document.createElement('div');
        btn.className = `key ${k==='space'?'space':''}`;
        btn.innerText = k.toUpperCase();
        btn.onclick = () => {
            playSound(k==='enter'?200:800, 0.1);
            if(k==='back') activeInput.value = activeInput.value.slice(0,-1);
            else if(k==='space') activeInput.value += ' ';
            else if(k==='enter') { 
                if(activeInput.id==='pass-input') attemptLogin();
                else document.getElementById('addBtn').click();
                document.getElementById('virtual-keyboard').classList.add('hidden');
            }
            else activeInput.value += k;
        };
        container.appendChild(btn);
    });
    document.querySelectorAll('input').forEach(i => i.onfocus = () => {
        activeInput = i; document.getElementById('virtual-keyboard').classList.remove('hidden');
    });
}

// --- AUTH & SYSTEM ---
function attemptLogin() {
    if(document.getElementById('pass-input').value === "1234") {
        playSound(400, 0.5, 'square');
        document.getElementById('login-overlay').classList.add('hidden');
        document.getElementById('main-app').classList.remove('hidden');
        bootSystem();
    }
}

function bootSystem() {
    initClock(); initWeather(); initAnalytics(); renderTasks();
    initDraggable(document.getElementById('virtual-keyboard'), document.getElementById('keyboard-handle'));
    const rec = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    document.getElementById('start-voice').onclick = () => {
        rec.start(); document.getElementById('mic-status').className = 'status-indicator active';
    };
    rec.onresult = (e) => {
        const cmd = e.results[e.results.length-1][0].transcript.toLowerCase();
        if(cmd.includes("add task")) { tasks.push(cmd.replace("add task","")); saveAndRender(); }
    };
}

function initClock() {
    setInterval(() => {
        document.getElementById('clock').innerText = new Date().toLocaleTimeString();
        document.getElementById('date-display').innerText = new Date().toDateString();
    }, 1000);
}

function renderTasks() {
    const list = document.getElementById('taskList');
    const total = tasks.length + completedCount;
    const perc = total === 0 ? 0 : Math.round((completedCount/total)*100);
    document.getElementById('progress-bar').style.width = perc + "%";
    document.getElementById('progress-percent').innerText = perc + "%";
    list.innerHTML = tasks.map((t, i) => `<li style="display:flex; justify-content:space-between; margin-top:10px;">${t} <span onclick="tasks.splice(${i},1); completedCount++; saveAndRender();" style="color:var(--accent); cursor:pointer;">[COMPLETE]</span></li>`).join('');
}

function saveAndRender() {
    localStorage.setItem('core_tasks', JSON.stringify(tasks));
    localStorage.setItem('completed_count', JSON.stringify(completedCount));
    renderTasks();
}

document.getElementById('theme-toggle').onclick = () => {
    document.body.classList.remove(themes[themeIdx]);
    themeIdx = (themeIdx + 1) % themes.length;
    document.body.classList.add(themes[themeIdx]);
};

function exportData() {
    const blob = new Blob([tasks.join('\n')], {type: 'text/plain'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'logs.txt'; a.click();
}

function initAnalytics() {
    const ctx = document.getElementById('mainAnalyticsChart').getContext('2d');
    myChart = new Chart(ctx, {
        type: 'line',
        data: { labels: ['00:00','04:00','08:00','12:00','16:00'], datasets: [{ label: 'Load', data: [10,25,45,30,50], borderColor: '#00f2ff', fill: true }] }
    });
}

function initWeather() {
    navigator.geolocation.getCurrentPosition(async (p) => {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&current_weather=true`);
        const d = await res.json();
        document.getElementById('weather-info').innerHTML = `<h2>${d.current_weather.temperature}°C</h2>`;
    });
}

function logout() { location.reload(); }
initKeyboard();