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

public class PixelDiaryWidgetProvider extends AppWidgetProvider {

    public static final String PREFS_NAME = "pixel_diary_widget";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, PixelDiaryWidgetProvider.class));
        for (int id : ids) {
            updateAppWidget(context, manager, id);
        }
    }

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int streak = prefs.getInt("streak", 0);
        boolean loggedToday = prefs.getBoolean("loggedToday", false);
        String subtitle = prefs.getString("subtitle", "Tap to log today's pixel");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_pixel_diary);
        views.setInt(R.id.widget_root, "setBackgroundResource",
            loggedToday ? R.drawable.widget_bg : R.drawable.widget_bg_sad);
        views.setImageViewResource(R.id.widget_mascot,
            loggedToday ? R.drawable.widget_mascot_happy : R.drawable.widget_mascot_sad);

        String streakTitle = loggedToday
            ? streak + " day streak"
            : (streak > 0 ? streak + "d streak at risk" : "Streak incomplete");
        views.setTextViewText(R.id.widget_streak, streakTitle);
        views.setTextViewText(R.id.widget_subtitle, subtitle);
        views.setTextViewText(R.id.widget_status, loggedToday ? "Logged" : "Save it");
        views.setTextColor(R.id.widget_status,
            Color.parseColor(loggedToday ? "#3CBF9D" : "#D64545"));

        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            context,
            0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, pendingIntent);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
