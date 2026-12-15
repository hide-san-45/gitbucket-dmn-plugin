# GitBucket DMN Plugin

Render DMN 1.3 repository files in GitBucket 4.48.0 using
[dmn-js](https://github.com/bpmn-io/dmn-js). The plugin registers GitBucket's
`.dmn` renderer; GitBucket continues to handle repository access, branch
selection, navigation, and the raw-file view. XML is delivered with the
authorized file page and parsed and rendered in the browser, not on the server.
The viewer offers a view selector for decision requirements diagrams, decision
tables, and other displayable DMN views. Parsing errors and warnings are shown
in the page.

## Build and install

Requirements: Java 17 or later, sbt, and Node.js 20 or later with npm.

```sh
npm ci
npm test
sbt test assembly
```

Copy `target/scala-2.13/gitbucket-dmn-plugin-0.1.0.jar` to the GitBucket
home directory's `plugins/` directory and restart GitBucket. Alternatively,
use `sbt install` for a local GitBucket installation. Browser assets are
packaged in the JAR, so the browser does not need a CDN or npm access.

## Usage and limitations

Open a `.dmn` file from any directory or branch in the repository browser.
Use the view selector to switch between the diagram and available decisions.
The Raw and Blame actions remain available through GitBucket.

dmn-js supports DMN 1.3; older DMN formats must be migrated before viewing.
Not every valid DMN model contains a displayable view or diagram layout.
GitBucket's normal file-size and text-content limits apply. JavaScript and
access to the plugin's local assets must be enabled in the browser.

## Architecture and licensing

The GitBucket renderer receives the already-authorized file content and embeds
it as UTF-8 Base64 in the page to avoid treating repository XML as HTML. The
browser decodes it and hands it to dmn-js, which performs DMN parsing and
rendering. Plugin assets are served by GitBucket's plugin-assets servlet and
respect the configured GitBucket base URL. No custom DMN parser or server-side
renderer is used.

The bundled dmn-js distribution is subject to the
[bpmn.io license](https://github.com/bpmn-io/dmn-js/blob/main/LICENSE),
including its visible watermark requirement. Its license is included in the
plugin JAR.