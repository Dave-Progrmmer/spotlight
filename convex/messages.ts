import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthenticatedUser } from "./users";

export const sendMessage = mutation({
  args: {
    receiverId: v.id("users"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const currentUser = await getAuthenticatedUser(ctx);

    if (!args.content.trim()) {
      throw new Error("Message cannot be empty");
    }

    await ctx.db.insert("messages", {
      senderId: currentUser._id,
      receiverId: args.receiverId,
      content: args.content.trim(),
      timestamp: Date.now(),
      read: false,
    });

    // Create notification for new message
    await ctx.db.insert("notifications", {
      receiverId: args.receiverId,
      senderId: currentUser._id,
      type: "message" as any, // You'll need to add this to your schema
    });
  },
});

export const getMessages = query({
  args: {
    userId: v.id("users"),
    otherUserId: v.id("users"),
  },
  handler: async (ctx, { userId, otherUserId }) => {
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_sender_receiver", (q) =>
        q.eq("senderId", userId).eq("receiverId", otherUserId)
      )
      .collect();

    const reverse = await ctx.db
      .query("messages")
      .withIndex("by_sender_receiver", (q) =>
        q.eq("senderId", otherUserId).eq("receiverId", userId)
      )
      .collect();

    return [...messages, ...reverse].sort((a, b) => a.timestamp - b.timestamp);
  },
});

export const getConversations = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const sent = await ctx.db
      .query("messages")
      .withIndex("by_sender_receiver", (q) => q.eq("senderId", userId))
      .collect();

    const received = await ctx.db
      .query("messages")
      .withIndex("by_receiver_sender", (q) => q.eq("receiverId", userId))
      .collect();

    const all = [...sent, ...received];
    const userIds = Array.from(
      new Set(all.map((m) => (m.senderId === userId ? m.receiverId : m.senderId)))
    );

    const users = await Promise.all(
      userIds.map(async (id) => {
        const user = await ctx.db.get(id);
        if (!user) return null;

        // Get last message with this user
        const userMessages = all.filter(
          (m) => m.senderId === id || m.receiverId === id
        );
        const lastMessage = userMessages.sort((a, b) => b.timestamp - a.timestamp)[0];

        // Count unread messages
        const unreadCount = received.filter(
          (m) => m.senderId === id && !m.read
        ).length;

        return {
          ...user,
          lastMessage: lastMessage?.content,
          lastMessageTime: lastMessage?.timestamp,
          unreadCount,
        };
      })
    );

    return users
      .filter(Boolean)
      .sort((a, b) => (b?.lastMessageTime || 0) - (a?.lastMessageTime || 0));
  },
});

export const markAsRead = mutation({
  args: { otherUserId: v.id("users") },
  handler: async (ctx, { otherUserId }) => {
    const currentUser = await getAuthenticatedUser(ctx);

    const unreadMessages = await ctx.db
      .query("messages")
      .withIndex("by_sender_receiver", (q) =>
        q.eq("senderId", otherUserId).eq("receiverId", currentUser._id)
      )
      .collect();

    for (const message of unreadMessages) {
      if (!message.read) {
        await ctx.db.patch(message._id, { read: true });
      }
    }
  },
});

