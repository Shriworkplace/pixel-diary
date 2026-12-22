package app.daybook.pixeldiary;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

    @PluginMethod
    public void updateWidget(PluginCall call) {
        int streak = call.getInt("streak", 0);
        boolean loggedToday = call.getBoolean("loggedToday", false);
        String subtitle = call.getString("subtitle", "Tap to log today's pixel");
        String weekMask = call.getString("weekMask", "0000000");
        int weekCount = call.getInt("weekCount", 0);

        SharedPreferences prefs = getContext().getSharedPreferences(
            PixelDiaryWidgetProvider.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        prefs.edit()
            .putInt("streak", streak)
            .putBoolean("loggedToday", loggedToday)
            .putString("subtitle", subtitle)
            .putString("weekMask", weekMask)
            .putInt("weekCount", weekCount)
            .apply();

        PixelDiaryWidgetProvider.updateAll(getContext());
        WeeklyWidgetProvider.updateAll(getContext());
        call.resolve();
    }

    @PluginMethod
    public void requestPinWidget(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            AppWidgetManager manager = getContext().getSystemService(AppWidgetManager.class);
            ComponentName provider = new ComponentName(getContext(), PixelDiaryWidgetProvider.class);
            if (manager != null && manager.isRequestPinAppWidgetSupported()) {
                manager.requestPinAppWidget(provider, null, null);
                ret.put("supported", true);
                call.resolve(ret);
                return;
            }
        }
        ret.put("supported", false);
        call.resolve(ret);
    }
}
