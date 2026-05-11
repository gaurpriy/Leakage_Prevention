// ============================================================
// demo.js — Presentation mode logic
// ============================================================

const state = {
  results:    {},   // policy_id → result
  counts:     { total:0, AUTO_APPROVE:0, MANUAL_REVIEW:0, HOLD:0 },
  flagTypes:  {},   // flag category → count
  log:        [],
  running:    false,
};

// ── INIT ──────────────────────────────────────────────────────────────────────
function init() {
  const list = document.getElementById('case-list');
  DEMO_CASES.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'case-item';
    el.id = 'case-' + c.id;
    el.onclick = () => runCase(c);
    el.innerHTML = `
      <div class="case-num">Case ${String(i+1).padStart(2,'0')}</div>
      <div class="case-name">${c.scenario}</div>
      <div class="case-tag">${c.applicant} · ${c.reg}</div>`;
    list.appendChild(el);
  });
}

// ── RUN SINGLE CASE ───────────────────────────────────────────────────────────
async function runCase(c) {
  const el = document.getElementById('case-' + c.id);
  el.classList.add('active');
  document.querySelectorAll('.case-item').forEach(e => {
    if (e.id !== 'case-' + c.id) e.classList.remove('active');
  });

  // Show loading state
  document.getElementById('centre-empty').style.display  = 'none';
  document.getElementById('centre-result').style.display = 'block';
  showLoading(c);

  // Simulate processing delay for drama
  await delay(600);

  const result = runDetection(c);

  // Update state
  if (!state.results[c.id]) {
    state.counts.total++;
    state.counts[result.decision]++;
    // Track flag types
    result.flags.forEach(f => {
      const type = getFlagType(f);
      state.flagTypes[type] = (state.flagTypes[type] || 0) + 1;
    });
    addLog(c, result);
  }
  state.results[c.id] = result;

  // Mark sidebar item
  el.classList.remove('active', 'case-running');
  const decClass = result.decision === 'AUTO_APPROVE' ? 'done-approve'
                 : result.decision === 'HOLD'         ? 'done-hold'
                 :                                      'done-review';
  el.classList.add(decClass);
  const badgeCls   = result.decision === 'AUTO_APPROVE' ? 'badge-approve' : result.decision === 'HOLD' ? 'badge-hold' : 'badge-review';
  const badgeLabel = result.decision === 'AUTO_APPROVE' ? 'Approved' : result.decision === 'HOLD' ? 'Hold' : 'Review';
  if (!el.querySelector('.case-badge')) {
    el.innerHTML += `<span class="case-badge ${badgeCls}">${badgeLabel}</span>`;
  }

  // Render result
  renderResult(c, result);
  updateDashboard();
}

function showLoading(c) {
  document.getElementById('centre-result').innerHTML = `
    <div class="result-header">
      <div class="result-policy-id">${c.id}</div>
      <div class="result-name">${c.scenario}</div>
    </div>
    <div class="decision-block dec-review running-shimmer" style="height:64px"></div>
    <div class="res-section">
      <div class="res-section-title">Running checks...</div>
      <div class="checks-grid">
        ${Array(6).fill('<div class="chk chk-skip running-shimmer" style="height:50px"></div>').join('')}
      </div>
    </div>`;
}

