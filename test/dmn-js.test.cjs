const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { TextDecoder } = require("node:util");
const { JSDOM } = require("jsdom");

const viewerScript = fs.readFileSync("src/main/resources/dmn/viewer.js", "utf8");
const library = fs.readFileSync("node_modules/dmn-js/dist/dmn-navigated-viewer.production.min.js", "utf8");
const fixture = fs.readFileSync("test/fixtures/decision.dmn", "utf8");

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
