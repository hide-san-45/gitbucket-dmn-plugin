import gitbucket.core.plugin.Renderer
import gitbucket.plugin.dmn.DmnRenderer
import io.github.gitbucket.solidbase.model.Version

class Plugin extends gitbucket.core.plugin.Plugin {
  override val pluginId = "dmn"
  override val pluginName = "DMN Plugin"
  override val description = "Client-side viewer for DMN 1.3 files"
  override val versions = List(new Version("0.1.0"))
  override val renderers: Seq[(String, Renderer)] = Seq("dmn" -> DmnRenderer)
  override val assetsMappings: Seq[(String, String)] = Seq("/dmn/" -> "/dmn/")
}
