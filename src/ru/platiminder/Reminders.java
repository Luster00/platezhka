package ru.platiminder;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

final class Reminders {
    private static final String CHANNEL = "payments";

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("data", Context.MODE_PRIVATE);
    }

    static boolean allowed(Context c) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                != PackageManager.PERMISSION_GRANTED) return false;
        try {
            Object nm = c.getSystemService(Context.NOTIFICATION_SERVICE);
            return (Boolean) NotificationManager.class.getMethod("areNotificationsEnabled").invoke(nm);
        } catch (Exception e) {
            return true;
        }
    }

    /** Показывает наступившие напоминания и ставит будильник на ближайшее следующее. */
    static synchronized void run(Context c) {
        long now = System.currentTimeMillis();
        SharedPreferences p = prefs(c);
        long last = p.getLong("lastCheck", now);
        last = Math.max(Math.min(last, now), now - 2L * 86400000L);
        long nextAt = Long.MAX_VALUE;
        try {
            JSONObject root = new JSONObject(p.getString("json", "{}"));
            JSONObject s = root.optJSONObject("settings");
            JSONArray subs = root.optJSONArray("subs");
            if (s != null && subs != null && s.optBoolean("notify", true)) {
                String[] t = s.optString("time", "10:00").split(":");
                int hour = Integer.parseInt(t[0]), minute = Integer.parseInt(t[1]);
                TimeZone tz = TimeZone.getDefault();
                for (int i = 0; i < subs.length(); i++) {
                    JSONObject sub = subs.getJSONObject(i);
                    if (!sub.optBoolean("active", true)) continue;
                    JSONArray d = sub.optJSONArray("days");
                    if (d == null) d = s.optJSONArray("days");
                    int[] off = new int[d == null ? 0 : d.length()];
                    for (int j = 0; j < off.length; j++) off[j] = d.getInt(j);
                    if (sub.optBoolean("trial")) off = withDayBefore(off);
                    long next = Schedule.epochDay(sub.getString("next"));
                    long start = Schedule.epochDay(sub.optString("start", sub.getString("next")));
                    List<Schedule.Event> ev = Schedule.events(start, next, sub.optString("unit", "month"),
                            sub.optInt("every", 1), sub.optBoolean("auto"), off, s.optBoolean("overdue", true),
                            hour, minute, tz, last, now + 800L * 86400000L);
                    Schedule.Event due = null;
                    for (Schedule.Event e : ev) {
                        if (e.at <= now) {
                            if (due == null || e.at > due.at) due = e;
                        } else if (e.at < nextAt) nextAt = e.at;
                    }
                    if (due != null) notifySub(c, s, sub, due.due);
                }
            }
        } catch (Exception e) {
            android.util.Log.e("Reminders", "schedule", e);
        }
        p.edit().putLong("lastCheck", now).commit();
        Widget.refresh(c);
        scheduleMidnight(c);

        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, new Intent(c, AlarmReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        if (nextAt != Long.MAX_VALUE) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextAt, pi);
    }

    /** О конце пробного периода предупреждаем хотя бы за день, даже если выбрано только «в день оплаты». */
    private static int[] withDayBefore(int[] off) {
        for (int v : off) if (v > 0) return off;
        int[] more = new int[off.length + 1];
        System.arraycopy(off, 0, more, 0, off.length);
        more[off.length] = 1;
        return more;
    }

    /** Виджет должен менять «завтра» на «сегодня»; телефон ради этого не будим. */
    static void scheduleMidnight(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 2, new Intent(c, AlarmReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        if (Widget.ids(c).length == 0) return;
        Calendar next = Calendar.getInstance();
        next.add(Calendar.DAY_OF_MONTH, 1);
        next.set(Calendar.HOUR_OF_DAY, 0);
        next.set(Calendar.MINUTE, 1);
        am.set(AlarmManager.RTC, next.getTimeInMillis(), pi);
    }

    static String money(double v) {
        return v == Math.rint(v) ? String.valueOf((long) v) : String.format(Locale.US, "%.2f", v).replace('.', ',');
    }

    private static void notifySub(Context c, JSONObject settings, JSONObject sub, long due) {
        long now = System.currentTimeMillis();
        long today = (now + TimeZone.getDefault().getOffset(now)) / 86400000L;
        long left = due - today;
        String when = left == 0 ? "сегодня" : left == 1 ? "завтра"
                : left > 1 ? "через " + left + " дн." : "просрочено на " + (-left) + " дн.";
        double price = sub.optDouble("price", 0);
        String amount = price > 0 ? money(price) + " " + settings.optString("currency", "₽") : "";
        String sum = price > 0 ? amount + " · " : "";
        String verb = sub.optBoolean("auto") ? "Спишется " : left < 0 ? "Оплата " : "Оплатить ";
        String text = sum + verb + when;
        if (sub.optBoolean("trial") && left >= 0 && due == Schedule.epochDay(sub.optString("next"))) {
            text = "Пробный период заканчивается " + when + ". Отмените, если не нужно"
                    + (price > 0 ? ", иначе спишут " + amount : "");
        }
        show(c, sub.optString("id").hashCode(), sub.optString("icon", "💳") + " " + sub.optString("name"),
                text, sub.optBoolean("auto") ? null : sub.optString("id"), sub.optString("next"));
    }

    static void show(Context c, int id, String title, String text) {
        show(c, id, title, text, null, null);
    }

    /** Кнопка «Оплачено» в уведомлении. due защищает от повторного нажатия. */
    static synchronized void markPaid(Context c, String id, String due) {
        try {
            JSONObject root = new JSONObject(prefs(c).getString("json", "{}"));
            JSONArray subs = root.getJSONArray("subs");
            for (int i = 0; i < subs.length(); i++) {
                JSONObject s = subs.getJSONObject(i);
                if (!id.equals(s.optString("id")) || !due.equals(s.optString("next"))
                        || !s.optBoolean("active", true)) continue;
                SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
                JSONArray history = root.optJSONArray("history");
                if (history == null) root.put("history", history = new JSONArray());
                history.put(new JSONObject().put("sid", id).put("name", s.optString("name"))
                        .put("price", s.optDouble("price", 0)).put("date", iso.format(new Date())).put("due", due)
                        .put("cat", s.optString("cat")));
                s.put("trial", false);
                String unit = s.optString("unit", "month");
                if ("once".equals(unit)) {
                    s.put("active", false);
                } else {
                    long next = Schedule.advance(Schedule.epochDay(s.optString("start", due)), unit,
                            s.optInt("every", 1), Schedule.epochDay(due));
                    iso.setTimeZone(TimeZone.getTimeZone("UTC"));
                    s.put("next", iso.format(new Date(next * 86400000L)));
                }
                prefs(c).edit().putString("json", root.toString()).commit();
                break;
            }
        } catch (Exception e) {
            android.util.Log.e("Reminders", "paid", e);
        }
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(id.hashCode());
        run(c);
    }

    private static void show(Context c, int id, String title, String text, String subId, String due) {
        if (!allowed(c)) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(c)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(open)
                .setAutoCancel(true)
                .setDefaults(Notification.DEFAULT_ALL)
                .setPriority(Notification.PRIORITY_HIGH);
        if (Build.VERSION.SDK_INT >= 26) {
            try {
                Class<?> ch = Class.forName("android.app.NotificationChannel");
                Object channel = ch.getConstructor(String.class, CharSequence.class, int.class)
                        .newInstance(CHANNEL, "Напоминания об оплате", 4);
                NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(nm, channel);
                Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, CHANNEL);
            } catch (Exception e) {
                android.util.Log.e("Reminders", "channel", e);
            }
        }
        if (subId != null) {
            Intent paid = new Intent(c, AlarmReceiver.class).setAction("ru.platiminder.PAID")
                    .putExtra("id", subId).putExtra("due", due);
            b.addAction(R.drawable.ic_stat, "✓ Оплачено", PendingIntent.getBroadcast(c, id, paid,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        nm.notify(id, b.build());
    }
}
