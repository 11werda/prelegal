// Run with: node --test frontend/   (uses Node's built-in test runner, no installs)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { renderNda, formatDate } = require("./nda.js");

const strip = (html) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

const sample = {
  purpose: "Exploring a joint venture.",
  effectiveDate: "2026-12-19",
  mndaTermType: "years",
  mndaTermYears: "2",
  confTermType: "perpetual",
  governingLaw: "Delaware",
  jurisdiction: "New Castle, DE",
  party1: { name: "Ada Lovelace", title: "CEO", company: "Analytical Ltd", address: "ada@example.com" },
  party2: { name: "Alan Turing", company: "Bletchley Inc" },
};

test("fills cover page values", () => {
  const text = strip(renderNda(sample));
  for (const value of ["Exploring a joint venture.", "December 19, 2026", "Expires 2 years from Effective Date",
    "Governing Law: Delaware", "Jurisdiction: New Castle, DE", "Ada Lovelace", "Analytical Ltd", "ada@example.com", "Bletchley Inc"]) {
    assert.ok(text.includes(value), `missing: ${value}`);
  }
});

test("ticks the selected term options", () => {
  const text = strip(renderNda(sample));
  assert.ok(text.includes("☒ Expires"));
  assert.ok(text.includes("☐ Continues until terminated"));
  assert.ok(text.includes("☒ In perpetuity"));
  assert.ok(text.includes("☐ [1 year(s)] from Effective Date"));
});

test("substitutes governing law and jurisdiction into the Standard Terms", () => {
  const text = strip(renderNda(sample));
  assert.ok(text.includes("the laws of the State of Delaware, without regard"));
  assert.ok(text.includes("courts located in New Castle, DE."));
  assert.ok(!text.includes("{{"), "unreplaced placeholder");
});

test("blank fields show visible placeholders", () => {
  const text = strip(renderNda({ governingLaw: "", party1: {} }));
  assert.ok(text.includes("Governing Law: [Governing Law]"));
  assert.ok(text.includes("[Name]"));
  assert.ok(text.includes("[Effective Date]"));
});

test("escapes user input", () => {
  const html = renderNda({ purpose: "<img src=x onerror=alert(1)>" });
  assert.ok(!html.includes("<img"));
  assert.ok(html.includes("&lt;img"));
});

test("formats ISO dates and rejects bad input", () => {
  assert.equal(formatDate("2026-01-05"), "January 5, 2026");
  assert.equal(formatDate("nope"), "");
});

test("Standard Terms text matches templates/Mutual-NDA.md", () => {
  // Guards against drift between the embedded text and the source template.
  const md = fs.readFileSync(path.join(__dirname, "..", "templates", "Mutual-NDA.md"), "utf8");
  const normalize = (s) => s
    .replace(/<span class="coverpage_link">([^<]+)<\/span>/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\d+\.\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  const clauses = md.split("\n").filter((l) => /^\d+\. /.test(l)).map(normalize);
  const rendered = strip(renderNda({ governingLaw: "Governing Law", jurisdiction: "Jurisdiction" }));
  assert.equal(clauses.length, 11);
  for (const clause of clauses) assert.ok(rendered.includes(clause), `clause differs: ${clause.slice(0, 60)}…`);
});
