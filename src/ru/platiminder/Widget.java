package ru.platiminder;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/** Виджет «Ближайшие платежи». */
public class Widget extends AppWidgetProvider {
    private static final int[] ROWS = {R.id.row1, R.id.row2, R.id.row3, R.id.row4, R.id.row5};
    private static final int[] NAMES = {R.id.name1, R.id.name2, R.id.name3, R.id.name4, R.id.name5};
    private static final int[] WHENS = {R.id.when1, R.id.when2, R.id.when3, R.id.when4, R.id.when5};
    private static final int[] SUMS = {R.id.sum1, R.id.sum2, R.id.sum3, R.id.sum4, R.id.sum5};

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) draw(c, m, id);
        Reminders.scheduleMidnight(c);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        draw(c, m, id);
    }

    static int[] ids(Context c) {
        // на некоторых устройствах виджетов нет вовсе
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        return m == null ? new int[0] : m.getAppWidgetIds(new ComponentName(c, Widget.class));
    }

    static void refresh(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            for (int id : ids(c)) draw(c, m, id);
        } catch (Exception e) {
            android.util.Log.e("Widget", "refresh", e);
        }
    }

    private static final class Item {
        String name, sum;
        long day;
        boolean trial;
    }

    private static void draw(Context c, AppWidgetManager m, int widgetId) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        List<Item> items = new ArrayList<Item>();
        long now = System.currentTimeMillis();
        long today = (now + TimeZone.getDefault().getOffset(now)) / 86400000L;
        try {
            JSONObject root = new JSONObject(Reminders.prefs(c).getString("json", "{}"));
            JSONObject settings = root.optJSONObject("settings");
            String currency = settings == null ? "₽" : settings.optString("currency", "₽");
            JSONArray subs = root.optJSONArray("subs");
            for (int i = 0; subs != null && i < subs.length(); i++) {
                JSONObject s = subs.getJSONObject(i);
                if (!s.optBoolean("active", true)) continue;
                Item it = new Item();
                it.day = Schedule.epochDay(s.getString("next"));
                String unit = s.optString("unit", "month");
                // автосписание: приложение могли не открывать, показываем следующую дату
                if (s.optBoolean("auto") && !"once".equals(unit) && it.day < today) {
                    it.day = Schedule.advance(Schedule.epochDay(s.optString("start", s.getString("next"))),
                            unit, s.optInt("every", 1), today - 1);
                }
                it.trial = s.optBoolean("trial") && it.day == Schedule.epochDay(s.getString("next"));
                it.name = s.optString("icon", "💳") + " " + s.optString("name");
                double price = s.optDouble("price", 0);
                it.sum = price > 0 ? Reminders.money(price) + " " + currency : "";
                items.add(it);
            }
        } catch (Exception e) {
            android.util.Log.e("Widget", "data", e);
        }
        Collections.sort(items, new Comparator<Item>() {
            public int compare(Item a, Item b) {
                return a.day < b.day ? -1 : a.day > b.day ? 1 : 0;
            }
        });

        Bundle o = m.getAppWidgetOptions(widgetId);
        int height = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        int fit = height > 0 ? Math.max(1, Math.min(5, (height - 44) / 36)) : 3;
        SimpleDateFormat date = new SimpleDateFormat("d MMM", new Locale("ru"));
        date.setTimeZone(TimeZone.getTimeZone("UTC"));
        for (int i = 0; i < ROWS.length; i++) {
            boolean on = i < fit && i < items.size();
            v.setViewVisibility(ROWS[i], on ? View.VISIBLE : View.GONE);
            if (!on) continue;
            Item it = items.get(i);
            long left = it.day - today;
            String when = left < 0 ? "просрочено " + (-left) + " дн." : left == 0 ? "сегодня"
                    : left == 1 ? "завтра" : date.format(new Date(it.day * 86400000L));
            v.setTextViewText(NAMES[i], it.name);
            v.setTextViewText(SUMS[i], it.sum);
            v.setTextViewText(WHENS[i], it.trial ? "пробный до: " + when : when);
            v.setTextColor(WHENS[i], left < 0 ? 0xFFFF5D73 : left <= 1 || it.trial ? 0xFFFFB020 : 0xFF9A9EB5);
        }
        v.setViewVisibility(R.id.empty, items.isEmpty() ? View.VISIBLE : View.GONE);
        v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        m.updateAppWidget(widgetId, v);
    }
}
