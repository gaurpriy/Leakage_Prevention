// ============================================================
// data.js — Sample dataset for live demo
// ============================================================

const CURRENT_YEAR = 2025;

// ── Vahan Database (simulates MoRTH Vahan API) ────────────────────────────────
const VAHAN_DB = {
  "MH12AB1234": { cls:"Private Four-Wheeler", year:2020, transfers:0, owner:"Rahul Sharma",    model:"Maruti Swift VXI",       ex:600000  },
  "MH14CD5678": { cls:"Two-Wheeler",           year:2019, transfers:1, owner:"Priya Mehta",     model:"Honda Activa 6G",         ex:75000   },
  "MH01EF9999": { cls:"Two-Wheeler",           year:2021, transfers:0, owner:"Amit Verma",      model:"Bajaj Pulsar 150",        ex:110000  },
  "MH04GH2222": { cls:"Private Four-Wheeler",  year:2018, transfers:2, owner:"Sunita Rao",      model:"Hyundai i20 Sportz",      ex:850000  },
  "MH02IJ3333": { cls:"Commercial Vehicle",    year:2022, transfers:0, owner:"Rajesh Kumar",    model:"Tata Ace Gold",           ex:500000  },
  "MH09KL4444": { cls:"Private Four-Wheeler",  year:2017, transfers:0, owner:"Deepak Joshi",    model:"Honda City ZX",           ex:1200000 },
  "MH11MN5555": { cls:"Two-Wheeler",           year:2023, transfers:0, owner:"Kavita Singh",    model:"TVS Jupiter",             ex:80000   },
  "MH07PQ6666": { cls:"Two-Wheeler",           year:2020, transfers:0, owner:"Arun Nair",       model:"Royal Enfield Classic 350",ex:185000 },
  "MH03RS7777": { cls:"Private Four-Wheeler",  year:2022, transfers:0, owner:"Meena Patel",     model:"Tata Nexon XZ+",          ex:1100000 },
  "MH05TU8888": { cls:"Private Four-Wheeler",  year:2016, transfers:3, owner:"Vikram Shah",     model:"Maruti Dzire VXI",        ex:720000  },
};

// ── Market Prices (simulates Cars24 / CarDekho API) ───────────────────────────
const MARKET_DB = {
  "Maruti Swift VXI-2020":          520000,
  "Honda Activa 6G-2019":            52000,
  "Bajaj Pulsar 150-2021":           85000,
  "Hyundai i20 Sportz-2018":        580000,
  "Tata Ace Gold-2022":             420000,
  "Honda City ZX-2017":             650000,
  "TVS Jupiter-2023":                72000,
  "Royal Enfield Classic 350-2020": 160000,
  "Tata Nexon XZ+-2022":            920000,
  "Maruti Dzire VXI-2016":          280000,
};

// ── IRDAI Depreciation Table ──────────────────────────────────────────────────
const IRDAI_DEP = { 0:0.05, 1:0.15, 2:0.20, 3:0.30, 4:0.40, 5:0.50 };

// ── Agent Database ────────────────────────────────────────────────────────────
const AGENTS = {
  AGT001: { name:"Mohan Patel",    err:0.04, region:"Mumbai Central"  },
  AGT002: { name:"Sanjay Dubey",   err:0.22, region:"Pune"            },
  AGT003: { name:"Leela Nair",     err:0.08, region:"Thane"           },
  AGT004: { name:"Vikram Tiwari",  err:0.18, region:"Nagpur"          },
  AGT005: { name:"Anita Desai",    err:0.03, region:"Mumbai Western"  },
  AGT006: { name:"Ravi Menon",     err:0.11, region:"Nashik"          },
};

// ── Default Thresholds ────────────────────────────────────────────────────────
const DEFAULTS = { idvThresh:100000, idvDev:20, agentErr:15, yomDelta:1 };

