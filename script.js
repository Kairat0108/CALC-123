// --- ASMR ENGINE (Синтезатор звука) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playClick(isResult = false) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = isResult ? 'sine' : 'triangle';
    // Рандомизируем частоту для эффекта механической клавиатуры
    osc.frequency.setValueAtTime(isResult ? 600 : 200 + Math.random() * 100, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
}

// --- MATRIX BACKGROUND ---
const canvas = document.getElementById('matrixCanvas');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const chars = "0101010101010101";
const fontSize = 18;
const columns = canvas.width / fontSize;
const drops = Array(Math.floor(columns)).fill(1);

function drawMatrix() {
    ctx.fillStyle = document.body.classList.contains('day-mode') ? "rgba(245, 247, 250, 0.15)" : "rgba(3, 5, 8, 0.1)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--cyan');
    ctx.font = fontSize + "px monospace";

    for (let i = 0; i < drops.length; i++) {
        const text = chars.charAt(Math.floor(Math.random() * chars.length));
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.98) drops[i] = 0;
        drops[i]++;
    }
}
setInterval(drawMatrix, 40);

// --- CORE LOGIC ---
let expression = "";
const mainDisplay = document.getElementById('main-display');
const prevDisplay = document.getElementById('prev-operation');
const historyList = document.getElementById('history-list');

function updateDisplay() {
    // Делаем отображение более красивым для пользователя
    let view = expression.replace(/Math\./g, '').replace(/\(/g, '(').replace(/\*/g, '×').replace(/\//g, '÷');
    mainDisplay.value = view || "0";
}

function insert(val) {
    playClick();
    expression += val;
    updateDisplay();
}

function clearAll() {
    playClick();
    expression = "";
    prevDisplay.innerText = "";
    updateDisplay();
}

function deleteChar() {
    playClick();
    if (expression.endsWith('(') && expression.includes('Math.')) {
        // Удаляем всю функцию целиком (например Math.sin() )
        expression = expression.substring(0, expression.lastIndexOf('Math.'));
    } else {
        expression = expression.slice(0, -1);
    }
    updateDisplay();
}

function compute() {
    if (!expression) return;
    
    try {
        // Автоматически закрываем незакрытые скобки
        let openBrackets = (expression.match(/\(/g) || []).length;
        let closeBrackets = (expression.match(/\)/g) || []).length;
        while(openBrackets > closeBrackets) {
            expression += ')';
            openBrackets--;
        }

        const result = eval(expression);
        const finalResult = Number.isInteger(result) ? result : result.toFixed(4);
        
        playClick(true);
        prevDisplay.innerText = mainDisplay.value + " =";
        addHistory(mainDisplay.value, finalResult);
        
        expression = finalResult.toString();
        updateDisplay();
    } catch (e) {
        mainDisplay.value = "SYSTEM_ERROR";
        expression = "";
        setTimeout(updateDisplay, 1500);
    }
}

function addHistory(op, res) {
    if (historyList.querySelector('.empty-msg')) historyList.innerHTML = '';
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `<span style="color:var(--cyan)">></span> ${op} = <br><strong>${res}</strong>`;
    item.onclick = () => {
        playClick();
        expression = res.toString();
        updateDisplay();
    };
    historyList.prepend(item);
}

function clearHistory() {
    playClick();
    historyList.innerHTML = '<div class="empty-msg">No logs detected...</div>';
}

// --- THEME & COLOR ---
function toggleTheme() {
    playClick();
    document.body.classList.toggle('day-mode');
    document.getElementById('themeBtn').innerText = document.body.classList.contains('day-mode') ? "☀️" : "🌙";
}

function changeColor(color) {
    playClick();
    document.documentElement.style.setProperty('--cyan', color);
    if(color === '#ff2e63') document.documentElement.style.setProperty('--purple', '#ffb300');
    else if(color === '#00ff41') document.documentElement.style.setProperty('--purple', '#00f2ff');
    else document.documentElement.style.setProperty('--purple', '#7000ff');
}

// --- KEYBOARD ---
document.addEventListener('keydown', (e) => {
    if ((e.key >= '0' && e.key <= '9') || e.key === '.' || e.key === '(' || e.key === ')') insert(e.key);
    if (['+', '-', '*', '/'].includes(e.key)) insert(e.key);
    if (e.key === 'Enter') { e.preventDefault(); compute(); }
    if (e.key === 'Backspace') deleteChar();
    if (e.key === 'Escape') clearAll();
});