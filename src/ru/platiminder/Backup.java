package ru.platiminder;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** Копия данных в файл, который выбрал пользователь. */
final class Backup {
    private static final long WEEK = 7L * 86400000L;

    static void write(Context c, Uri uri) throws IOException {
        OutputStream out = c.getContentResolver().openOutputStream(uri, "wt");
        if (out == null) throw new IOException("нет доступа к файлу");
        try {
            out.write(Reminders.prefs(c).getString("json", "{}").getBytes("UTF-8"));
        } finally {
            out.close();
        }
    }

    static String read(Context c, Uri uri) throws IOException {
        InputStream in = c.getContentResolver().openInputStream(uri);
        if (in == null) throw new IOException("нет доступа к файлу");
        try {
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) {
                bytes.write(buf, 0, n);
                if (bytes.size() > 3000000) throw new IOException("слишком большой файл");
            }
            return bytes.toString("UTF-8");
        } finally {
            in.close();
        }
    }

    /** Раз в неделю обновляет файл автокопии. Вызывается при сохранении и по будильнику. */
    static synchronized void auto(Context c, boolean force) {
        SharedPreferences p = Reminders.prefs(c);
        String uri = p.getString("autoUri", null);
        long now = System.currentTimeMillis();
        long last = p.getLong("autoAt", 0);
        if (uri == null || !force && now - last < WEEK && now >= last) return;
        // пустой список не должен затирать хорошую копию
        if (!p.getString("json", "").contains("\"next\"")) return;
        try {
            write(c, Uri.parse(uri));
            p.edit().putLong("autoAt", now).putBoolean("autoError", false).apply();
        } catch (Exception e) {
            android.util.Log.e("Backup", "auto", e);
            p.edit().putBoolean("autoError", true).apply();
        }
    }
}
