package id.daysheet.nadi

import android.app.*
import android.app.job.*
import android.content.*
import android.os.PersistableBundle
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection

class UpdateJob : JobService() {
    companion object {
        private const val JOB = 8008
        fun schedule(context: Context, url: String, enabled: Boolean, language: String) {
            val scheduler = context.getSystemService(JobScheduler::class.java)
            if (!enabled) {
                scheduler.cancel(JOB)
                context.getSystemService(NotificationManager::class.java).cancel(JOB)
                return
            }
            val data = PersistableBundle().apply { putString("endpoint", url); putString("language", language) }
            val pending = scheduler.getPendingJob(JOB)?.extras
            if (pending?.getString("endpoint") == url && pending.getString("language") == language) return
            val request = JobInfo.Builder(JOB, ComponentName(context, UpdateJob::class.java))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setExtras(data).setPersisted(true)
                .setPeriodic(6L * 60 * 60 * 1000).build()
            check(scheduler.schedule(request) == JobScheduler.RESULT_SUCCESS)
        }
    }

    private var worker: Thread? = null
    override fun onStartJob(params: JobParameters): Boolean {
        worker = Thread {
            try {
                val connection = URL(params.extras.getString("endpoint")!!).openConnection() as HttpsURLConnection
                val release = try {
                    connection.instanceFollowRedirects = false
                    connection.connectTimeout = 15000
                    connection.readTimeout = 15000
                    if (connection.responseCode != 200) return@Thread
                    val text = connection.inputStream.bufferedReader().use { it.readText() }
                    JSONObject(text)
                } finally { connection.disconnect() }
                val installed = packageManager.getPackageInfo(packageName, 0).longVersionCode
                val build = release.optInt("build")
                val prefs = getSharedPreferences("nadi_updates", MODE_PRIVATE)
                val manager = getSystemService(NotificationManager::class.java)
                if (Thread.currentThread().isInterrupted || !manager.areNotificationsEnabled() ||
                    !release.optBoolean("available") || build <= installed ||
                    build <= prefs.getInt("last", 0)) return@Thread
                val open = Intent(this, MainActivity::class.java).apply { action = "id.daysheet.nadi.UPDATE" }
                val tap = PendingIntent.getActivity(this, JOB, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
                val english = params.extras.getString("language") == "en"
                val note = Notification.Builder(this, "nadi_updates")
                    .setSmallIcon(R.drawable.nadi_foreground)
                    .setContentTitle("Nadi " + release.getString("version") + (if (english) " is available" else " tersedia"))
                    .setContentText(if (english) "Tap for update details." else "Ketuk untuk melihat detail pembaruan.")
                    .setAutoCancel(true).setContentIntent(tap).build()
                manager.notify(JOB, note)
                prefs.edit().putInt("last", build).apply()
            } catch (_: Exception) {
                // The next scheduled check retries when the device has connectivity.
            } finally {
                if (!Thread.currentThread().isInterrupted) jobFinished(params, false)
            }
        }.also { it.start() }
        return true
    }
    override fun onStopJob(params: JobParameters): Boolean {
        worker?.interrupt()
        return true
    }
}
