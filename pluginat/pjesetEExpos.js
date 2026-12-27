const { withProjectBuildGradle } = require("expo/config-plugins");

// Modulet e Expo-s janë brenda projektit (node_modules/*/local-maven-repo), jo në internet.
// Gradle i kërkon së pari te serverët e jashtëm: zakonisht merr 404 dhe vazhdon, por kur njëri
// përgjigjet 429 (shumë kërkesa), ndërtimi i APK-së ndalet. Prandaj nuk i kërkojmë atje.
const RREGULLI = `
allprojects {
  repositories.withType(MavenArtifactRepository).configureEach { depo ->
    if (depo.url?.scheme?.startsWith("http")) {
      depo.content {
        excludeGroup("host.exp.exponent")
        excludeGroupByRegex("expo\\\\.modules\\\\..*")
      }
    }
  }
}
`;

module.exports = (config) =>
  withProjectBuildGradle(config, (c) => {
    if (c.modResults.language !== "groovy") throw new Error("build.gradle nuk është në Groovy");
    if (!c.modResults.contents.includes(RREGULLI)) c.modResults.contents += RREGULLI;
    return c;
  });