function renderResult(c, r) {
  const decCls   = r.decision === 'AUTO_APPROVE' ? 'dec-approve' : r.decision === 'HOLD' ? 'dec-hold' : 'dec-review';
  const decLabel = r.decision === 'AUTO_APPROVE' ? 'Auto-Approve' : r.decision === 'HOLD' ? 'Hold — Do Not Issue' : 'Manual Review Required';

  let html = `
    <div class="result-header">
      <div class="result-policy-id">${c.id}  ·  ${c.applicant}  ·  ${c.reg}</div>
      <div class="result-name">${c.scenario}</div>
    </div>
    <div class="decision-block ${decCls}">
      <div class="dec-label">${decLabel}</div>
      <div class="dec-text">${r.decisionText}</div>
    </div>`;

  if (r.triggers.length) {
    html += `<div class="res-section"><div class="res-section-title">Manual Review Triggers</div>`;
    r.triggers.forEach(t => html += `<div class="trigger-item">⚑ &nbsp;${t}</div>`);
    html += `</div>`;
  }

  if (r.flags.length) {
    html += `<div class="res-section"><div class="res-section-title">Flags Raised (${r.flags.length})</div>`;
    r.flags.forEach(f => html += `<div class="flag-item">✗ &nbsp;${f}</div>`);
    html += `</div>`;
  }

  const v = r.detail.vahan;
  if (v) {
    html += `<div class="res-section">
      <div class="res-section-title">Vehicle Data — Vahan</div>
      <div class="vahan-grid">
        <div class="vahan-cell"><div class="vahan-key">Actual Class</div><div class="vahan-val">${v.cls}</div></div>
        <div class="vahan-cell"><div class="vahan-key">First Registered</div><div class="vahan-val">${v.year}</div></div>
        <div class="vahan-cell"><div class="vahan-key">Ownership Transfers</div><div class="vahan-val">${v.transfers}</div></div>
        <div class="vahan-cell"><div class="vahan-key">Current Owner</div><div class="vahan-val">${v.owner}</div></div>
        <div class="vahan-cell"><div class="vahan-key">Make / Model</div><div class="vahan-val">${v.model}</div></div>
        <div class="vahan-cell"><div class="vahan-key">Ex-Showroom Price</div><div class="vahan-val">${fmtMoney(v.ex)}</div></div>
      </div>
    </div>`;
  }

  if (r.detail.compIDV !== undefined || r.detail.mktPrice) {
    const dev     = r.detail.idvDev;
    const devFlag = dev != null && dev > getSettings().idvDev;
    html += `<div class="res-section">
      <div class="res-section-title">Computed Values</div>
      <div class="computed-row">
        <div class="comp-card"><div class="comp-label">IRDAI Computed IDV</div><div class="comp-val">${fmtMoney(r.detail.compIDV)}</div></div>
        <div class="comp-card"><div class="comp-label">Market Price (Cars24)</div><div class="comp-val">${fmtMoney(r.detail.mktPrice)}</div></div>
        <div class="comp-card"><div class="comp-label">IDV Deviation</div><div class="comp-val ${devFlag?'flag':''}">${dev!=null?(dev>0?'+':'')+dev.toFixed(1)+'%':'N/A'}</div></div>
      </div>
    </div>`;
  }

  html += `<div class="res-section">
    <div class="res-section-title">Checks Run (${r.checks.length})</div>
    <div class="checks-grid">`;
  r.checks.forEach(ch => {
    const cls  = ch.status==='pass'?'chk-pass':ch.status==='fail'?'chk-fail':'chk-skip';
    const icon = ch.status==='pass'?'✓':ch.status==='fail'?'✗':'—';
    html += `<div class="chk ${cls}"><div class="chk-name">${icon} &nbsp;${ch.name}</div><div class="chk-detail">${ch.detail}</div></div>`;
  });
  html += `</div></div>`;

  document.getElementById('centre-result').innerHTML = html;
}

// ── RUN ALL ───────────────────────────────────────────────────────────────────
async function runAllCases() {
  if (state.running) return;
  state.running = true;
  for (const c of DEMO_CASES) {
    await runCase(c);
    await delay(400);
  }
  state.running = false;
}

// ── RESET ─────────────────────────────────────────────────────────────────────
function resetAll() {
  Object.assign(state, { results:{}, counts:{total:0,AUTO_APPROVE:0,MANUAL_REVIEW:0,HOLD:0}, flagTypes:{}, log:[], running:false });
  document.querySelectorAll('.case-item').forEach(el => {
    el.className = 'case-item';
    const badge = el.querySelector('.case-badge');
    if (badge) badge.remove();
  });
  document.getElementById('centre-empty').style.display  = 'flex';
  document.getElementById('centre-result').style.display = 'none';
  updateDashboard();
}

