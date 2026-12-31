package ru.platiminder;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.GregorianCalendar;
import java.util.List;
import java.util.TimeZone;

/** Расчёт дат платежей и напоминаний. Без Android-зависимостей, чтобы тестировать на ПК. */
public final class Schedule {
    private static final long DAY = 86400000L;

    private static GregorianCalendar utc() {
        GregorianCalendar c = new GregorianCalendar(TimeZone.getTimeZone("UTC"));
        c.clear();
        return c;
    }

    public static long epochDay(String iso) {
        String[] p = iso.split("-");
        GregorianCalendar c = utc();
        c.set(Integer.parseInt(p[0]), Integer.parseInt(p[1]) - 1, Integer.parseInt(p[2]));
        return c.getTimeInMillis() / DAY;
    }

    /** anchor + k периодов. Всегда считается от исходной даты: 31 янв, 28 фев, 31 мар. */
    public static long add(long anchor, String unit, int every, int k) {
        int n = Math.max(1, every) * k;
        if ("day".equals(unit)) return anchor + n;
        if ("week".equals(unit)) return anchor + 7L * n;
        GregorianCalendar c = utc();
        c.setTimeInMillis(anchor * DAY);
        c.add("year".equals(unit) ? Calendar.YEAR : Calendar.MONTH, n);
        return c.getTimeInMillis() / DAY;
    }

    /** Первая дата цикла строго после current. */
    public static long advance(long anchor, String unit, int every, long current) {
        int k = 1;
        long d = add(anchor, unit, every, k);
        while (d <= current && k < 20000) d = add(anchor, unit, every, ++k);
        return d;
    }

    public static long fireTime(long day, int hour, int minute, TimeZone tz) {
        GregorianCalendar u = utc();
        u.setTimeInMillis(day * DAY);
        GregorianCalendar l = new GregorianCalendar(tz);
        l.clear();
        l.set(u.get(Calendar.YEAR), u.get(Calendar.MONTH), u.get(Calendar.DAY_OF_MONTH), hour, minute);
        return l.getTimeInMillis();
    }

    public static final class Event {
        public final long at, due;
        Event(long at, long due) { this.at = at; this.due = due; }
    }

    /** Напоминания в интервале (from, to]. */
    public static List<Event> events(long start, long next, String unit, int every, boolean auto,
            int[] offsets, boolean overdue, int hour, int minute, TimeZone tz, long from, long to) {
        List<Event> out = new ArrayList<Event>();
        long due = next;
        for (int i = 0; i < 6000; i++) {
            boolean anyBeforeEnd = false;
            for (int off : offsets) {
                long at = fireTime(due - off, hour, minute, tz);
                if (at <= to) anyBeforeEnd = true;
                if (at > from && at <= to) out.add(new Event(at, due));
            }
            if (overdue && !auto) {
                for (int late = 1; late <= 30; late++) {
                    long at = fireTime(due + late, hour, minute, tz);
                    if (at > from && at <= to) out.add(new Event(at, due));
                }
            }
            // без автосписания следующий цикл начнётся только после отметки «Оплачено»
            if (!auto || "once".equals(unit) || !anyBeforeEnd) break;
            due = advance(start, unit, every, due);
        }
        return out;
    }
}
