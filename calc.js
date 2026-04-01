/* ─────────────────────────────────────────────
   NovCalc — Calculator Logic (calc.js)
   ───────────────────────────────────────────── */

'use strict';

// ── State ────────────────────────────────────
let expression  = '';
let justEvaled  = false;
let angleMode   = 'deg';   // 'deg' | 'rad' | 'grad'
let history     = [];
let currentMode = 'standard';
let convCategory = 'length';

// ── Display helpers ──────────────────────────
const elExpr = () => document.getElementById('expression');
const elRes  = () => document.getElementById('result');
const elHist = () => document.getElementById('history-line');

function updateDisplay(expr, result = '', histLine = '') {
  const el = elExpr();
  el.textContent = expr || '0';
  elRes().textContent  = result;
  elHist().textContent = histLine;

  // shrink font for long expressions
  const len = (expr || '0').length;
  el.style.fontSize = len > 14 ? (len > 20 ? '1.4rem' : '1.9rem') : '2.6rem';
}

function flashError() {
  const dp = document.querySelector('.display-panel');
  dp.classList.add('error');
  setTimeout(() => dp.classList.remove('error'), 400);
}

// ── Number Input ─────────────────────────────
function inputNum(n) {
  if (justEvaled) { expression = ''; justEvaled = false; }
  if (n === '0' && expression === '0') return;
  if (expression === '0' && n !== '.') expression = '';
  expression += n;
  updateDisplay(expression);
}

function inputDot() {
  if (justEvaled) { expression = '0'; justEvaled = false; }
  // Don't add dot if last segment already has one
  const segs = expression.split(/[\+\-\*\/]/);
  if (segs[segs.length - 1].includes('.')) return;
  if (expression === '' || /[\+\-\*\/]$/.test(expression)) expression += '0';
  expression += '.';
  updateDisplay(expression);
}

function inputOp(op) {
  justEvaled = false;
  if (expression === '' && op !== '-') return;
  // Replace trailing operator
  if (/[\+\-\*\/]$/.test(expression)) {
    expression = expression.slice(0, -1);
  }
  expression += op;
  updateDisplay(expression);
}

// ── Clear / Backspace ────────────────────────
function clearAll() {
  expression = '';
  justEvaled = false;
  updateDisplay('0');
}

function backspace() {
  if (justEvaled) { clearAll(); return; }
  expression = expression.slice(0, -1);
  updateDisplay(expression || '0');
}

function toggleSign() {
  if (!expression || expression === '0') return;
  if (expression.startsWith('-')) {
    expression = expression.slice(1);
  } else {
    expression = '-' + expression;
  }
  updateDisplay(expression);
}

function percentage() {
  if (!expression) return;
  try {
    const val = parseFloat(safeEval(expression));
    expression = String(val / 100);
    updateDisplay(expression);
  } catch { flashError(); }
}

// ── Evaluate ─────────────────────────────────
function calculate() {
  if (!expression) return;
  try {
    const raw  = expression;
    const val  = safeEval(expression);
    if (val === null || isNaN(val) || !isFinite(val)) {
      updateDisplay('Error', '', raw);
      flashError();
    } else {
      const pretty = formatNum(val);
      pushHistory(raw, pretty);
      expression = String(val);
      justEvaled = true;
      updateDisplay(pretty, '', raw + ' =');
    }
  } catch {
    flashError();
    updateDisplay('Error');
    expression = '';
    justEvaled = true;
  }
}

function formatNum(n) {
  if (Number.isInteger(n)) return String(n);
  // up to 10 sig figs, strip trailing zeros
  return parseFloat(n.toPrecision(10)).toString();
}

// Safe eval – only allows digits and basic operators
function safeEval(expr) {
  // Validate characters
  if (!/^[-+*/0-9().%\s]+$/.test(expr)) throw new Error('unsafe');
  // eslint-disable-next-line no-new-func
  return Function('"use strict"; return (' + expr + ')')();
}

// ── Scientific functions ─────────────────────
function toRadians(v) {
  if (angleMode === 'rad')  return v;
  if (angleMode === 'grad') return v * Math.PI / 200;
  return v * Math.PI / 180;         // deg (default)
}

function fromRadians(v) {
  if (angleMode === 'rad')  return v;
  if (angleMode === 'grad') return v * 200 / Math.PI;
  return v * 180 / Math.PI;
}

