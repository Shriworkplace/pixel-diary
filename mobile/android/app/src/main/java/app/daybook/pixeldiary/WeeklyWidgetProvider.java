package app.daybook.pixeldiary;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.widget.RemoteViews;

public class WeeklyWidgetProvider extends AppWidgetProvider {

    private static final int[] DAY_IDS = {
        R.id.wd_0, R.id.wd_1, R.id.wd_2, R.id.wd_3, R.id.wd_4, R.id.wd_5, R.id.wd_6
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, WeeklyWidgetProvider.class));
        for (int id : ids) {
            updateAppWidget(context, manager, id);
        }
    }

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences(
            PixelDiaryWidgetProvider.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String weekMask = prefs.getString("weekMask", "0000000");
        int weekCount = prefs.getInt("weekCount", 0);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_weekly);
        views.setTextViewText(R.id.weekly_count, weekCount + " / 7 days");

        for (int i = 0; i < 7; i++) {
            boolean done = i < weekMask.length() && weekMask.charAt(i) == '1';
            views.setInt(DAY_IDS[i], "setBackgroundColor",
                Color.parseColor(done ? "#3CBF9D" : "#EDEDF4"));
            views.setTextColor(DAY_IDS[i],
                Color.parseColor(done ? "#FFFFFF" : "#6A697F"));
        }

        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            context,
            1,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.weekly_widget_root, pendingIntent);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
