package ru.platiminder;

import android.app.Activity;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.util.Base64;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.widget.FrameLayout;

import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    private WebView web;
    private View root;
    private final java.util.concurrent.ExecutorService background =
            java.util.concurrent.Executors.newSingleThreadExecutor();

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0d0e14"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        // крупный системный шрифт учитываем, но не настолько, чтобы ломалась вёрстка
        s.setTextZoom(Math.round(100 * Math.max(1f, Math.min(1.2f, getResources().getConfiguration().fontScale))));
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                // файл могли выбрать, пока система выгрузила приложение из памяти
                view.evaluateJavascript("window.onFile&&onFile()", null);
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return true; // приложение офлайн, внешних переходов нет
            }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        final FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0d0e14"));
        root.addView(web);
        setContentView(root);
        this.root = root;
        if (Build.VERSION.SDK_INT >= 35) applyInsets(root);
        if (Build.VERSION.SDK_INT >= 33) registerBack();
        web.loadUrl("file:///android_asset/index.html");
        Reminders.run(this);
        background.execute(new Runnable() {
            public void run() { Backup.auto(getApplicationContext(), false); }
        });
    }

    private void js(String code) {
        web.evaluateJavascript(code, null);
    }

    @Override
    protected void onResume() {
        super.onResume();
        js("window.onAppResume&&onAppResume()");
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        // кнопка «Оплачено» в шторке могла изменить данные, пока приложение на экране
        if (focus && web != null) js("window.onAppResume&&onAppResume()");
    }

    /** Android 15+ рисует приложение под системными панелями: отступаем от них и от клавиатуры. */
    private void applyInsets(View root) {
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                try {
                    Class<?> type = Class.forName("android.view.WindowInsets$Type");
                    int mask = (Integer) type.getMethod("systemBars").invoke(null)
                            | (Integer) type.getMethod("ime").invoke(null)
                            | (Integer) type.getMethod("displayCutout").invoke(null);
                    Object r = WindowInsets.class.getMethod("getInsets", int.class).invoke(in, mask);
                    Class<?> ins = r.getClass();
                    v.setPadding(ins.getField("left").getInt(r), ins.getField("top").getInt(r),
                            ins.getField("right").getInt(r), ins.getField("bottom").getInt(r));
                } catch (Exception e) {
                    v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(),
                            in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
                }
                return in;
            }
        });
    }

    /** Жест «назад» на Android 13+ (на 16 onBackPressed уже не вызывается). */
    private void registerBack() {
        try {
            Class<?> cb = Class.forName("android.window.OnBackInvokedCallback");
            Object callback = Proxy.newProxyInstance(cb.getClassLoader(), new Class<?>[] {cb}, new InvocationHandler() {
                @Override
                public Object invoke(Object proxy, Method m, Object[] args) {
                    if ("onBackInvoked".equals(m.getName())) handleBack();
                    if ("equals".equals(m.getName())) return proxy == args[0];
                    if ("hashCode".equals(m.getName())) return System.identityHashCode(proxy);
                    if ("toString".equals(m.getName())) return "back";
                    return null;
                }
            });
            Object dispatcher = Activity.class.getMethod("getOnBackInvokedDispatcher").invoke(this);
            Class.forName("android.window.OnBackInvokedDispatcher")
                    .getMethod("registerOnBackInvokedCallback", int.class, cb).invoke(dispatcher, 0, callback);
        } catch (Exception e) {
            android.util.Log.e("Main", "back", e);
        }
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        js("window.onAppResume&&onAppResume()");
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        Reminders.run(this);
        js("window.onAppResume&&onAppResume()");
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        web.evaluateJavascript("window.onBack?onBack():false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) finish();
            }
        });
    }

    private class Bridge {
        @JavascriptInterface
        public String load() {
            return Reminders.prefs(MainActivity.this).getString("json", "");
        }

        @JavascriptInterface
        public void save(String json) {
            // запись и расчёт будильников в фоне, чтобы не задерживать анимации
            Reminders.prefs(MainActivity.this).edit().putString("json", json).apply();
            background.execute(new Runnable() {
                public void run() {
                    Reminders.run(getApplicationContext());
                    Backup.auto(getApplicationContext(), false);
                }
            });
        }

        @JavascriptInterface
        public void saveFile() {
            runOnUiThread(new Runnable() {
                public void run() { pickFile(Intent.ACTION_CREATE_DOCUMENT, SAVE); }
            });
        }

        @JavascriptInterface
        public void openFile() {
            runOnUiThread(new Runnable() {
                public void run() { pickFile(Intent.ACTION_OPEN_DOCUMENT, OPEN); }
            });
        }

        @JavascriptInterface
        public void chooseAutoBackup() {
            runOnUiThread(new Runnable() {
                public void run() { pickFile(Intent.ACTION_CREATE_DOCUMENT, AUTO); }
            });
        }

        @JavascriptInterface
        public void stopAutoBackup() {
            Reminders.prefs(MainActivity.this).edit().remove("autoUri").remove("autoAt").remove("autoError").apply();
        }

        /** "" — выключена, иначе время последней копии (мс); -1 — последняя попытка не удалась. */
        @JavascriptInterface
        public String autoBackup() {
            android.content.SharedPreferences p = Reminders.prefs(MainActivity.this);
            if (p.getString("autoUri", null) == null) return "";
            return String.valueOf(p.getBoolean("autoError", false) ? -1 : p.getLong("autoAt", 0));
        }

        /** Текст выбранного для восстановления файла; отдаётся один раз. */
        @JavascriptInterface
        public String takeImport() {
            String text = pendingImport;
            pendingImport = null;
            return text == null ? "" : text;
        }

        @JavascriptInterface
        public boolean canPinWidget() {
            if (Build.VERSION.SDK_INT < 26) return false;
            try {
                return (Boolean) AppWidgetManager.class.getMethod("isRequestPinAppWidgetSupported")
                        .invoke(AppWidgetManager.getInstance(MainActivity.this));
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void pinWidget() {
            try {
                AppWidgetManager.class.getMethod("requestPinAppWidget", ComponentName.class, Bundle.class,
                        PendingIntent.class).invoke(AppWidgetManager.getInstance(MainActivity.this),
                        new ComponentName(MainActivity.this, Widget.class), null, null);
            } catch (Exception e) {
                android.util.Log.e("Main", "pin", e);
            }
        }

        @JavascriptInterface
        public void shareImage(String base64) {
            try {
                FileOutputStream out = new FileOutputStream(new File(getCacheDir(), "report.png"));
                try {
                    out.write(Base64.decode(base64, Base64.DEFAULT));
                } finally {
                    out.close();
                }
                Intent i = new Intent(Intent.ACTION_SEND).setType("image/png")
                        .putExtra(Intent.EXTRA_STREAM, ReportProvider.URI)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                i.setClipData(ClipData.newRawUri("report", ReportProvider.URI));
                startActivity(Intent.createChooser(i, "Поделиться отчётом"));
            } catch (Exception e) {
                android.util.Log.e("Main", "share", e);
                toast("Не удалось поделиться");
            }
        }

        @JavascriptInterface
        public boolean canNotify() {
            return Reminders.allowed(MainActivity.this);
        }

        @JavascriptInterface
        public boolean systemDark() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                    == Configuration.UI_MODE_NIGHT_YES;
        }

        @JavascriptInterface
        public void requestPermission() {
            runOnUiThread(new Runnable() {
                public void run() {
                    android.content.SharedPreferences p = Reminders.prefs(MainActivity.this);
                    if (Build.VERSION.SDK_INT >= 33
                            && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0
                            && (!p.getBoolean("asked", false)
                                || shouldShowRequestPermissionRationale("android.permission.POST_NOTIFICATIONS"))) {
                        p.edit().putBoolean("asked", true).commit();
                        requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 1);
                    } else if (!Reminders.allowed(MainActivity.this)) {
                        openSettings();
                    }
                }
            });
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            runOnUiThread(new Runnable() {
                public void run() { openSettings(); }
            });
        }

        @JavascriptInterface
        public void testNotification() {
            Reminders.show(MainActivity.this, 999, "🔔 Проверка связи", "Уведомления работают");
        }

        @JavascriptInterface
        public void bars(final String color, final boolean light) {
            runOnUiThread(new Runnable() {
                @SuppressWarnings("deprecation")
                public void run() {
                    int c = Color.parseColor(color);
                    getWindow().setStatusBarColor(c);
                    int flags = light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0;
                    if (Build.VERSION.SDK_INT >= 26) {
                        getWindow().setNavigationBarColor(c);
                        if (light) flags |= 0x10; // LIGHT_NAVIGATION_BAR
                    }
                    getWindow().getDecorView().setSystemUiVisibility(flags);
                    web.setBackgroundColor(c);
                    root.setBackgroundColor(c);
                }
            });
        }

        @JavascriptInterface
        public void haptic() {
            runOnUiThread(new Runnable() {
                public void run() { web.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP); }
            });
        }

        @JavascriptInterface
        public void share(String text) {
            ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE))
                    .setPrimaryClip(ClipData.newPlainText("backup", text));
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            startActivity(Intent.createChooser(i, "Сохранить резервную копию"));
        }
    }

    private static final int SAVE = 11, OPEN = 12, AUTO = 13;
    private volatile String pendingImport;

    private void pickFile(String action, int code) {
        String day = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        Intent i = new Intent(action).addCategory(Intent.CATEGORY_OPENABLE);
        if (code == OPEN) {
            i.setType("*/*");
        } else {
            i.setType("application/json").putExtra(Intent.EXTRA_TITLE,
                    code == AUTO ? "platezhka-avtokopiya.json" : "platezhka-" + day + ".json");
        }
        try {
            startActivityForResult(i, code);
        } catch (Exception e) {
            toast("На телефоне нет приложения для выбора файлов");
        }
    }

    @Override
    protected void onActivityResult(final int code, int result, Intent data) {
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        final Uri uri = data.getData();
        final int flags = data.getFlags()
                & (Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        background.execute(new Runnable() {
            public void run() {
                try {
                    if (code == SAVE) {
                        Backup.write(getApplicationContext(), uri);
                        toast("Копия сохранена в файл");
                    } else if (code == OPEN) {
                        pendingImport = Backup.read(getApplicationContext(), uri);
                    } else if (code == AUTO) {
                        getContentResolver().takePersistableUriPermission(uri, flags);
                        Reminders.prefs(MainActivity.this).edit().putString("autoUri", uri.toString()).commit();
                        Backup.auto(getApplicationContext(), true);
                    }
                } catch (Exception e) {
                    android.util.Log.e("Main", "file", e);
                    toast("Не удалось открыть или записать файл");
                }
                runOnUiThread(new Runnable() {
                    public void run() { js("window.onFile&&onFile()"); }
                });
            }
        });
    }

    private void toast(final String text) {
        runOnUiThread(new Runnable() {
            public void run() { Toast.makeText(MainActivity.this, text, Toast.LENGTH_LONG).show(); }
        });
    }

    private void openSettings() {
        Intent i = Build.VERSION.SDK_INT >= 26
                ? new Intent("android.settings.APP_NOTIFICATION_SETTINGS")
                        .putExtra("android.provider.extra.APP_PACKAGE", getPackageName())
                : new Intent("android.settings.APPLICATION_DETAILS_SETTINGS",
                        Uri.parse("package:" + getPackageName()));
        startActivity(i);
    }
}
