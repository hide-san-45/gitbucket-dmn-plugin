package gitbucket.plugin.dmn

import java.nio.charset.StandardCharsets
import java.util.Base64

import org.scalatest.funsuite.AnyFunSuite

class DmnRendererSpec extends AnyFunSuite {
  test("embeds the exact UTF-8 XML safely and uses the configured context path") {
    val xml = """<?xml version="1.0"?><definitions name="é"><text></script><script>alert(1)</script></text></definitions>"""
    val html = DmnRenderer.renderContent(xml, "/gitbucket").body
    val encoded = Base64.getEncoder.encodeToString(xml.getBytes(StandardCharsets.UTF_8))

    assert(html.contains(s"""data-dmn-xml="$encoded""""))
    assert(!html.contains("<script>alert(1)</script>"))
    assert(html.contains("/gitbucket/plugin-assets/dmn/viewer.js"))
    assert(html.contains("/gitbucket/plugin-assets/dmn/assets/dmn-font/css/dmn.css"))
  }

  test("uses root asset paths and escapes context paths in HTML attributes") {
    assert(DmnRenderer.renderContent("", "").body.contains("""src="/plugin-assets/dmn/viewer.js""""))
    val html = DmnRenderer.renderContent("", """/test" onclick="alert(1)""").body
    assert(!html.contains("""/test" onclick="""))
    assert(html.contains("&quot;"))
  }
}
