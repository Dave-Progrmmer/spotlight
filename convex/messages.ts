import { v } from "convex/values";
import { mutation, MutationCtx, query } from "./_generated/server";
import { getAuthenticatedUser } from "./users";
import { Id } from "./_generated/dataModel";

export const sendMessage = mutation({
  args: {
    receiverId: v.id("users"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const currentUser = await getAuthenticatedUser(ctx);

    const trimmedContent = args.content.trim();
    if (!trimmedContent) {
      throw new Error("Message cannot be empty");
    }

    if (trimmedContent.length > 1000) {
      throw new Error("Message too long");
    }

    const messageId = await ctx.db.insert("messages", {
      senderId: currentUser._id,
      receiverId: args.receiverId,
      content: trimmedContent,
      timestamp: Date.now(),
      read: false,
    });

    // ✅ Fixed: Don't create notification with "comment" type for messages
    // Just send the push notification directly
    await sendPushNotification(ctx, args.receiverId, {
      title: "New Message",
      body: `${currentUser.username}: ${trimmedContent.substring(0, 50)}${trimmedContent.length > 50 ? '...' : ''}`,
      data: { type: "message", senderId: currentUser._id },
    });

    return messageId;
  },
});

export const getMessages = query({
  args: {
    userId: v.id("users"),
    otherUserId: v.id("users"),
  },
  handler: async (ctx, { userId, otherUserId }) => {
    // Fetch messages in both directions using parallel queries
    const [sentMessages, receivedMessages] = await Promise.all([
      ctx.db
        .query("messages")
        .withIndex("by_sender_receiver", (q) =>
          q.eq("senderId", userId).eq("receiverId", otherUserId)
        )
        .collect(),
      ctx.db
        .query("messages")
        .withIndex("by_sender_receiver", (q) =>
          q.eq("senderId", otherUserId).eq("receiverId", userId)
        )
        .collect(),
    ]);

    // Combine and sort by timestamp
    return [...sentMessages, ...receivedMessages].sort(
      (a, b) => a.timestamp - b.timestamp
    );
  },
});

export const getConversations = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    // Fetch all messages involving the user in parallel
    const [sent, received] = await Promise.all([
      ctx.db
        .query("messages")
        .withIndex("by_sender_receiver", (q) => q.eq("senderId", userId))
        .collect(),
      ctx.db
        .query("messages")
        .withIndex("by_receiver_sender", (q) => q.eq("receiverId", userId))
        .collect(),
    ]);

    const all = [...sent, ...received];
    
    // Get unique conversation partner IDs
    const userIdSet = new Set(
      all.map((m) => (m.senderId === userId ? m.receiverId : m.senderId))
    );

    // Fetch user details and conversation metadata in parallel
    const conversationPromises = Array.from(userIdSet).map(async (id) => {
      const user = await ctx.db.get(id);
      if (!user) return null;

      // Get messages with this user
      const userMessages = all.filter(
        (m) => m.senderId === id || m.receiverId === id
      );

      // Get last message
      const lastMessage = userMessages.reduce((latest, current) =>
        current.timestamp > latest.timestamp ? current : latest
      );

      // Count unread messages from this user
      const unreadCount = received.filter(
        (m) => m.senderId === id && !m.read
      ).length;

      return {
        ...user,
        lastMessage: lastMessage?.content,
        lastMessageTime: lastMessage?.timestamp,
        unreadCount,
      };
    });

    const conversations = await Promise.all(conversationPromises);

    // Filter out null values and sort by last message time
    return conversations
      .filter((c): c is NonNullable<typeof c> => c !== null)
      .sort((a, b) => (b.lastMessageTime || 0) - (a.lastMessageTime || 0));
  },
});

export const markAsRead = mutation({
  args: { otherUserId: v.id("users") },
  handler: async (ctx, { otherUserId }) => {
    const currentUser = await getAuthenticatedUser(ctx);

    // Get all unread messages from the other user
    const unreadMessages = await ctx.db
      .query("messages")
      .withIndex("by_sender_receiver", (q) =>
        q.eq("senderId", otherUserId).eq("receiverId", currentUser._id)
      )
      .filter((q) => q.eq(q.field("read"), false))
      .collect();

    // Mark all as read in parallel
    await Promise.all(
      unreadMessages.map((message) =>
        ctx.db.patch(message._id, { read: true })
      )
    );

    return unreadMessages.length;
  },
});

// New: Get unread message count for badge
export const getUnreadCount = query({
  handler: async (ctx) => {
    const currentUser = await getAuthenticatedUser(ctx);

    const unreadMessages = await ctx.db
      .query("messages")
      .withIndex("by_receiver", (q) => q.eq("receiverId", currentUser._id))
      .filter((q) => q.eq(q.field("read"), false))
      .collect();

    return unreadMessages.length;
  },
});

// ✅ Helper function to send push notifications
async function sendPushNotification(
  ctx: MutationCtx,
  userId: Id<"users">,
  notification: { title: string; body: string; data?: any }
) {
  const user = await ctx.db.get(userId);
  if (!user?.pushToken) return;

  try {
    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: user.pushToken,
        sound: "default",
        title: notification.title,
        body: notification.body,
        data: notification.data,
      }),
    });
  } catch (error) {
    console.error("Failed to send push notification:", error);
  }
}