// ── Demo Cases ────────────────────────────────────────────────────────────────
// 10 carefully chosen cases covering every scenario
const DEMO_CASES = [
  {
    id: "POL-2025-001",
    scenario: "Clean Policy",
    description: "First-hand 4W, honest IDV, clean agent, no prior claim",
    tag: "Expected: Auto-Approve",
    applicant: "Rahul Sharma",
    agent_id: "AGT001",
    reg: "MH12AB1234",
    declared_class: "Private Four-Wheeler",
    declared_yom: 2020,
    declared_idv: 480000,
    ncb: 20,
    iib: "none",
  },
  {
    id: "POL-2025-002",
    scenario: "Second-Hand Vehicle",
    description: "Honda Activa with 1 previous owner — Trigger 1 fires immediately",
    tag: "Expected: Manual Review (Trigger 1)",
    applicant: "Priya Mehta",
    agent_id: "AGT003",
    reg: "MH14CD5678",
    declared_class: "Two-Wheeler",
    declared_yom: 2019,
    declared_idv: 70000,
    ncb: 0,
    iib: "none",
  },
  {
    id: "POL-2025-003",
    scenario: "Low IDV — Below Threshold",
    description: "New scooter, IDV ₹72,000 — below ₹1L threshold, auto-approved with no query",
    tag: "Expected: Auto-Approve (no checks)",
    applicant: "Kavita Singh",
    agent_id: "AGT005",
    reg: "MH11MN5555",
    declared_class: "Two-Wheeler",
    declared_yom: 2023,
    declared_idv: 72000,
    ncb: 0,
    iib: "none",
  },
  {
    id: "POL-2025-004",
    scenario: "IDV Inflation",
    description: "Bajaj Pulsar IDV declared at ₹1.05L — IRDAI computed value is ₹66K (+59%)",
    tag: "Expected: Manual Review (IDV flag)",
    applicant: "Amit Verma",
    agent_id: "AGT001",
    reg: "MH01EF9999",
    declared_class: "Two-Wheeler",
    declared_yom: 2021,
    declared_idv: 105000,
    ncb: 0,
    iib: "none",
  },
  {
    id: "POL-2025-005",
    scenario: "Vehicle Class Mismatch",
    description: "Commercial vehicle (Tata Ace) declared as Private Four-Wheeler",
    tag: "Expected: Manual Review (class mismatch)",
    applicant: "Rajesh Kumar",
    agent_id: "AGT002",
    reg: "MH02IJ3333",
    declared_class: "Private Four-Wheeler",
    declared_yom: 2022,
    declared_idv: 410000,
    ncb: 0,
    iib: "none",
  },
  {
    id: "POL-2025-006",
    scenario: "NCB Fraud",
    description: "Claims 35% NCB but IIB shows a claim in 2023 — discount is fraudulent",
    tag: "Expected: Manual Review (NCB fraud)",
    applicant: "Deepak Joshi",
    agent_id: "AGT003",
    reg: "MH09KL4444",
    declared_class: "Private Four-Wheeler",
    declared_yom: 2017,
    declared_idv: 900000,
    ncb: 35,
    iib: "2023",
  },
  {
    id: "POL-2025-007",
    scenario: "Multiple Flags — Hold",
    description: "Wrong YOM declared + IDV inflated + NCB fraud + high-risk agent",
    tag: "Expected: HOLD (3+ flags)",
    applicant: "Sunita Rao",
    agent_id: "AGT004",
    reg: "MH04GH2222",
    declared_class: "Private Four-Wheeler",
    declared_yom: 2020,
    declared_idv: 850000,
    ncb: 25,
    iib: "2021",
  },
  {
    id: "POL-2025-008",
    scenario: "Vehicle Over 5 Years",
    description: "8-year-old Honda City — IDV cannot be auto-computed, mutual agreement zone",
    tag: "Expected: Manual Review (>5yr IDV)",
    applicant: "Arun Nair",
    agent_id: "AGT006",
    reg: "MH09KL4444",
    declared_class: "Private Four-Wheeler",
    declared_yom: 2017,
    declared_idv: 680000,
    ncb: 0,
    iib: "none",
  },
  {
    id: "POL-2025-009",
    scenario: "High-Risk Agent Only",
    description: "Policy looks clean on its own but submitted by an agent with 22% error rate",
    tag: "Expected: Manual Review (agent flag)",
    applicant: "Meena Patel",
    agent_id: "AGT002",
    reg: "MH03RS7777",
    declared_class: "Private Four-Wheeler",
    declared_yom: 2022,
    declared_idv: 950000,
    ncb: 0,
    iib: "none",
  },
  {
    id: "POL-2025-010",
    scenario: "Three Transfers — High Risk",
    description: "Maruti Dzire with 3 previous owners — Trigger 1 fires, insurer must review",
    tag: "Expected: Manual Review (Trigger 1)",
    applicant: "Vikram Shah",
    agent_id: "AGT006",
    reg: "MH05TU8888",
    declared_class: "Private Four-Wheeler",
    declared_yom: 2016,
    declared_idv: 350000,
    ncb: 0,
    iib: "none",
  },
];
