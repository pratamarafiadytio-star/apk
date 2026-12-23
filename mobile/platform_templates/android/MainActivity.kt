package id.daysheet.nadi

import android.content.ContentValues
import android.content.Intent
import android.app.NotificationChannel
import android.app.NotificationManager
import android.net.Uri
import android.provider.Settings
import androidx.core.content.FileProvider
import java.io.File
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val notifications = getSystemService(NotificationManager::class.java)
        notifications.createNotificationChannel(NotificationChannel("nadi_updates", "Pembaruan Nadi", NotificationManager.IMPORTANCE_DEFAULT))
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "id.daysheet.nadi/files")
            .setMethodCallHandler { call, result ->
                if (call.method == "installApk") {
                    try {
                        val target = File(call.argument<String>("path") ?: "").canonicalFile
                        val allowed = File(cacheDir, "nadi-updates").canonicalFile
                        if (!target.path.startsWith(allowed.path + File.separator) || !target.isFile ||
                            !target.name.endsWith(".apk")) throw SecurityException("File APK tidak valid")
                        val archive = packageManager.getPackageArchiveInfo(target.path, 0)
                        if (archive?.packageName != packageName) throw SecurityException("Package APK tidak cocok")
                        if (!packageManager.canRequestPackageInstalls()) {
                            startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                            result.success("permission_required")
                            return@setMethodCallHandler
                        }
                        val apkUri = FileProvider.getUriForFile(this, "$packageName.nadi.files", target)
                        startActivity(Intent(Intent.ACTION_VIEW).apply {
                            setDataAndType(apkUri, "application/vnd.android.package-archive")
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        })
                        result.success("installer_opened")
                    } catch (e: Exception) {
                        result.error("INSTALL_FAILED", e.message, null)
                    }
                    return@setMethodCallHandler
                }
                if (call.method != "saveFile") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                val name = call.argument<String>("name")
                val mime = call.argument<String>("mime")
                val bytes = call.argument<ByteArray>("bytes")
                val validName = name != null && Regex("^[A-Za-z0-9._-]{1,120}$").matches(name)
                val validMime = (mime == "application/pdf" && name?.endsWith(".pdf") == true) ||
                        (mime == "application/json" && name?.endsWith(".json") == true)
                if (!validName || !validMime || bytes == null || bytes.size > 30 * 1024 * 1024) {
                    result.error("INVALID_FILE", "File tidak valid", null)
                    return@setMethodCallHandler
                }
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                    result.error("SDK_TOO_LOW", "Memerlukan Android 10 atau lebih baru", null)
                    return@setMethodCallHandler
                }
                var uri: android.net.Uri? = null
                try {
                    val values = ContentValues().apply {
                        put(MediaStore.MediaColumns.DISPLAY_NAME, name!!)
                        put(MediaStore.MediaColumns.MIME_TYPE, mime)
                        put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Nadi")
                        put(MediaStore.MediaColumns.IS_PENDING, 1)
                    }
                    uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                        ?: throw IllegalStateException("Tidak dapat membuat file")
                    contentResolver.openOutputStream(uri, "w")?.use { it.write(bytes) }
                        ?: throw IllegalStateException("Tidak dapat membuka file")
                    contentResolver.update(uri, ContentValues().apply {
                        put(MediaStore.MediaColumns.IS_PENDING, 0)
                    }, null, null)
                    result.success("Download/Nadi/$name")
                } catch (e: Exception) {
                    uri?.let { contentResolver.delete(it, null, null) }
                    result.error("SAVE_FAILED", e.message, null)
                }
            }
    }
}
