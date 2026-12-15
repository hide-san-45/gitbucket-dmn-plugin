const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { TextDecoder } = require("node:util");
const { JSDOM } = require("jsdom");

const script = fs.readFileSync("src/main/resources/dmn/viewer.js", "utf8");

async function setup(xml, createViewer) {
  const encoded = Buffer.from(xml).toString("base64");
  const dom = new JSDOM(`<div class="gitbucket-dmn" data-dmn-xml="${encoded}">
    <p class="gitbucket-dmn-status"></p>
    <label class="gitbucket-dmn-navigation" hidden><select></select></label>
    <div class="gitbucket-dmn-canvas"></div></div>`, { runScripts: "outside-only" });
  dom.window.TextDecoder = TextDecoder;
  dom.window.console.error = () => {};
  dom.window.console.warn = () => {};
  if (createViewer) dom.window.DmnJS = createViewer;
  dom.window.eval(script);
  dom.window.document.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
  await new Promise(resolve => setTimeout(resolve, 10));
  return dom;
}

test("imports unchanged Unicode XML and navigates between diagram and table", async () => {
  const xml = "<definitions>é &amp; 中文</definitions>";
  const views = [
    { type: "drd", element: { name: "Diagram" } },
    { type: "decisionTable", element: { name: "Decision" } }
  ];
  let imported;
  let active = views[0];
  let zoomed = 0;
  let listener;
  class Viewer {
    async importXML(value) { imported = value; return { warnings: [] }; }
    getViews() { return views; }
    getActiveView() { return active; }
    getActiveViewer() { return { get: () => ({ zoom: () => { zoomed++; } }) }; }
    on(name, callback) { assert.equal(name, "views.changed"); listener = callback; }
    async open(view) { active = view; }
  }
  const dom = await setup(xml, Viewer);
  const document = dom.window.document;
  const select = document.querySelector("select");
  assert.equal(imported, xml);
  assert.equal(zoomed, 1);
  assert.equal(document.querySelector(".gitbucket-dmn-navigation").hidden, false);
  assert.equal(select.options.length, 2);
  select.value = "1";
  select.dispatchEvent(new dom.window.Event("change"));
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(active, views[1]);
  listener({ activeView: views[0] });
  assert.equal(select.value, "0");
  dom.window.close();
});

test("shows import errors without interpreting them as HTML", async () => {
  class Viewer {
    async importXML() { throw new Error("<invalid DMN>"); }
  }
  const dom = await setup("bad", Viewer);
  const status = dom.window.document.querySelector(".gitbucket-dmn-status");
  assert.match(status.textContent, /<invalid DMN>/);
  assert.equal(status.getAttribute("role"), "alert");
  assert.equal(status.querySelector("invalid"), null);
  dom.window.close();
});

test("reports a missing dmn-js asset", async () => {
  const dom = await setup("<definitions/>");
  assert.match(dom.window.document.querySelector(".gitbucket-dmn-status").textContent, /could not be loaded/);
  dom.window.close();
});

test("displays import warnings", async () => {
  class Viewer {
    async importXML() { return { warnings: [{ message: "warning" }] }; }
    getViews() { return [{ type: "decisionTable", element: { id: "d1" } }]; }
    getActiveView() { return null; }
    on() {}
  }
  const dom = await setup("<definitions/>", Viewer);
  assert.match(dom.window.document.querySelector(".gitbucket-dmn-status").textContent, /warnings/);
  dom.window.close();
});
