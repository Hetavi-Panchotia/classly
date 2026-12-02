import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

let handlerConfigured = false;

export const configureNotifications = () => {
  if (handlerConfigured) return;
  handlerConfigured = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Ignore on unsupported platforms
  }
};

export const ensureNotificationPermission = async () => {
  try {
    configureNotifications();
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('classly-deadlines', {
        name: 'Assignment Deadlines',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#6C5CE7',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === 'granted') {
      return true;
    }

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
};

export const scheduleAssignmentReminder = async ({ title, subjectName, dueDate }) => {
  try {
    const due = new Date(dueDate);
    if (Number.isNaN(due.getTime())) return null;

    const now = Date.now();
    const msUntilDue = due.getTime() - now;
    if (msUntilDue <= 5 * 60 * 1000) {
      return null;
    }

    // Remind 24h before deadline, or 1h before if due within 24h, or halfway if < 2h
    let triggerMs = due.getTime() - 24 * 60 * 60 * 1000;
    if (triggerMs <= now) {
      triggerMs = due.getTime() - 60 * 60 * 1000;
    }
    if (triggerMs <= now) {
      triggerMs = now + Math.floor(msUntilDue / 2);
    }

    const granted = await ensureNotificationPermission();
    if (!granted) return null;

    const triggerDate = new Date(triggerMs);
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Upcoming Deadline: ${title}`,
        body: subjectName
          ? `${subjectName} assignment is due ${due.toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })}.`
          : `Due ${due.toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })}.`,
        sound: true,
        ...(Platform.OS === 'android' ? { channelId: 'classly-deadlines' } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
      },
    });

    return id;
  } catch {
    return null;
  }
};

export const cancelAssignmentReminder = async (notificationId) => {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore cancellation failures if notification already fired or removed
  }
};