function factorial(n) {
  n = Math.round(n);
  if (n < 0) return NaN;
  if (n === 0 || n === 1) return 1;
  if (n > 170) return Infinity;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function sciFunc(fn) {
  let val = expression !== '' ? parseFloat(safeEvalSci(expression)) : null;
  let result;
  const label = expression || '…';

  switch (fn) {
    case 'sin':  result = Math.sin(toRadians(val)); break;
    case 'cos':  result = Math.cos(toRadians(val)); break;
    case 'tan':  result = Math.tan(toRadians(val)); break;
    case 'asin': result = fromRadians(Math.asin(val)); break;
    case 'acos': result = fromRadians(Math.acos(val)); break;
    case 'atan': result = fromRadians(Math.atan(val)); break;
    case 'log10': result = Math.log10(val); break;
    case 'ln':   result = Math.log(val); break;
    case 'log2': result = Math.log2(val); break;
    case 'sqrt': result = Math.sqrt(val); break;
    case 'cbrt': result = Math.cbrt(val); break;
    case 'pow2': result = Math.pow(val, 2); break;
    case 'fact': result = factorial(val); break;
    case 'inv':  result = 1 / val; break;
    case 'exp':  result = Math.exp(val); break;
    case 'pow10': result = Math.pow(10, val); break;
    case 'pi':
      if (expression === '' || justEvaled) { expression = String(Math.PI); }
      else { expression += String(Math.PI); }
      justEvaled = false;
      updateDisplay(expression);
      return;
    case 'e':
      if (expression === '' || justEvaled) { expression = String(Math.E); }
      else { expression += String(Math.E); }
      justEvaled = false;
      updateDisplay(expression);
      return;
  }

  if (result === undefined || isNaN(result) || !isFinite(result)) {
    flashError(); updateDisplay('Error'); expression = ''; justEvaled = true; return;
  }

  const pretty = formatNum(result);
  const histExpr = `${fn}(${label})`;
  pushHistory(histExpr, pretty);
  expression = String(result);
  justEvaled = true;
  updateDisplay(pretty, '', histExpr + ' =');
}

function safeEvalSci(expr) {
  // Allow a superset for sci mode (no extra operators needed for single nums)
  if (/^[-+*/0-9().%\s.eE]+$/.test(expr)) {
    // eslint-disable-next-line no-new-func
    return Function('"use strict"; return (' + expr + ')')();
  }
  return parseFloat(expr);
}

// ── Angle mode ───────────────────────────────
function setAngleMode(mode) {
  angleMode = mode;
  document.querySelectorAll('.angle-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('ang-' + mode).classList.add('active');
}

// ── Mode Switching ───────────────────────────
function switchMode(mode) {
  currentMode = mode;
  ['standard', 'scientific', 'converter'].forEach(m => {
    document.getElementById('mode-' + m).classList.toggle('hidden', m !== mode);
    document.getElementById('tab-' + m).classList.toggle('active', m === mode);
  });
}

// ── History ──────────────────────────────────
function pushHistory(expr, ans) {
  history.unshift({ expr, ans });
  if (history.length > 30) history.pop();
  renderHistory();
}

function renderHistory() {
  const list = document.getElementById('history-list');
  list.innerHTML = '';
  history.forEach(({ expr, ans }) => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.innerHTML = `<span class="hist-expr">${expr}</span><span class="hist-ans">${ans}</span>`;
    li.onclick = () => {
      expression = String(ans).replace(/,/g, '');
      justEvaled = true;
      updateDisplay(expression);
    };
    list.appendChild(li);
  });
}

function clearHistory() {
  history = [];
  renderHistory();
}

function toggleHistory() {
  document.getElementById('history-panel').classList.toggle('open');
}

// ── Unit Converter ───────────────────────────
const CONV_DATA = {
  length: {
    label: 'Length',
    units: {
      'm':   1,
      'km':  1e3,
      'cm':  1e-2,
      'mm':  1e-3,
      'µm':  1e-6,
      'nm':  1e-9,
      'mi':  1609.344,
      'yd':  0.9144,
      'ft':  0.3048,
      'in':  0.0254,
      'nmi': 1852,
    }
  },
  mass: {
    label: 'Mass',
    units: {
      'kg':  1,
      'g':   1e-3,
      'mg':  1e-6,
      'µg':  1e-9,
      't':   1e3,
      'lb':  0.45359237,
      'oz':  0.028349523125,
      'st':  6.35029318,
    }
  },
  temperature: {
    label: 'Temperature',
    units: { '°C': 'C', '°F': 'F', 'K': 'K' }
  },
  angle: {
    label: 'Angle',
    units: {
      'deg':  1,
      'rad':  180 / Math.PI,
      'grad': 0.9,
      'turn': 360,
      'arcmin': 1/60,
      'arcsec': 1/3600,
    }
  },
  data: {
    label: 'Data',
    units: {
      'bit':  1,
      'byte': 8,
      'KB':   8e3,
      'MB':   8e6,
      'GB':   8e9,
      'TB':   8e12,
      'KiB':  8 * 1024,
      'MiB':  8 * 1048576,
      'GiB':  8 * 1073741824,
      'TiB':  8 * 1099511627776,
    }
  }
};

function setConvCategory(cat, btn) {
  convCategory = cat;
  document.querySelectorAll('.conv-cat').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  populateConvSelects();
  convertUnits();
}

function populateConvSelects() {
  const data = CONV_DATA[convCategory];
  const keys = Object.keys(data.units);
  ['conv-from-unit', 'conv-to-unit'].forEach((id, idx) => {
    const sel = document.getElementById(id);
    sel.innerHTML = '';
    keys.forEach((k, i) => {
      const opt = document.createElement('option');
      opt.value = k; opt.textContent = k;
      if (i === idx) opt.selected = true;
      sel.appendChild(opt);
    });
    if (idx === 1 && keys.length > 1) sel.selectedIndex = 1;
  });
}

function convertValue(val, fromUnit, toUnit) {
  if (convCategory === 'temperature') {
    return convertTemp(val, fromUnit, toUnit);
  }
  const units = CONV_DATA[convCategory].units;
  const baseVal = val * units[fromUnit];
  return baseVal / units[toUnit];
}

function convertTemp(val, from, to) {
  // Normalise to Celsius
  let c;
  if (from === '°C') c = val;
  else if (from === '°F') c = (val - 32) * 5/9;
  else c = val - 273.15;  // K

  if (to === '°C') return c;
  if (to === '°F') return c * 9/5 + 32;
  return c + 273.15;  // K
}

function convertUnits() {
  const fromVal = parseFloat(document.getElementById('conv-from-val').value);
  const fromUnit = document.getElementById('conv-from-unit').value;
  const toUnit   = document.getElementById('conv-to-unit').value;
  if (isNaN(fromVal)) {
    document.getElementById('conv-to-val').value = '';
    document.getElementById('conv-formula').textContent = '';
    return;
  }
  const result = convertValue(fromVal, fromUnit, toUnit);
  const pretty = parseFloat(result.toPrecision(8));
  document.getElementById('conv-to-val').value = pretty;
  document.getElementById('conv-formula').textContent =
    `1 ${fromUnit} = ${parseFloat(convertValue(1, fromUnit, toUnit).toPrecision(8))} ${toUnit}`;
}

function convertUnitsReverse() {
  const toVal = parseFloat(document.getElementById('conv-to-val').value);
  const fromUnit = document.getElementById('conv-from-unit').value;
  const toUnit   = document.getElementById('conv-to-unit').value;
  if (isNaN(toVal)) {
    document.getElementById('conv-from-val').value = '';
    return;
  }
  const result = convertValue(toVal, toUnit, fromUnit);
  document.getElementById('conv-from-val').value = parseFloat(result.toPrecision(8));
}

// ── Keyboard Support ─────────────────────────
document.addEventListener('keydown', e => {
  if (['0','1','2','3','4','5','6','7','8','9'].includes(e.key)) { inputNum(e.key); pulse(e.key); }
  else if (e.key === '.') { inputDot(); }
  else if (e.key === '+') { inputOp('+'); }
  else if (e.key === '-') { inputOp('-'); }
  else if (e.key === '*') { inputOp('*'); }
  else if (e.key === '/') { e.preventDefault(); inputOp('/'); }
  else if (e.key === 'Enter' || e.key === '=') { calculate(); }
  else if (e.key === 'Backspace') { backspace(); }
  else if (e.key === 'Escape') { clearAll(); }
  else if (e.key === '%') { percentage(); }
});

function pulse(key) {
  // find matching btn and flash it
  document.querySelectorAll('.btn').forEach(b => {
    if (b.textContent.trim() === key) {
      b.style.transform = 'scale(0.93)';
      setTimeout(() => b.style.transform = '', 100);
    }
  });
}

// ── Init ─────────────────────────────────────
(function init() {
  populateConvSelects();
  updateDisplay('0');
})();
