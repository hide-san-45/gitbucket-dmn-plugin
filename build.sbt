organization := "gitbucket"
name := "gitbucket-dmn-plugin"
version := "0.1.0"
scalaVersion := "2.13.18"
gitbucketVersion := "4.48.0"

scalacOptions ++= Seq("-unchecked", "-deprecation", "-encoding", "utf8", "-feature")

libraryDependencies += "org.scalatest" %% "scalatest" % "3.2.19" % Test

Compile / resourceGenerators += Def.task {
  val distribution = baseDirectory.value / "node_modules" / "dmn-js"
  val source = distribution / "dist"
  if (!source.exists()) sys.error("dmn-js assets are missing. Run npm ci before building.")
  val destination = (Compile / resourceManaged).value / "dmn"
  val files = (source ** "*").get.filter(_.isFile).filter { file =>
    file.getName == "dmn-navigated-viewer.production.min.js" ||
    IO.relativize(source, file).exists(_.startsWith("assets/"))
  } ++ Seq(distribution / "LICENSE")
  files.map { file =>
    val relative = if (file.getName == "LICENSE") "LICENSE-dmn-js" else IO.relativize(source, file).get
    val target = destination / relative
    IO.copyFile(file, target)
    target
  }
}.taskValue
