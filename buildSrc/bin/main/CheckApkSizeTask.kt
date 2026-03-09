import org.gradle.api.DefaultTask
import org.gradle.api.tasks.TaskAction
import java.io.File

open class CheckApkSizeTask : DefaultTask() {
    @TaskAction
    fun check() {
        val apkDir = File(project.buildDir, "outputs/apk/release")
        apkDir.walkTopDown()
            .filter { it.extension == "apk" }
            .forEach { apk ->
                val sizeMB = apk.length() / (1024.0 * 1024.0)
                if (sizeMB > 16.0) {
                    error("APK ${apk.name} is ${String.format("%.2f", sizeMB)}MB — exceeds 16MB budget!")
                } else {
                    println("✓ APK size OK: ${String.format("%.2f", sizeMB)}MB (${apk.name})")
                }
            }
    }
}
