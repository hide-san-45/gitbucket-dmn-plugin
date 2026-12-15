package gitbucket.plugin.dmn

import java.nio.charset.StandardCharsets
import java.util.Base64

import gitbucket.core.plugin.{Renderer, RenderRequest}
import play.twirl.api.Html

object DmnRenderer extends Renderer {
  override def render(request: RenderRequest): Html =
    renderContent(request.fileContent, request.context.path)

  private[dmn] def renderContent(content: String, contextPath: String): Html = {
    val xml = Base64.getEncoder.encodeToString(content.getBytes(StandardCharsets.UTF_8))
    val assets = s"${contextPath.stripSuffix("/")}/plugin-assets/dmn"
    val escapedAssets = play.twirl.api.HtmlFormat.escape(assets).body
    val styles = Seq(
      "diagram-js.css",
      "dmn-js-shared.css",
      "dmn-js-drd.css",
      "dmn-js-decision-table.css",
      "dmn-js-literal-expression.css",
      "dmn-js-boxed-expression.css",
      "dmn-font/css/dmn.css"
    ).map(path => s"""<link rel="stylesheet" href="$escapedAssets/assets/$path">""").mkString("\n")

    Html(s"""$styles
      |<link rel="stylesheet" href="$escapedAssets/viewer.css">
      |<div class="gitbucket-dmn" data-dmn-xml="$xml">
      |  <p class="gitbucket-dmn-status" role="status">The DMN viewer could not start. Ensure JavaScript and plugin assets are available.</p>
      |  <label class="gitbucket-dmn-navigation" hidden>View
      |    <select aria-label="DMN view"></select>
      |  </label>
      |  <div class="gitbucket-dmn-canvas"></div>
      |</div>
      |<script defer src="$escapedAssets/dmn-navigated-viewer.production.min.js"></script>
      |<script defer src="$escapedAssets/viewer.js"></script>""".stripMargin)
  }
}
