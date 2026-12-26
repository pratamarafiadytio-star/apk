package id.daysheet.nadi

import android.app.*
import android.content.*
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        NadiNotifications(context).refresh()
    }
}

class NadiNotifications(private val context: Context) {
    private val manager = context.getSystemService(NotificationManager::class.java)
    private val alarms = context.getSystemService(AlarmManager::class.java)
    private val prefs = context.getSharedPreferences("nadi_reminders", Context.MODE_PRIVATE)
    private val flags = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    private val alarm get() = PendingIntent.getBroadcast(context, 714,
        Intent(context, ReminderReceiver::class.java), flags)
    private val sounds = mapOf("chime" to R.raw.chime, "pulse" to R.raw.pulse, "drop" to R.raw.drop, "silent" to 0)

    fun exact() = Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()

    private fun channel(sound: String, en: Boolean): String {
        val key = if (sounds.containsKey(sound)) sound else "chime"
        val id = "activity_$key"
        if (manager.getNotificationChannel(id) == null) {
            val labels = if (en) listOf("Chime","Pulse","Water drop","Silent")
                else listOf("Lonceng","Denyut","Tetes air","Senyap")
            val label = labels[sounds.keys.indexOf(key)]
            val ch = NotificationChannel(id, (if (en) "Reminders" else "Pengingat")+" · "+label,
                if (key=="silent") NotificationManager.IMPORTANCE_LOW else NotificationManager.IMPORTANCE_HIGH)
            val uri = if (key=="silent") null else Uri.parse("android.resource://${context.packageName}/raw/$key")
            ch.setSound(uri, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build())
            manager.createNotificationChannel(ch)
        }
        return id
    }

    fun sync(raw: String) {
        val next = JSONObject(raw)
        val old = JSONObject(prefs.getString("data","{}")!!).optJSONArray("items") ?: JSONArray()
        val previous = (0 until old.length()).associate { i ->
            val row=old.getJSONObject(i)
            row.getString("id") to row
        }
        val items=next.getJSONArray("items")
        val keep=mutableSetOf<String>()
        for(i in 0 until items.length()) {
            val row=items.getJSONObject(i)
            val id=row.getString("id")
            keep.add(id)
            val prior=previous[id]
            if(prior!=null && prior.optString("time")==row.optString("time") &&
                prior.optString("date")==row.optString("date") && prior.optString("frequency")==row.optString("frequency")) {
                row.put("sent",prior.optString("sent"))
                if(prior.optString("lastSeen")!=row.optString("lastSeen"))manager.cancel(id,714)
            } else {
                manager.cancel(id,714)
                // A daily reminder created after its time starts tomorrow.
                val time=runCatching { LocalTime.parse(row.getString("time")) }.getOrNull()
                if (time!=null && row.optString("frequency")=="daily" &&
                    time.isBefore(LocalTime.now().withSecond(0).withNano(0))) {
                    row.put("sent",LocalDate.now().toString())
                }
            }
        }
        (previous.keys-keep).forEach { manager.cancel(it,714) }
        prefs.edit().putString("data",next.toString()).apply()
        refresh()
    }

    // One alarm for the nearest occurrence. Recompute daily times in the current time zone.
    fun refresh() {
        val data=JSONObject(prefs.getString("data","{}")!!)
        val items=data.optJSONArray("items") ?: return
        val en=data.optBoolean("english")
        val zone=ZoneId.systemDefault()
        val today=LocalDate.now(zone)
        val now=System.currentTimeMillis()
        var nearest=Long.MAX_VALUE
        for(i in 0 until items.length()) {
            val r=items.getJSONObject(i)
            val daily=r.optString("frequency")=="daily"
            val time=runCatching { LocalTime.parse(r.getString("time")) }.getOrNull() ?: continue
            var day=if(daily) today else runCatching { LocalDate.parse(r.getString("date")) }.getOrNull() ?: continue
            fun at()=day.atTime(time).atZone(zone).toInstant().toEpochMilli()
            val done=listOf(r.optString("lastSeen"),r.optString("sent")).any {
                if(daily) it==today.toString() else it.isNotEmpty()
            }
            if(!done && at()<=now && manager.areNotificationsEnabled()) {
                val id=r.getString("id")
                val open=Intent(context,MainActivity::class.java).setAction("id.daysheet.nadi.REMINDERS")
                    .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                val notification=Notification.Builder(context,channel(r.optString("sound"),en))
                    .setSmallIcon(R.drawable.nadi_foreground)
                    .setContentTitle(if(en) "Nadi · Reminder" else "Nadi · Pengingat")
                    .setContentText(if(data.optBoolean("private")) {
                        if(en) "Open Nadi to view your reminder" else "Buka Nadi untuk melihat pengingat"
                    } else r.optString("title"))
                    .setVisibility(Notification.VISIBILITY_PRIVATE).setCategory(Notification.CATEGORY_REMINDER)
                    .setContentIntent(PendingIntent.getActivity(context,714,open,flags))
                    .setAutoCancel(true).build()
                try {
                    manager.notify(id,714,notification)
                    r.put("sent",day.toString())
                } catch (_: SecurityException) { /* Recheck on resume after permission changes. */ }
            }
            if(done || at()<=now) {
                if(!daily)continue
                day=today.plusDays(1)
            }
            nearest=minOf(nearest,at())
        }
        prefs.edit().putString("data",data.toString()).apply()
        if(nearest==Long.MAX_VALUE){alarms.cancel(alarm);return}
        if(exact())try {
            alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,nearest,alarm)
            return
        } catch (_: SecurityException) { /* Access was revoked. */ }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,nearest,alarm)
    }

    fun test(en: Boolean, sound: String): Boolean {
        if (!manager.areNotificationsEnabled()) return false
        val ch = channel(sound,en)
        if (manager.getNotificationChannel(ch)?.importance == NotificationManager.IMPORTANCE_NONE) return false
        val open = Intent(context,MainActivity::class.java).setAction("id.daysheet.nadi.REMINDERS")
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        val note = Notification.Builder(context,ch)
            .setSmallIcon(R.drawable.nadi_foreground)
            .setContentTitle(if(en) "Nadi · Test reminder" else "Nadi · Tes pengingat")
            .setContentText(if(en) "Tap to open reminders." else "Ketuk untuk membuka pengingat.")
            .setContentIntent(PendingIntent.getActivity(context,714,open,flags))
            .setAutoCancel(true).build()
        manager.notify(716,note)
        return true
    }

    fun pdf(uri: Uri, path: String, en: Boolean) {
        if (!manager.areNotificationsEnabled()) return
        val id="nadi_downloads"
        manager.createNotificationChannel(NotificationChannel(id,if(en)"Downloads" else "Unduhan",NotificationManager.IMPORTANCE_DEFAULT))
        val open=Intent(Intent.ACTION_VIEW).setDataAndType(uri,"application/pdf")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        val note=Notification.Builder(context,id).setSmallIcon(R.drawable.nadi_foreground)
            .setContentTitle(if(en)"PDF saved" else "PDF berhasil disimpan").setContentText(path)
            .setStyle(Notification.BigTextStyle().bigText(path))
            .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(context,715,open,flags)).build()
        manager.notify(uri.toString(),715,note)
    }
}
