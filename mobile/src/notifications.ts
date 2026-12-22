import { LocalNotifications } from '@capacitor/local-notifications';

const REMINDER_ID = 1001;

export async function scheduleDailyReminder(
  enabled: boolean,
  timeHHMM: string,
  streak: number
): Promise<{ granted: boolean; message: string }> {
  try {
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] }).catch(() => {});

    if (!enabled) {
      return { granted: true, message: 'Daily reminder turned off' };
    }

    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') {
      return { granted: false, message: 'Notification permission denied' };
    }

    const [hourStr, minStr] = timeHHMM.split(':');
    const hour = Math.max(0, Math.min(23, Number(hourStr) || 20));
    const minute = Math.max(0, Math.min(59, Number(minStr) || 0));

    const body =
      streak > 0
        ? `Don't lose your ${streak}-day streak! Log today's mood and pixel before midnight.`
        : `Take 15 seconds to log today's mood, sleep, and habits.`;

    await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_ID,
          title: 'Pixel Diary Check-in',
          body,
          schedule: {
            on: { hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
        },
      ],
    });

    return { granted: true, message: `Daily reminder set for ${timeHHMM}` };
  } catch {
    // Web browser fallback
    if (!enabled) {
      return { granted: true, message: 'Daily reminder turned off' };
    }
    if (typeof Notification !== 'undefined') {
      const res = await Notification.requestPermission();
      if (res === 'granted') {
        return { granted: true, message: `Browser notifications enabled (${timeHHMM})` };
      }
      return { granted: false, message: 'Notification permission denied' };
    }
    return { granted: false, message: 'Notifications require the Android app' };
  }
}

export async function sendTestNotification(streak: number): Promise<boolean> {
  try {
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return false;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 1002,
          title: 'Pixel Diary Reminder',
          body:
            streak > 0
              ? `Keep your ${streak}-day streak alive! Log today's pixel.`
              : `Ready for your daily check-in? Log today's pixel.`,
          schedule: { at: new Date(Date.now() + 1500) },
        },
      ],
    });
    return true;
  } catch {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification('Pixel Diary Reminder', {
        body: streak > 0 ? `Keep your ${streak}-day streak alive!` : 'Log today’s pixel!',
      });
      return true;
    }
    return false;
  }
}
