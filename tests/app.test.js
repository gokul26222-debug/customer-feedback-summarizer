const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const htmlPath = path.join(__dirname, "..", "outputs", "customer-feedback-summarizer.html");
const html = fs.readFileSync(htmlPath, "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);

assert(scriptMatch, "Expected inline app script to exist");

function createElement(id) {
  return {
    id,
    value: "",
    textContent: "",
    innerHTML: "",
    className: "",
    files: [],
    addEventListener() {}
  };
}

const elements = {};
[
  "csvFile",
  "feedback",
  "analyzeBtn",
  "sampleBtn",
  "clearBtn",
  "copyBtn",
  "metrics",
  "summary",
  "themes",
  "tickets",
  "decisionDashboard",
  "matches",
  "markdown"
].forEach(id => {
  elements[id] = createElement(id);
});

const sandbox = {
  console,
  navigator: {
    clipboard: {
      writeText: async () => {}
    }
  },
  window: {
    prompt: () => ""
  },
  FileReader: function FileReader() {},
  document: {
    getElementById(id) {
      if (!elements[id]) elements[id] = createElement(id);
      return elements[id];
    }
  }
};

const testExports = `
globalThis.__app = {
  state,
  normalize,
  tokens,
  classifyType,
  classifyTheme,
  severity,
  parseCsv,
  feedbackText,
  similarity,
  bestHistoryMatch,
  splitFeedback,
  priorityFromScore,
  confidenceForTheme,
  recommendationForTheme,
  analyze,
  makeMarkdown,
  escapeHtml,
  loadSample
};
`;

vm.createContext(sandbox);
vm.runInContext(`${scriptMatch[1]}\n${testExports}`, sandbox);

const app = sandbox.__app;

function test(name, fn) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (error) {
    console.error(`fail - ${name}`);
    throw error;
  }
}

test("CSV parser handles quoted commas and multiline values", () => {
  const rows = app.parseCsv('date,feedback_text,ticket_id\n2026-07-01,"Export fails, then says ""timeout""",BUG-1\n2026-07-02,"Line one\nLine two",BUG-2');
  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[0].feedback_text, 'Export fails, then says "timeout"');
  assert.strictEqual(rows[1].feedback_text, "Line one\nLine two");
});

test("feedback splitting handles blank lines and bullets", () => {
  const items = app.splitFeedback("\n- Export fails for big reports\n\n2. Need Slack integration soon\n");
  assert.strictEqual(JSON.stringify(items), JSON.stringify(["Export fails for big reports", "Need Slack integration soon"]));
});

test("classification detects type, theme, and severity", () => {
  const text = "Enterprise customer says CSV export fails for large reports";
  assert.strictEqual(app.classifyType(text), "bug");
  assert.strictEqual(app.classifyTheme(text), "Reporting and exports");
  assert.strictEqual(app.severity(text, "bug"), "high");
});

test("history matching finds related tickets", () => {
  app.state.history = app.parseCsv('feedback_text,ticket_id,status\n"Large report export timeout",BUG-124,Open');
  const match = app.bestHistoryMatch("Export fails for large reports");
  assert(match, "Expected a related ticket match");
  assert.strictEqual(match.ticket.ticket_id, "BUG-124");
});

test("empty analysis does not crash and produces empty summary", () => {
  elements.feedback.value = "";
  app.state.history = [];
  app.analyze();
  assert.strictEqual(app.state.analysis.feedback.length, 0);
  assert.strictEqual(app.state.analysis.themes.length, 0);
  assert(app.makeMarkdown().includes("No meaningful feedback was found."));
});

test("sample workflow produces themes, matches, and markdown", () => {
  app.loadSample();
  assert(app.state.analysis.feedback.length >= 5);
  assert(app.state.analysis.themes.length >= 3);
  assert(elements.decisionDashboard.innerHTML.includes("confidence"));
  assert(app.makeMarkdown().includes("Customer Feedback Summary"));
});

test("HTML escaping protects rendered feedback", () => {
  assert.strictEqual(app.escapeHtml('<img src=x onerror=alert(1)>'), "&lt;img src=x onerror=alert(1)&gt;");
});

console.log("All app tests passed.");