// ── DASHBOARD ─────────────────────────────────────────────────────────────────
function updateDashboard() {
  const { total, AUTO_APPROVE, MANUAL_REVIEW, HOLD } = state.counts;

  // Header pills
  document.getElementById('stat-total').textContent   = total + ' run';
  document.getElementById('stat-approve').textContent = AUTO_APPROVE + ' approved';
  document.getElementById('stat-review').textContent  = MANUAL_REVIEW + ' review';
  document.getElementById('stat-hold').textContent    = HOLD + ' hold';
  if (AUTO_APPROVE > 0) document.getElementById('stat-approve').classList.add('green');
  if (MANUAL_REVIEW > 0) document.getElementById('stat-review').classList.add('amber');
  if (HOLD > 0) document.getElementById('stat-hold').classList.add('red');

  // Dash cards
  document.getElementById('d-total').textContent   = total;
  document.getElementById('d-approve').textContent = AUTO_APPROVE;
  document.getElementById('d-review').textContent  = MANUAL_REVIEW;
  document.getElementById('d-hold').textContent    = HOLD;

  // Bar
  if (total > 0) {
    document.getElementById('bar-approve').style.width = (AUTO_APPROVE / total * 100).toFixed(1) + '%';
    document.getElementById('bar-review').style.width  = (MANUAL_REVIEW / total * 100).toFixed(1) + '%';
    document.getElementById('bar-hold').style.width    = (HOLD / total * 100).toFixed(1) + '%';
  }

  // Flag breakdown
  const fb = document.getElementById('flag-breakdown');
  if (Object.keys(state.flagTypes).length === 0) {
    fb.innerHTML = '<div style="color:#484F58;font-size:11px;padding:6px 0">No flags yet</div>';
  } else {
    fb.innerHTML = Object.entries(state.flagTypes)
      .sort((a,b) => b[1]-a[1])
      .map(([k,v]) => `<div class="flag-row"><span class="flag-type">${k}</span><span class="flag-count">${v}</span></div>`)
      .join('');
  }

  // Log
  const logEl = document.getElementById('run-log');
  if (state.log.length === 0) {
    logEl.innerHTML = '<div style="color:#484F58;font-size:11px;padding:6px 0">No runs yet</div>';
  } else {
    logEl.innerHTML = state.log.slice().reverse().slice(0, 8)
      .map(l => {
        const dotCls = l.decision === 'AUTO_APPROVE' ? 'approve' : l.decision === 'HOLD' ? 'hold' : 'review';
        return `<div class="log-item"><div class="log-dot ${dotCls}"></div><div class="log-text"><span>${l.id}</span> · ${l.scenario}</div></div>`;
      }).join('');
  }
}

// ── HELPERS ───────────────────────────────────────────────────────────────────
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function addLog(c, r) {
  state.log.push({ id:c.id, scenario:c.scenario, decision:r.decision });
}

function getFlagType(flagText) {
  if (flagText.includes('Class mismatch'))     return 'Class mismatch';
  if (flagText.includes('YOM'))                return 'YOM / Age mismatch';
  if (flagText.includes('IDV over-declared'))  return 'IDV over-declared';
  if (flagText.includes('IDV above market'))   return 'IDV above market';
  if (flagText.includes('IDV unverifiable'))   return 'IDV (>5 yr vehicle)';
  if (flagText.includes('NCB'))                return 'NCB fraud';
  if (flagText.includes('High-risk agent'))    return 'High-risk agent';
  if (flagText.includes('Transfer'))           return 'Ownership transfer';
  return 'Other';
}

// Init on load
init();
updateDashboard();
