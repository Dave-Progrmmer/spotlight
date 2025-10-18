import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const sendMessage = mutation({
  args: {
    senderId: v.id("users"),
    receiverId: v.id("users"),
    content: v.string(),
  },
  handler: async (ctx, { senderId, receiverId, content }) => {
    await ctx.db.insert("messages", {
      senderId,
      receiverId,
      content,
      timestamp: Date.now(),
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

    const all = [...messages, ...reverse].sort(
      (a, b) => a.timestamp - b.timestamp
    );

    return all;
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

    const users = await Promise.all(userIds.map((id) => ctx.db.get(id)));
    return users.filter(Boolean);
  },
});
