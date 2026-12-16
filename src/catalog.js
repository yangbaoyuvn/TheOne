const E = ["executives", "board", "investors", "leads", "team", "clients", "self"];
const LEAD = ["executives", "board", "investors", "leads", "self"];
const FLOOR = ["executives", "leads", "team", "self"];
const MONEY = ["executives", "board", "investors", "leads", "self"];
const OUTSIDE = ["executives", "leads", "clients", "team", "self"];

function kpi(partial) {
  return { vol: 0.16, swing: 0.14, ...partial };
}

export const PURPOSE_GROUPS = [
  {
    id: "company",
    label: "Company",
    note: "Whether the business is on plan, and whether the cash can support it.",
  },
  {
    id: "revenue",
    label: "Revenue",
    note: "New business, the demand that creates it, and the accounts you already have.",
  },
  {
    id: "work",
    label: "Work",
    note: "The product, the daily work, committed projects, stores, and the supply network.",
  },
  {
    id: "world",
    label: "People and world",
    note: "The team that has to do the work, and what is happening beyond the company’s own books.",
  },
];

export const PURPOSES = [
  {
    id: "executive",
    group: "company",
    label: "Executive overview",
    hint: "Whether the company is on plan, and where attention should go.",
    layout: "executive",
    theme: "midnight",
    audience: "executives",
    titles: ["Operating review", "Company scorecard", "leadership briefing"],
    questions: [
      { id: "plan", text: "Are we on plan for this period?", fit: LEAD },
      { id: "growth", text: "Where is growth coming from?", fit: LEAD },
      { id: "risk", text: "What risk needs a decision now?", fit: ["executives", "board", "leads", "self"] },
      { id: "pace", text: "How long can we operate at this pace?", fit: MONEY },
    ],
    kpis: [
      kpi({ id: "revenue", name: "Revenue", hint: "Recognized in the period", unit: "currency", agg: "sum", higher: true, base: 2480000, fit: E }),
      kpi({ id: "margin", name: "Gross margin", hint: "After direct costs", unit: "percent", agg: "last", higher: true, base: 68.4, vol: 0.05, swing: 0.06, fit: LEAD }),
      kpi({ id: "nrr", name: "Net revenue retention", hint: "Expansion, net of churn", unit: "percent", agg: "last", higher: true, base: 112, vol: 0.04, swing: 0.05, fit: MONEY }),
      kpi({ id: "runway", name: "Cash runway", hint: "Months at the current burn", unit: "months", agg: "last", higher: true, base: 18.5, vol: 0.06, swing: 0.1, fit: MONEY }),
      kpi({ id: "customers", name: "Active customers", hint: "Customers active in the period", unit: "number", agg: "last", higher: true, base: 1280, fit: OUTSIDE }),
      kpi({ id: "nps", name: "NPS", hint: "Latest relationship score", unit: "score", agg: "last", higher: true, base: 46, vol: 0.1, swing: 0.18, fit: OUTSIDE }),
    ],
    breakdowns: [
      { id: "segment", title: "Revenue by segment", of: "revenue", items: ["Enterprise", "Mid-market", "Self-serve", "Partners"] },
      { id: "region", title: "Revenue by region", of: "revenue", items: ["North America", "Europe", "Asia Pacific", "Rest of world"] },
    ],
    table: {
      title: "Lines of business",
      columns: [
        { key: "name", label: "Line", kind: "text" },
        { key: "actual", label: "Actual", kind: "currency" },
        { key: "plan", label: "Plan", kind: "currency" },
        { key: "gap", label: "Gap", kind: "percent" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["Subscriptions", "Services", "Partnerships", "Usage", "Other"],
    },
    timeline: [
      { label: "Forecast locked", daysAgo: 18 },
      { label: "Monthly operating review", daysAgo: 9 },
      { label: "Board pre-read sent", daysAgo: 3 },
      { label: "This briefing", daysAgo: 0 },
    ],
  },
  {
    id: "sales",
    group: "revenue",
    label: "Sales performance",
    hint: "Whether the team will hit the number, and which part of the pipe is moving.",
    layout: "analytical",
    theme: "harbor",
    audience: "leads",
    titles: ["Sales desk", "Pipeline review", "bookings briefing"],
    questions: [
      { id: "pace", text: "Are bookings on pace for the period?", fit: ["executives", "board", "leads", "investors", "self"] },
      { id: "pipe", text: "Is there enough qualified pipeline to cover the plan?", fit: ["leads", "team", "executives", "self"] },
      { id: "slip", text: "Where are deals slipping?", fit: ["leads", "team", "self"] },
      { id: "win", text: "Is win rate holding as volume changes?", fit: LEAD.concat(["team"]) },
    ],
    kpis: [
      kpi({ id: "bookings", name: "Bookings", hint: "Closed-won in the period", unit: "currency", agg: "sum", higher: true, base: 960000, fit: E }),
      kpi({ id: "pipeline", name: "Qualified pipeline", hint: "Open pipeline, weighted later", unit: "currency", agg: "last", higher: true, base: 4200000, fit: FLOOR.concat(["executives", "board"]) }),
      kpi({ id: "win", name: "Win rate", hint: "Closed-won divided by decisions", unit: "percent", agg: "last", higher: true, base: 27.5, vol: 0.08, swing: 0.1, fit: E }),
      kpi({ id: "deal", name: "Average deal", hint: "Mean closed-won value", unit: "currency", agg: "last", higher: true, base: 18400, swing: 0.12, fit: ["leads", "team", "executives", "self"] }),
      kpi({ id: "cycle", name: "Cycle time", hint: "Median days from qualified to won", unit: "days", agg: "last", higher: false, base: 42, vol: 0.1, swing: 0.12, fit: FLOOR }),
      kpi({ id: "quota", name: "Quota attainment", hint: "Bookings against the period plan", unit: "percent", agg: "last", higher: true, base: 86, vol: 0.06, swing: 0.1, fit: ["executives", "leads", "team", "board", "self"] }),
    ],
    breakdowns: [
      { id: "segment", title: "Bookings by segment", of: "bookings", items: ["Enterprise", "Mid-market", "Commercial", "Partners"] },
      { id: "motion", title: "Bookings by motion", of: "bookings", items: ["New logo", "Expansion", "Renewal", "Partner sourced"] },
    ],
    funnel: [
      { name: "Leads", weight: 1000 },
      { name: "Qualified", weight: 460 },
      { name: "Proposal", weight: 210 },
      { name: "Negotiation", weight: 120 },
      { name: "Won", weight: 54 },
    ],
    table: {
      title: "Segment desk",
      columns: [
        { key: "name", label: "Segment", kind: "text" },
        { key: "bookings", label: "Bookings", kind: "currency" },
        { key: "pipeline", label: "Pipeline", kind: "currency" },
        { key: "win", label: "Win rate", kind: "percent" },
        { key: "cycle", label: "Cycle", kind: "days" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["Enterprise East", "Enterprise West", "Mid-market", "Commercial", "Partners", "Self-serve"],
    },
    timeline: [
      { label: "Quarter plan locked", daysAgo: 20 },
      { label: "Pipeline inspection", daysAgo: 8 },
      { label: "Forecast call", daysAgo: 2 },
      { label: "This desk", daysAgo: 0 },
    ],
  },
  {
    id: "product",
    group: "work",
    label: "Product analytics",
    hint: "Whether people reach value, stay, and use what you shipped.",
    layout: "analytical",
    theme: "slate",
    audience: "leads",
    titles: ["Product review", "Usage briefing", "activation report"],
    questions: [
      { id: "value", text: "Are new accounts reaching value?", fit: E },
      { id: "stay", text: "Is retention holding after the first month?", fit: LEAD.concat(["team"]) },
      { id: "adopt", text: "Which recent work is actually being used?", fit: FLOOR },
      { id: "load", text: "Is support load rising with usage?", fit: ["leads", "team", "executives", "self"] },
    ],
    kpis: [
      kpi({ id: "wau", name: "Weekly active", hint: "Accounts active in the last 7 days", unit: "number", agg: "last", higher: true, base: 6420, fit: E }),
      kpi({ id: "activation", name: "Activation", hint: "New accounts that reach the value event", unit: "percent", agg: "last", higher: true, base: 41.2, vol: 0.08, swing: 0.1, fit: E }),
      kpi({ id: "retention", name: "Retention, day 30", hint: "Share still active a month later", unit: "percent", agg: "last", higher: true, base: 54.8, vol: 0.06, swing: 0.08, fit: LEAD.concat(["team", "clients"]) }),
      kpi({ id: "adoption", name: "Feature adoption", hint: "Active accounts using the focus feature", unit: "percent", agg: "last", higher: true, base: 33, vol: 0.1, swing: 0.14, fit: FLOOR.concat(["clients"]) }),
      kpi({ id: "ttv", name: "Time to value", hint: "Median days to the value event", unit: "days", agg: "last", higher: false, base: 6.4, vol: 0.12, swing: 0.16, fit: FLOOR }),
      kpi({ id: "tickets", name: "Support tickets", hint: "Opened in the period", unit: "number", agg: "sum", higher: false, base: 380, fit: FLOOR }),
    ],
    breakdowns: [
      { id: "plan", title: "Active accounts by plan", of: "wau", items: ["Free", "Pro", "Business", "Enterprise"] },
      { id: "surface", title: "Adoption by surface", of: "adoption", items: ["Home", "Editor", "Sharing", "Reports", "Admin"] },
    ],
    funnel: [
      { name: "Signed up", weight: 1000 },
      { name: "Set up", weight: 720 },
      { name: "First value", weight: 410 },
      { name: "Invited a teammate", weight: 240 },
      { name: "Still active at day 30", weight: 180 },
    ],
    table: {
      title: "Focus features",
      columns: [
        { key: "name", label: "Feature", kind: "text" },
        { key: "adoption", label: "Adoption", kind: "percent" },
        { key: "wau", label: "Weekly users", kind: "number" },
        { key: "change", label: "Change", kind: "percent" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["Shared views", "Exports", "Comments", "Automations", "Mobile", "Search"],
    },
    timeline: [
      { label: "Release shipped", daysAgo: 16 },
      { label: "Activation experiment", daysAgo: 11 },
      { label: "Retention read", daysAgo: 4 },
      { label: "This review", daysAgo: 0 },
    ],
  },
  {
    id: "operations",
    group: "work",
    label: "Operations",
    hint: "Whether work is moving, promises are kept, and the queue is under control.",
    layout: "operational",
    theme: "grove",
    audience: "team",
    titles: ["Operations desk", "Delivery status", "floor briefing"],
    questions: [
      { id: "promise", text: "Are we keeping the promise on time?", fit: E },
      { id: "flow", text: "Is throughput keeping up with intake?", fit: FLOOR.concat(["executives"]) },
      { id: "risk", text: "Which incidents need an owner today?", fit: ["team", "leads", "executives", "self"] },
      { id: "backlog", text: "Is the backlog growing or shrinking?", fit: FLOOR },
    ],
    kpis: [
      kpi({ id: "ontime", name: "On-time rate", hint: "Work finished inside the promise", unit: "percent", agg: "last", higher: true, base: 93.5, vol: 0.04, swing: 0.05, fit: E }),
      kpi({ id: "cycle", name: "Cycle time", hint: "Median hours, shown in days", unit: "days", agg: "last", higher: false, base: 3.6, vol: 0.12, swing: 0.14, fit: FLOOR.concat(["executives"]) }),
      kpi({ id: "throughput", name: "Throughput", hint: "Items completed in the period", unit: "number", agg: "sum", higher: true, base: 860, fit: FLOOR.concat(["executives", "clients"]) }),
      kpi({ id: "incidents", name: "Open incidents", hint: "Still unresolved", unit: "number", agg: "last", higher: false, base: 7, vol: 0.3, swing: 0.4, fit: ["team", "leads", "executives", "self"] }),
      kpi({ id: "sla", name: "SLA attainment", hint: "Responses inside the agreement", unit: "percent", agg: "last", higher: true, base: 97.2, vol: 0.03, swing: 0.04, fit: OUTSIDE.concat(["board"]) }),
      kpi({ id: "backlog", name: "Backlog", hint: "Open items waiting", unit: "number", agg: "last", higher: false, base: 240, fit: FLOOR }),
    ],
    breakdowns: [
      { id: "queue", title: "Throughput by queue", of: "throughput", items: ["Intake", "Fulfillment", "Exceptions", "Returns"] },
      { id: "site", title: "On-time rate by site", of: "ontime", items: ["North", "Central", "South", "Remote"] },
    ],
    table: {
      title: "Queues",
      columns: [
        { key: "name", label: "Queue", kind: "text" },
        { key: "open", label: "Open", kind: "number" },
        { key: "done", label: "Done", kind: "number" },
        { key: "age", label: "Oldest", kind: "days" },
        { key: "sla", label: "SLA", kind: "percent" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["Intake", "Fulfillment", "Exceptions", "Returns", "Vendor", "Escalations"],
    },
    timeline: [
      { label: "Shift handoff", daysAgo: 1 },
      { label: "Incident review", daysAgo: 3 },
      { label: "Capacity check", daysAgo: 6 },
      { label: "This desk", daysAgo: 0 },
    ],
  },
  {
    id: "finance",
    group: "company",
    label: "Finance",
    hint: "Revenue, spend, margin, and how long the cash lasts.",
    layout: "executive",
    theme: "paper",
    audience: "executives",
    titles: ["Finance review", "Cash and margin", "monthly close"],
    questions: [
      { id: "plan", text: "Where are we against the plan?", fit: MONEY.concat(["team"]) },
      { id: "spend", text: "Is spend tracking the plan, or running ahead?", fit: MONEY.concat(["team"]) },
      { id: "cash", text: "How many months of runway remain?", fit: MONEY },
      { id: "collect", text: "Are we collecting what we invoice?", fit: ["executives", "leads", "team", "self"] },
    ],
    kpis: [
      kpi({ id: "revenue", name: "Revenue", hint: "Recognized in the period", unit: "currency", agg: "sum", higher: true, base: 1860000, fit: E }),
      kpi({ id: "opex", name: "Operating expenses", hint: "Spend in the period", unit: "currency", agg: "sum", higher: false, base: 1420000, fit: MONEY.concat(["team"]) }),
      kpi({ id: "margin", name: "Operating margin", hint: "After operating expenses", unit: "percent", agg: "last", higher: true, base: 14.6, vol: 0.08, swing: 0.2, fit: MONEY.concat(["team"]) }),
      kpi({ id: "burn", name: "Net burn", hint: "Cash out, net of collections", unit: "currency", agg: "sum", higher: false, base: 280000, fit: MONEY }),
      kpi({ id: "runway", name: "Runway", hint: "Months of cash at this burn", unit: "months", agg: "last", higher: true, base: 16.2, vol: 0.05, swing: 0.1, fit: MONEY }),
      kpi({ id: "collect", name: "Collections", hint: "Invoices collected in the period", unit: "percent", agg: "last", higher: true, base: 91, vol: 0.05, swing: 0.07, fit: ["executives", "leads", "team", "clients", "self"] }),
    ],
    breakdowns: [
      { id: "spend", title: "Spend by function", of: "opex", items: ["People", "Infrastructure", "Go to market", "G&A"] },
      { id: "revenue", title: "Revenue by line", of: "revenue", items: ["Subscriptions", "Services", "Usage", "Other"] },
    ],
    table: {
      title: "Against the plan",
      columns: [
        { key: "name", label: "Line", kind: "text" },
        { key: "actual", label: "Actual", kind: "currency" },
        { key: "plan", label: "Plan", kind: "currency" },
        { key: "gap", label: "Gap", kind: "percent" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["Revenue", "Cost of revenue", "People", "Infrastructure", "Go to market", "G&A"],
    },
    timeline: [
      { label: "Books closed", daysAgo: 12 },
      { label: "Forecast refresh", daysAgo: 7 },
      { label: "Cash review", daysAgo: 2 },
      { label: "This review", daysAgo: 0 },
    ],
  },
  {
    id: "marketing",
    group: "revenue",
    label: "Marketing",
    hint: "What the team sourced, what it cost, and what converted.",
    layout: "narrative",
    theme: "ember",
    audience: "leads",
    titles: ["Growth review", "Pipeline sourced", "channel briefing"],
    questions: [
      { id: "sourced", text: "How much pipeline did we source?", fit: LEAD.concat(["team"]) },
      { id: "cost", text: "What did a new customer cost?", fit: MONEY.concat(["team"]) },
      { id: "convert", text: "Where does conversion drop?", fit: FLOOR.concat(["executives"]) },
      { id: "mix", text: "Which channel is earning its spend?", fit: ["leads", "team", "executives", "self"] },
    ],
    kpis: [
      kpi({ id: "sourced", name: "Pipeline sourced", hint: "Qualified pipeline from marketing", unit: "currency", agg: "sum", higher: true, base: 1540000, fit: E }),
      kpi({ id: "cac", name: "CAC", hint: "Cost to acquire a customer", unit: "currency", agg: "last", higher: false, base: 820, swing: 0.16, fit: MONEY.concat(["team", "leads"]) }),
      kpi({ id: "roas", name: "ROAS", hint: "Return on ad spend", unit: "ratio", agg: "last", higher: true, base: 3.4, vol: 0.1, swing: 0.16, fit: ["leads", "team", "executives", "investors", "self"] }),
      kpi({ id: "mql", name: "Qualified leads", hint: "Leads accepted in the period", unit: "number", agg: "sum", higher: true, base: 640, fit: FLOOR.concat(["executives", "clients"]) }),
      kpi({ id: "cvr", name: "Visit to lead", hint: "Visits that become a lead", unit: "percent", agg: "last", higher: true, base: 3.8, vol: 0.12, swing: 0.18, fit: FLOOR }),
      kpi({ id: "organic", name: "Organic visits", hint: "Unpaid sessions in the period", unit: "number", agg: "sum", higher: true, base: 82000, fit: ["leads", "team", "executives", "self"] }),
    ],
    breakdowns: [
      { id: "channel", title: "Pipeline by channel", of: "sourced", items: ["Paid search", "Paid social", "Organic", "Events", "Partners"] },
      { id: "campaign", title: "Pipeline by campaign", of: "sourced", items: ["Brand", "Category", "Competitor", "Lifecycle", "Launch"] },
    ],
    funnel: [
      { name: "Visits", weight: 1000 },
      { name: "Leads", weight: 38 },
      { name: "Qualified", weight: 16 },
      { name: "Opportunity", weight: 7 },
      { name: "Won", weight: 2 },
    ],
    table: {
      title: "Channels",
      columns: [
        { key: "name", label: "Channel", kind: "text" },
        { key: "spend", label: "Spend", kind: "currency" },
        { key: "pipeline", label: "Pipeline", kind: "currency" },
        { key: "cvr", label: "Visit to lead", kind: "percent" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["Paid search", "Paid social", "Organic", "Events", "Partners", "Lifecycle"],
    },
    timeline: [
      { label: "Campaign launched", daysAgo: 21 },
      { label: "Spend reallocated", daysAgo: 9 },
      { label: "Creative refresh", daysAgo: 4 },
      { label: "This review", daysAgo: 0 },
    ],
  },
  {
    id: "project",
    group: "work",
    label: "Project delivery",
    hint: "Which work is on track, what is blocked, and how the budget is holding.",
    layout: "operational",
    theme: "slate",
    audience: "leads",
    titles: ["Delivery review", "Project status", "portfolio briefing"],
    questions: [
      { id: "track", text: "Which projects are off track?", fit: E },
      { id: "milestone", text: "Did we hit the milestones we promised?", fit: ["executives", "leads", "team", "clients", "self"] },
      { id: "block", text: "What is blocked, and for how long?", fit: FLOOR },
      { id: "budget", text: "Is the budget still intact?", fit: MONEY.concat(["team", "clients"]) },
    ],
    kpis: [
      kpi({ id: "ontrack", name: "On track", hint: "Projects inside time and scope", unit: "percent", agg: "last", higher: true, base: 72, vol: 0.08, swing: 0.1, fit: E }),
      kpi({ id: "milestones", name: "Milestones hit", hint: "Due milestones completed", unit: "percent", agg: "last", higher: true, base: 81, vol: 0.07, swing: 0.1, fit: OUTSIDE.concat(["board"]) }),
      kpi({ id: "remaining", name: "Budget remaining", hint: "Share of budget still unspent", unit: "percent", agg: "last", higher: true, base: 38, vol: 0.08, swing: 0.12, fit: MONEY.concat(["team", "clients"]) }),
      kpi({ id: "blockers", name: "Open blockers", hint: "Items stopped on a dependency", unit: "number", agg: "last", higher: false, base: 9, vol: 0.25, swing: 0.35, fit: FLOOR.concat(["clients"]) }),
      kpi({ id: "velocity", name: "Velocity", hint: "Points completed in the period", unit: "number", agg: "sum", higher: true, base: 128, fit: FLOOR }),
      kpi({ id: "scope", name: "Scope change", hint: "Scope added after kickoff", unit: "percent", agg: "last", higher: false, base: 12, vol: 0.2, swing: 0.3, fit: ["leads", "executives", "clients", "self"] }),
    ],
    breakdowns: [
      { id: "status", title: "Projects by status", of: "ontrack", items: ["On track", "At risk", "Off track", "Not started"] },
      { id: "stream", title: "Velocity by stream", of: "velocity", items: ["Platform", "Product", "Data", "Internal"] },
    ],
    table: {
      title: "Portfolio",
      columns: [
        { key: "name", label: "Project", kind: "text" },
        { key: "progress", label: "Complete", kind: "percent" },
        { key: "budget", label: "Budget left", kind: "percent" },
        { key: "blockers", label: "Blockers", kind: "number" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["Platform migration", "Billing rewrite", "Mobile release", "Warehouse cutover", "Client portal", "Internal tools"],
    },
    timeline: [
      { label: "Steering review", daysAgo: 14 },
      { label: "Scope decision", daysAgo: 6 },
      { label: "Release candidate", daysAgo: 2 },
      { label: "This review", daysAgo: 0 },
    ],
  },
  {
    id: "team",
    group: "world",
    label: "Team and hiring",
    hint: "Headcount, hiring pace, and whether people are staying.",
    layout: "executive",
    theme: "paper",
    audience: "executives",
    titles: ["People review", "Hiring and retention", "team briefing"],
    questions: [
      { id: "staffed", text: "Are we staffed for the plan?", fit: ["executives", "leads", "board", "self"] },
      { id: "hire", text: "Is hiring converting offers into starts?", fit: FLOOR.concat(["executives"]) },
      { id: "stay", text: "Is attrition inside a range we can absorb?", fit: LEAD.concat(["team"]) },
      { id: "fill", text: "How long are critical roles staying open?", fit: ["leads", "team", "executives", "self"] },
    ],
    kpis: [
      kpi({ id: "headcount", name: "Headcount", hint: "People employed at period end", unit: "number", agg: "last", higher: true, base: 186, vol: 0.04, swing: 0.05, fit: ["executives", "board", "leads", "investors", "self"] }),
      kpi({ id: "accept", name: "Offer accept rate", hint: "Offers that were accepted", unit: "percent", agg: "last", higher: true, base: 78, vol: 0.08, swing: 0.1, fit: FLOOR.concat(["executives", "board"]) }),
      kpi({ id: "fill", name: "Time to fill", hint: "Median days a role stays open", unit: "days", agg: "last", higher: false, base: 48, vol: 0.1, swing: 0.14, fit: FLOOR.concat(["executives"]) }),
      kpi({ id: "enps", name: "eNPS", hint: "Latest employee score", unit: "score", agg: "last", higher: true, base: 32, vol: 0.12, swing: 0.2, fit: ["executives", "leads", "team", "board", "self"] }),
      kpi({ id: "attrition", name: "Attrition", hint: "Annualized regrettable attrition", unit: "percent", agg: "last", higher: false, base: 11.5, vol: 0.1, swing: 0.16, fit: LEAD.concat(["team"]) }),
      kpi({ id: "filled", name: "Roles filled", hint: "Roles closed in the period", unit: "number", agg: "sum", higher: true, base: 8, vol: 0.3, swing: 0.35, fit: FLOOR.concat(["executives"]) }),
    ],
    breakdowns: [
      { id: "function", title: "Headcount by function", of: "headcount", items: ["Product", "Engineering", "Go to market", "Operations", "G&A"] },
      { id: "req", title: "Open roles by function", of: "filled", items: ["Engineering", "Design", "Sales", "Support"] },
    ],
    table: {
      title: "Hiring by function",
      columns: [
        { key: "name", label: "Function", kind: "text" },
        { key: "open", label: "Open roles", kind: "number" },
        { key: "filled", label: "Filled", kind: "number" },
        { key: "fill", label: "Time to fill", kind: "days" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["Engineering", "Product", "Design", "Sales", "Marketing", "Support"],
    },
    timeline: [
      { label: "Headcount plan set", daysAgo: 24 },
      { label: "Offer cycle", daysAgo: 10 },
      { label: "Engagement survey", daysAgo: 5 },
      { label: "This review", daysAgo: 0 },
    ],
  },
  {
    id: "briefing",
    group: "world",
    label: "News and market briefing",
    hint: "What moved, what it means, and what to watch next.",
    layout: "narrative",
    theme: "midnight",
    audience: "executives",
    titles: ["Morning briefing", "Market note", "news desk"],
    questions: [
      { id: "move", text: "What moved enough to matter?", fit: LEAD },
      { id: "attention", text: "Which stories are drawing attention?", fit: E },
      { id: "watch", text: "What should we watch before the next decision?", fit: ["executives", "board", "leads", "self"] },
      { id: "coverage", text: "Is the brief covering the desks that moved?", fit: FLOOR.concat(["executives"]) },
    ],
    kpis: [
      kpi({ id: "index", name: "Market index", hint: "A composite of the markets in this brief", unit: "number", agg: "last", higher: true, base: 4120, vol: 0.04, swing: 0.06, fit: E }),
      kpi({ id: "reach", name: "Reach", hint: "Readers of the brief in the period", unit: "number", agg: "sum", higher: true, base: 186000, fit: E }),
      kpi({ id: "read", name: "Read through", hint: "Opens that finish the brief", unit: "percent", agg: "last", higher: true, base: 61, vol: 0.08, swing: 0.1, fit: FLOOR.concat(["executives"]) }),
      kpi({ id: "stories", name: "Stories", hint: "Items filed in the period", unit: "number", agg: "sum", higher: true, base: 24, vol: 0.2, swing: 0.25, fit: FLOOR }),
      kpi({ id: "voice", name: "Share of voice", hint: "Our coverage against the field", unit: "percent", agg: "last", higher: true, base: 18.4, vol: 0.1, swing: 0.14, fit: LEAD.concat(["team"]) }),
      kpi({ id: "watches", name: "Open watches", hint: "Items flagged for the next decision", unit: "number", agg: "last", higher: false, base: 6, vol: 0.3, swing: 0.4, fit: ["executives", "leads", "self"] }),
    ],
    breakdowns: [
      { id: "desk", title: "Reach by desk", of: "reach", items: ["Markets", "Companies", "Policy", "Technology"] },
      { id: "region", title: "Reach by region", of: "reach", items: ["North America", "Europe", "Asia Pacific", "Rest of world"] },
    ],
    funnel: [
      { name: "Seen", weight: 1000 },
      { name: "Opened", weight: 640 },
      { name: "Read through", weight: 390 },
      { name: "Saved", weight: 120 },
    ],
    table: {
      title: "The brief",
      columns: [
        { key: "name", label: "Topic", kind: "text" },
        { key: "stories", label: "Stories", kind: "number" },
        { key: "reach", label: "Reach", kind: "number" },
        { key: "change", label: "Move", kind: "percent" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["Rates", "Energy", "Technology", "Trade", "Labor", "Housing"],
    },
    timeline: [
      { label: "Wire opened", daysAgo: 1 },
      { label: "Desk meeting", daysAgo: 1 },
      { label: "Brief locked", daysAgo: 0 },
      { label: "This briefing", daysAgo: 0 },
    ],
  },
  {
    id: "success",
    group: "revenue",
    label: "Customer success",
    hint: "Whether accounts are healthy, renewing, and expanding.",
    layout: "analytical",
    theme: "harbor",
    audience: "leads",
    titles: ["Account review", "Renewal desk", "customer briefing"],
    questions: [
      { id: "health", text: "Which accounts are unhealthy?", fit: FLOOR.concat(["executives"]) },
      { id: "renew", text: "Are renewals coming in on time?", fit: E },
      { id: "expand", text: "Where is expansion coming from?", fit: LEAD.concat(["team"]) },
      { id: "onboard", text: "How long until a new account reaches value?", fit: FLOOR },
    ],
    kpis: [
      kpi({ id: "grr", name: "Gross retention", hint: "Revenue kept, before expansion", unit: "percent", agg: "last", higher: true, base: 91.4, vol: 0.04, swing: 0.05, fit: E }),
      kpi({ id: "health", name: "Healthy accounts", hint: "Accounts above the health line", unit: "percent", agg: "last", higher: true, base: 74, vol: 0.06, swing: 0.08, fit: E }),
      kpi({ id: "renewal", name: "Renewal rate", hint: "Due renewals that closed", unit: "percent", agg: "last", higher: true, base: 88, vol: 0.06, swing: 0.08, fit: LEAD.concat(["team"]) }),
      kpi({ id: "expansion", name: "Expansion", hint: "Added revenue from current accounts", unit: "currency", agg: "sum", higher: true, base: 420000, fit: MONEY.concat(["team"]) }),
      kpi({ id: "onboard", name: "Time to value", hint: "Median days for a new account", unit: "days", agg: "last", higher: false, base: 21, vol: 0.12, swing: 0.16, fit: FLOOR }),
      kpi({ id: "risk", name: "At-risk accounts", hint: "Accounts below the health line", unit: "number", agg: "last", higher: false, base: 18, vol: 0.2, swing: 0.25, fit: FLOOR.concat(["executives"]) }),
    ],
    breakdowns: [
      { id: "segment", title: "Expansion by segment", of: "expansion", items: ["Enterprise", "Mid-market", "Commercial", "Partners"] },
      { id: "healthmix", title: "Accounts by health", of: "health", items: ["Healthy", "Watch", "At risk", "Churned"] },
    ],
    funnel: [
      { name: "Accounts", weight: 1000 },
      { name: "Healthy", weight: 740 },
      { name: "Renewal due", weight: 310 },
      { name: "Renewed", weight: 270 },
      { name: "Expanded", weight: 90 },
    ],
    table: {
      title: "Segments",
      columns: [
        { key: "name", label: "Segment", kind: "text" },
        { key: "accounts", label: "Accounts", kind: "number" },
        { key: "health", label: "Healthy", kind: "percent" },
        { key: "renewal", label: "Renewal", kind: "percent" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["Enterprise", "Mid-market", "Commercial", "Partners", "Self-serve", "Public sector"],
    },
    timeline: [
      { label: "Health model refreshed", daysAgo: 16 },
      { label: "Renewal forecast", daysAgo: 8 },
      { label: "At-risk review", daysAgo: 3 },
      { label: "This review", daysAgo: 0 },
    ],
  },
  {
    id: "retail",
    group: "work",
    label: "Retail",
    hint: "Whether stores are selling, stocking, and turning visits into purchases.",
    layout: "operational",
    theme: "ember",
    audience: "leads",
    titles: ["Store review", "Trading desk", "retail briefing"],
    questions: [
      { id: "sales", text: "Are sales on pace for the period?", fit: E },
      { id: "convert", text: "Are visits turning into purchases?", fit: FLOOR.concat(["executives"]) },
      { id: "stock", text: "Where are we out of stock?", fit: FLOOR },
      { id: "basket", text: "Is the basket holding as traffic changes?", fit: ["leads", "team", "executives", "self"] },
    ],
    kpis: [
      kpi({ id: "sales", name: "Sales", hint: "Sold in the period", unit: "currency", agg: "sum", higher: true, base: 3120000, fit: E }),
      kpi({ id: "conversion", name: "Conversion", hint: "Visits that become a purchase", unit: "percent", agg: "last", higher: true, base: 3.6, vol: 0.1, swing: 0.14, fit: E }),
      kpi({ id: "basket", name: "Average basket", hint: "Mean purchase value", unit: "currency", agg: "last", higher: true, base: 64, swing: 0.1, fit: FLOOR.concat(["executives"]) }),
      kpi({ id: "traffic", name: "Visits", hint: "Store and site visits in the period", unit: "number", agg: "sum", higher: true, base: 480000, fit: FLOOR.concat(["executives"]) }),
      kpi({ id: "units", name: "Units sold", hint: "Items sold in the period", unit: "number", agg: "sum", higher: true, base: 86000, fit: FLOOR }),
      kpi({ id: "stockouts", name: "Stockouts", hint: "Items unavailable at a store", unit: "number", agg: "last", higher: false, base: 42, vol: 0.25, swing: 0.3, fit: FLOOR.concat(["executives"]) }),
    ],
    breakdowns: [
      { id: "channel", title: "Sales by channel", of: "sales", items: ["Stores", "Site", "App", "Marketplace"] },
      { id: "category", title: "Sales by category", of: "sales", items: ["Apparel", "Home", "Grocery", "Seasonal"] },
    ],
    funnel: [
      { name: "Visits", weight: 1000 },
      { name: "Browsed", weight: 620 },
      { name: "Added", weight: 180 },
      { name: "Purchased", weight: 36 },
    ],
    table: {
      title: "Regions",
      columns: [
        { key: "name", label: "Region", kind: "text" },
        { key: "sales", label: "Sales", kind: "currency" },
        { key: "conversion", label: "Conversion", kind: "percent" },
        { key: "stockouts", label: "Stockouts", kind: "number" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["North", "Central", "South", "Coast", "Outlet", "Site"],
    },
    timeline: [
      { label: "Range locked", daysAgo: 18 },
      { label: "Promotion started", daysAgo: 7 },
      { label: "Stock check", daysAgo: 2 },
      { label: "This review", daysAgo: 0 },
    ],
  },
  {
    id: "supply",
    group: "work",
    label: "Supply chain",
    hint: "Whether orders are filled, on time, and at the expected cost.",
    layout: "operational",
    theme: "grove",
    audience: "team",
    titles: ["Supply desk", "Fulfillment status", "network briefing"],
    questions: [
      { id: "fill", text: "Are we filling what was ordered?", fit: E },
      { id: "ontime", text: "Are shipments arriving inside the promise?", fit: OUTSIDE.concat(["board"]) },
      { id: "cost", text: "Is freight cost inside the plan?", fit: MONEY.concat(["team"]) },
      { id: "back", text: "Where are backorders building?", fit: FLOOR },
    ],
    kpis: [
      kpi({ id: "fill", name: "Fill rate", hint: "Ordered units that shipped complete", unit: "percent", agg: "last", higher: true, base: 96.2, vol: 0.03, swing: 0.04, fit: E }),
      kpi({ id: "ontime", name: "On-time shipments", hint: "Shipments inside the promise", unit: "percent", agg: "last", higher: true, base: 94.1, vol: 0.04, swing: 0.05, fit: E }),
      kpi({ id: "cycle", name: "Order cycle", hint: "Median days from order to delivery", unit: "days", agg: "last", higher: false, base: 4.8, vol: 0.12, swing: 0.16, fit: FLOOR.concat(["executives"]) }),
      kpi({ id: "freight", name: "Freight cost", hint: "Spend to move goods in the period", unit: "currency", agg: "sum", higher: false, base: 640000, fit: MONEY.concat(["team"]) }),
      kpi({ id: "turns", name: "Inventory turns", hint: "How often stock turns in a year", unit: "ratio", agg: "last", higher: true, base: 6.4, vol: 0.08, swing: 0.1, fit: LEAD.concat(["team"]) }),
      kpi({ id: "backorders", name: "Backorders", hint: "Orders still short", unit: "number", agg: "last", higher: false, base: 31, vol: 0.25, swing: 0.3, fit: FLOOR }),
    ],
    breakdowns: [
      { id: "lane", title: "Freight by lane", of: "freight", items: ["Domestic ground", "Air", "Ocean", "Last mile"] },
      { id: "node", title: "Fill rate by node", of: "fill", items: ["East", "Central", "West", "Import"] },
    ],
    table: {
      title: "Lanes",
      columns: [
        { key: "name", label: "Lane", kind: "text" },
        { key: "orders", label: "Orders", kind: "number" },
        { key: "ontime", label: "On time", kind: "percent" },
        { key: "cycle", label: "Cycle", kind: "days" },
        { key: "status", label: "Status", kind: "status" },
      ],
      rows: ["Domestic ground", "Air", "Ocean", "Last mile", "Returns", "Transfers"],
    },
    timeline: [
      { label: "Carrier review", daysAgo: 12 },
      { label: "Peak plan set", daysAgo: 6 },
      { label: "Lane exception", daysAgo: 2 },
      { label: "This desk", daysAgo: 0 },
    ],
  },
];

export const AUDIENCES = [
  { id: "executives", label: "Executive team", hint: "A weekly or monthly operating view" },
  { id: "board", label: "Board", hint: "Fewer numbers, outcomes over activity" },
  { id: "leads", label: "Function leads", hint: "Enough detail to steer the work" },
  { id: "team", label: "The working team", hint: "The desk people open every day" },
  { id: "clients", label: "Clients", hint: "A clean view of their results" },
  { id: "investors", label: "Investors", hint: "Growth, efficiency, and runway" },
  { id: "self", label: "Just me", hint: "A private page for your own decisions" },
];

export const PERIODS = [
  { id: "today", label: "Today", hint: "An intraday read" },
  { id: "week", label: "This week", hint: "The working week" },
  { id: "month", label: "This month", hint: "Month to date" },
  { id: "quarter", label: "This quarter", hint: "The planning cycle, to date" },
  { id: "year", label: "This year", hint: "Year to date" },
  { id: "trailing", label: "Trailing 12 months", hint: "A year of trend, without a calendar edge" },
];

export const COMPARISONS = [
  { id: "previous", label: "Previous period", hint: "Against the period just before" },
  { id: "yoy", label: "Same period last year", hint: "Against the year-ago window" },
  { id: "target", label: "Plan", hint: "Against the number you said you would hit" },
  { id: "forecast", label: "Latest forecast", hint: "Against the most recent call" },
];

export const LAYOUTS = [
  { id: "executive", label: "Executive", hint: "Few numbers, shown large, with a point of view", wire: "exec" },
  { id: "analytical", label: "Analytical", hint: "Trend, breakdown, and a table you can read", wire: "analytical" },
  { id: "operational", label: "Operational", hint: "Status, signals, and the work in front of the team", wire: "ops" },
  { id: "narrative", label: "Narrative", hint: "A headline, then the evidence under it", wire: "story" },
  { id: "compact", label: "Compact", hint: "More of the page, on one dense screen", wire: "compact" },
];

export const THEMES = [
  { id: "midnight", label: "Midnight", hint: "Dark and quiet, for a room", swatch: ["#0c0e12", "#8ea2ff"] },
  { id: "paper", label: "Paper", hint: "Warm light, for daylight and print", swatch: ["#f3efe6", "#1f4d3a"] },
  { id: "harbor", label: "Harbor", hint: "Cool light, deep blue", swatch: ["#f3f6fb", "#1d4e89"] },
  { id: "grove", label: "Grove", hint: "Deep green, calm and serious", swatch: ["#101613", "#b7d7a8"] },
  { id: "slate", label: "Slate", hint: "Neutral gray, the figures do the talking", swatch: ["#f2f3f5", "#1f2328"] },
  { id: "ember", label: "Ember", hint: "Warm dark, amber accent", swatch: ["#161311", "#e0a15a"] },
];

export const DENSITIES = [
  { id: "calm", label: "Calm", hint: "Room to read" },
  { id: "balanced", label: "Balanced", hint: "A working page" },
  { id: "dense", label: "Dense", hint: "More on the screen" },
];

export const CHARTS = [
  { id: "area", label: "Area", hint: "A filled trend, good for a single story" },
  { id: "line", label: "Line", hint: "The shape, without the fill" },
  { id: "bar", label: "Bars", hint: "Each bucket on its own" },
];

export const WIDTHS = [
  { id: "comfortable", label: "Comfortable", hint: "A column you can present" },
  { id: "wide", label: "Wide", hint: "Use the full desk" },
];

export const CURRENCIES = [
  { id: "USD", label: "USD" },
  { id: "EUR", label: "EUR" },
  { id: "GBP", label: "GBP" },
  { id: "VND", label: "VND" },
];

export const NOTATIONS = [
  { id: "compact", label: "Compact", hint: "2.5M" },
  { id: "exact", label: "Exact", hint: "2,480,000" },
];

export const SECTIONS = [
  { id: "trend", label: "Trend", hint: "How the lead measure moved" },
  { id: "breakdown", label: "Breakdown", hint: "Where the result comes from" },
  { id: "goals", label: "Goals", hint: "Progress against the plan" },
  { id: "alerts", label: "Signals", hint: "What needs a look" },
  { id: "funnel", label: "Funnel", hint: "Conversion across stages" },
  { id: "timeline", label: "Timeline", hint: "What happened around this page" },
  { id: "table", label: "Detail", hint: "Line by line" },
];

export const STEPS = [
  { id: "purpose", label: "Purpose", fields: ["purpose"] },
  { id: "audience", label: "Audience", fields: ["audience"] },
  { id: "identity", label: "Name", fields: ["title", "organization"] },
  { id: "time", label: "Time", fields: ["period", "comparison"] },
  { id: "questions", label: "Questions", fields: ["questions"] },
  { id: "metrics", label: "Measures", fields: ["metrics"] },
  { id: "figures", label: "Figures", fields: ["pins"] },
  { id: "composition", label: "Composition", fields: ["layout", "sections"] },
  { id: "format", label: "Format", fields: ["theme", "density", "chart", "width", "currency", "notation"] },
  { id: "review", label: "Brief", fields: ["headline"] },
];

export function purposeById(id) {
  return PURPOSES.find((item) => item.id === id) || null;
}

export function purposeGroupById(id) {
  return PURPOSE_GROUPS.find((item) => item.id === id) || null;
}

export function findById(list, id) {
  return list.find((item) => item.id === id) || null;
}
