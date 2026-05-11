// ============================================================
// engine.js — Core detection logic
// ============================================================

function getSettings() {
  return {
    idvThresh: parseInt(localStorage.getItem('idvThresh')) || DEFAULTS.idvThresh,
    idvDev:    parseInt(localStorage.getItem('idvDev'))    || DEFAULTS.idvDev,
    agentErr:  parseInt(localStorage.getItem('agentErr'))  || DEFAULTS.agentErr,
    yomDelta:  parseInt(localStorage.getItem('yomDelta'))  || DEFAULTS.yomDelta,
  };
}

function fmtMoney(v) {
  if (v == null) return 'N/A';
  return '₹' + Number(v).toLocaleString('en-IN');
}

function computeIDV(ex, regYear) {
  const age = CURRENT_YEAR - regYear;
  if (age <= 0) return Math.round(ex * (1 - IRDAI_DEP[0]));
  if (age > 5)  return null;
  return Math.round(ex * (1 - IRDAI_DEP[Math.min(age, 5)]));
}

function runDetection(c) {
  const cfg    = getSettings();
  const flags  = [];
  const triggers = [];
  const checks = [];
  const detail = {};

  const v = VAHAN_DB[c.reg];
  if (!v) {
    return { flags:['Vehicle not found in Vahan'], triggers:[], checks:[{name:'Vahan lookup',status:'fail',detail:'No record found'}], decision:'HOLD', decisionText:'Hold — registration not found in Vahan', detail:{} };
  }
  checks.push({ name:'Vahan lookup', status:'pass', detail:v.model + ' · Reg. ' + v.year });
  detail.vahan = v;

  // TRIGGER 1
  if (v.transfers > 0) {
    checks.push({ name:'Transfer count check', status:'fail', detail:v.transfers + ' previous owner(s) — stops here' });
    triggers.push('Trigger 1 — Transfer count = ' + v.transfers + '. Insurer must personally verify IDV and ownership history before issuing.');
    return { flags, triggers, checks, decision:'MANUAL_REVIEW', decisionText:'Manual review — vehicle has had ' + v.transfers + ' previous owner(s). Insurer to verify IDV and ownership history.', detail };
  }
  checks.push({ name:'Transfer count check', status:'pass', detail:'Zero transfers — first-hand vehicle' });

  // IDV threshold gate
  if (c.declared_idv < cfg.idvThresh) {
    checks.push({ name:'IDV threshold (₹' + cfg.idvThresh.toLocaleString('en-IN') + ')', status:'skip', detail:'₹' + c.declared_idv.toLocaleString('en-IN') + ' is below threshold — no Vahan query cost incurred' });
    return { flags:[], triggers:[], checks, decision:'AUTO_APPROVE', decisionText:'Auto-approve — IDV ' + fmtMoney(c.declared_idv) + ' is below ₹' + cfg.idvThresh.toLocaleString('en-IN') + ' threshold. No further checks required.', detail };
  }
  checks.push({ name:'IDV threshold (₹' + cfg.idvThresh.toLocaleString('en-IN') + ')', status:'pass', detail:fmtMoney(c.declared_idv) + ' — above threshold, running full checks' });

  // Class check
  if (c.declared_class.toLowerCase() !== v.cls.toLowerCase()) {
    flags.push('Class mismatch — declared "' + c.declared_class + '" but Vahan shows "' + v.cls + '"');
    checks.push({ name:'Vehicle class', status:'fail', detail:'Declared: ' + c.declared_class + ' | Vahan: ' + v.cls });
  } else {
    checks.push({ name:'Vehicle class', status:'pass', detail:'Matches Vahan — ' + v.cls });
  }

  // YOM check
  const yomDelta = c.declared_yom - v.year;
  detail.yomDelta = yomDelta;
  if (yomDelta > cfg.yomDelta) {
    flags.push('YOM mismatch — declared ' + c.declared_yom + ' but Vahan first registration is ' + v.year + ' (' + yomDelta + '-year gap)');
    checks.push({ name:'Year of manufacture', status:'fail', detail:'Declared: ' + c.declared_yom + ' | Vahan: ' + v.year + ' | Gap: +' + yomDelta + ' yrs' });
  } else {
    checks.push({ name:'Year of manufacture', status:'pass', detail:'Declared ' + c.declared_yom + ' — consistent with Vahan (' + v.year + ')' });
  }

  // IDV check
  const compIDV = computeIDV(v.ex, v.year);
  const mktKey  = v.model + '-' + v.year;
  const mktPrice = MARKET_DB[mktKey] || null;
  detail.compIDV = compIDV; detail.mktPrice = mktPrice;

  if (compIDV === null) {
    flags.push('IDV unverifiable — vehicle is ' + (CURRENT_YEAR - v.year) + ' years old (>5 yrs). IRDAI requires mutual agreement. Manual review required.');
    checks.push({ name:'IDV validation (IRDAI)', status:'fail', detail:'Vehicle ' + (CURRENT_YEAR - v.year) + ' yrs old — mutual agreement zone, cannot auto-compute' });
  } else {
    const dev = ((c.declared_idv - compIDV) / compIDV) * 100;
    detail.idvDev = dev;
    if (dev > cfg.idvDev) {
      flags.push('IDV over-declared — ' + fmtMoney(c.declared_idv) + ' declared vs IRDAI computed ' + fmtMoney(compIDV) + ' (+' + dev.toFixed(1) + '%, threshold ' + cfg.idvDev + '%)');
      checks.push({ name:'IDV validation (IRDAI)', status:'fail', detail:'Declared ' + fmtMoney(c.declared_idv) + ' | Computed ' + fmtMoney(compIDV) + ' | +' + dev.toFixed(1) + '%' });
    } else {
      checks.push({ name:'IDV validation (IRDAI)', status:'pass', detail:'Declared ' + fmtMoney(c.declared_idv) + ' | Computed ' + fmtMoney(compIDV) + ' | ' + dev.toFixed(1) + '% — within limit' });
    }
  }
  if (mktPrice) {
    if (c.declared_idv > mktPrice * 1.2) {
      flags.push('IDV above market — ' + fmtMoney(c.declared_idv) + ' declared vs Cars24/CarDekho market price ' + fmtMoney(mktPrice));
      checks.push({ name:'Market price (Cars24)', status:'fail', detail:'Declared ' + fmtMoney(c.declared_idv) + ' | Market ' + fmtMoney(mktPrice) });
    } else {
      checks.push({ name:'Market price (Cars24)', status:'pass', detail:'Declared ' + fmtMoney(c.declared_idv) + ' | Market ' + fmtMoney(mktPrice) + ' — within range' });
    }
  }

  // NCB check
  if (c.iib && c.iib !== 'none' && c.ncb > 10) {
    flags.push('NCB fraud — claimed ' + c.ncb + '% NCB but IIB shows a claim in ' + c.iib + '. Entitlement should be 0%.');
    checks.push({ name:'NCB / IIB check', status:'fail', detail:c.ncb + '% claimed | Claim on IIB: ' + c.iib });
  } else {
    checks.push({ name:'NCB / IIB check', status:'pass', detail:c.ncb + '% claimed | ' + (c.iib === 'none' ? 'No prior claims' : 'No conflict') });
  }

  // Agent check
  const ag = AGENTS[c.agent_id];
  if (ag) {
    detail.agent = ag;
    if (ag.err * 100 > cfg.agentErr) {
      flags.push('High-risk agent — ' + ag.name + ' (' + c.agent_id + ') has ' + (ag.err*100).toFixed(0) + '% historical error rate (threshold: ' + cfg.agentErr + '%)');
      checks.push({ name:'Agent risk check', status:'fail', detail:ag.name + ' — ' + (ag.err*100).toFixed(0) + '% error rate (high risk)' });
    } else {
      checks.push({ name:'Agent risk check', status:'pass', detail:ag.name + ' — ' + (ag.err*100).toFixed(0) + '% error rate — within limit' });
    }
  }

  // Final decision
  let decision, decisionText;
  if (flags.length === 0) {
    decision = 'AUTO_APPROVE';
    decisionText = 'Auto-approve — no flags raised across all ' + checks.length + ' checks';
  } else if (flags.length >= 3) {
    decision = 'HOLD';
    decisionText = 'Hold — ' + flags.length + ' flags raised. Do not issue policy until full manual review is complete.';
    triggers.push('Trigger 2 — ' + flags.length + ' flags raised across automated checks');
  } else {
    decision = 'MANUAL_REVIEW';
    decisionText = 'Manual review — ' + flags.length + ' flag(s) raised across automated checks';
    triggers.push('Trigger 2 — automated checks raised flag(s)');
  }

  return { flags, triggers, checks, decision, decisionText, detail };
}
