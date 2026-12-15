(function () {
  "use strict";

  async function initialize(root) {
    if (root.dataset.dmnInitialized) return;
    root.dataset.dmnInitialized = "true";

    const status = root.querySelector(".gitbucket-dmn-status");
    const navigation = root.querySelector(".gitbucket-dmn-navigation");
    const select = navigation.querySelector("select");
    const canvas = root.querySelector(".gitbucket-dmn-canvas");

    function showError(error) {
      status.textContent = "Unable to display this DMN file: " + (error.message || String(error));
      status.setAttribute("role", "alert");
      console.error("DMN viewer error:", error);
    }

    function fitDiagram(viewer, view) {
      if (view && view.type === "drd") {
        viewer.getActiveViewer().get("canvas").zoom("fit-viewport");
      }
    }

    try {
      if (typeof window.DmnJS !== "function") {
        throw new Error("The dmn-js library could not be loaded.");
      }
      const bytes = Uint8Array.from(atob(root.dataset.dmnXml), character => character.charCodeAt(0));
      const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      const viewer = new window.DmnJS({ container: canvas });
      status.textContent = "Loading DMN file...";
      const result = await viewer.importXML(xml);
      const views = viewer.getViews();
      views.forEach((view, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = view.element.name || (view.type === "drd" ? "Decision requirements diagram" : view.element.id || view.type);
        select.appendChild(option);
      });
      select.value = String(views.indexOf(viewer.getActiveView()));
      viewer.on("views.changed", function (event) {
        const index = views.indexOf(event.activeView);
        if (index >= 0) select.value = String(index);
      });
      navigation.hidden = views.length < 2;
      select.addEventListener("change", async function () {
        try {
          const view = views[Number(select.value)];
          await viewer.open(view);
          fitDiagram(viewer, view);
          status.textContent = "";
          status.setAttribute("role", "status");
        } catch (error) {
          showError(error);
        }
      });
      fitDiagram(viewer, viewer.getActiveView());
      status.textContent = result.warnings && result.warnings.length
        ? "The DMN file was displayed with warnings. See the browser console for details."
        : "";
      if (result.warnings && result.warnings.length) console.warn("DMN import warnings:", result.warnings);
    } catch (error) {
      showError(error);
    }
  }

  function start() {
    document.querySelectorAll(".gitbucket-dmn").forEach(initialize);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
}());
