package ru.platiminder;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Будильник, перезагрузка телефона, смена времени или обновление приложения. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if ("ru.platiminder.PAID".equals(intent.getAction())) {
            Reminders.markPaid(context, intent.getStringExtra("id"), intent.getStringExtra("due"));
        } else {
            Reminders.run(context);
        }
        final Context app = context.getApplicationContext();
        final PendingResult pending = goAsync();
        new Thread(new Runnable() {
            public void run() {
                try {
                    Backup.auto(app, false);
                } finally {
                    pending.finish();
                }
            }
        }).start();
    }
}
