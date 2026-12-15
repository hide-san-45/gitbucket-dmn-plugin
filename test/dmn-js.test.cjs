const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { TextDecoder } = require("node:util");
const { JSDOM } = require("jsdom");

const viewerScript = fs.readFileSync("src/main/resources/dmn/viewer.js", "utf8");
const library = fs.readFileSync("node_modules/dmn-js/dist/dmn-navigated-viewer.production.min.js", "utf8");
const fixture = fs.readFileSync("test/fixtures/decision.dmn", "utf8");
const complexFixture = fs.readFileSync("test/fixtures/complex_decision.dmn", "utf8");

async function render(xml) {
  const encoded = Buffer.from(xml).toString("base64");
  const dom = new JSDOM(`<div class="gitbucket-dmn" data-dmn-xml="${encoded}">
    <p class="gitbucket-dmn-status"></p>
    <label class="gitbucket-dmn-navigation" hidden><select></select></label>
    <div class="gitbucket-dmn-canvas"></div></div>`, {
    runScripts: "outside-only",
    pretendToBeVisual: true
  });
  dom.window.TextDecoder = TextDecoder;
  dom.window.console.error = () => {};
  dom.window.console.warn = () => {};
  dom.window.eval(library);
  dom.window.eval(viewerScript);
  dom.window.document.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
  await new Promise(resolve => setTimeout(resolve, 100));
  return dom;
}

test("the packaged dmn-js parses and displays a DMN 1.3 decision table", async () => {
  const xml = fixture.replace(/<dmndi:DMNDI>[\s\S]*<\/dmndi:DMNDI>/, "");
  const dom = await render(xml);
  assert.equal(dom.window.document.querySelector(".gitbucket-dmn-status").textContent, "");
  assert.match(dom.window.document.querySelector(".gitbucket-dmn-canvas").textContent, /eligible/);
  assert.match(dom.window.document.querySelector(".gitbucket-dmn-canvas").textContent, /true/);
  dom.window.close();
});

test("the complex decision sample renders all input and output columns and rules", async () => {
  const dom = await render(complexFixture);
  const document = dom.window.document;
  const status = document.querySelector(".gitbucket-dmn-status");
  assert.equal(status.textContent, "");

  const rendered = document.querySelector(".gitbucket-dmn-canvas").textContent;
  for (const label of [
    "Customer segment", "Sales region", "Order channel", "Product tier",
    "Order amount", "Risk score", "Credit history", "Loyalty (years)",
    "In stock", "Campaign", "Payment method", "Shipping priority",
    "Discount (%)", "Fulfillment", "Delivery days", "Manual review", "Backorder"
  ]) {
    assert.ok(rendered.includes(label), `the rendered table should contain ${label}`);
  }
  for (const choice of [
    "Retail", "SMB", "Enterprise", "APAC", "EMEA", "Americas",
    "Mobile", "Online", "Store", "Partner", "Direct",
    "Basic", "Standard", "Professional", "Premium",
    "Good", "Delinquent", "Fraud alert", "Card", "Invoice", "Wallet",
    "Economy", "Express", "Urgent"
  ]) {
    assert.ok(rendered.includes(choice), `the rendered table should contain the ${choice} option`);
  }
  assert.equal(document.querySelectorAll(".cell.input-cell").length, 384, "all 12 input cells should render for 32 rules");
  assert.equal(document.querySelectorAll(".cell.output-cell").length, 96, "all 3 output cells should render for 32 rules");
  dom.window.close();
});

test("the packaged dmn-js reports malformed XML and unsupported DMN namespaces", async () => {
  for (const xml of [
    "<definitions>",
    fixture.replace("https://www.omg.org/spec/DMN/20191111/MODEL/", "http://www.omg.org/spec/DMN/20151101/dmn.xsd")
  ]) {
    const dom = await render(xml);
    const status = dom.window.document.querySelector(".gitbucket-dmn-status");
    assert.match(status.textContent, /Unable to display this DMN file:/);
    assert.equal(status.getAttribute("role"), "alert");
    dom.window.close();
  }
});
