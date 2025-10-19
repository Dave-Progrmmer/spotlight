import { useEffect, useRef } from 'react';
import { useAuth } from '@clerk/clerk-expo';
import { useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { registerForPushNotificationsAsync, setupNotificationListeners } from '@/utils/pushNotifications';

export default function PushNotificationProvider({ children }: { children: React.ReactNode }) {
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const updatePushToken = useMutation(api.users.updatePushToken);
  const notificationListener = useRef<any>();
  const responseListener = useRef<any>();

  useEffect(() => {
    if (!isSignedIn) return;

    // Register for push notifications
    registerForPushNotificationsAsync().then(token => {
      if (token) {
        updatePushToken({ pushToken: token });
      }
    });

    // Set up notification listeners
    const cleanup = setupNotificationListeners(
      (notification) => {
        // Handle notification received while app is open
        console.log('Notification received:', notification);
      },
      (response) => {
        // Handle notification tapped
        const data = response.notification.request.content.data;
        
        if (data.type === 'like' || data.type === 'comment') {
          // Navigate to notifications screen
          router.push('/(tabs)/notifications');
        } else if (data.type === 'follow') {
          // Navigate to profile of the person who followed
          if (data.senderId) {
            router.push(`/user/${data.senderId}`);
          }
        } else if (data.type === 'message') {
          // Navigate to chat with the sender
          if (data.senderId) {
            router.push(`/chat/${data.senderId}`);
          }
        }
      }
    );

    return cleanup;
  }, [isSignedIn]);

  return <>{children}</>;
}