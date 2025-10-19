import { ConvexError, v } from "convex/values";
import { mutation, MutationCtx, query } from "./_generated/server";
import { getAuthenticatedUser } from "./users";
import { Id } from "./_generated/dataModel";

export const addComment = mutation({
  args: {
    content: v.string(),
    postId: v.id("posts"),
  },
  handler: async (ctx, args) => {
    const currentUser = await getAuthenticatedUser(ctx);

    const post = await ctx.db.get(args.postId);
    if (!post) throw new ConvexError("Post not found");

    const commentId = await ctx.db.insert("comments", {
      userId: currentUser?._id,
      postId: args.postId,
      content: args.content,
    });

    // increment comment count by 1
    await ctx.db.patch(args.postId, { comments: post.comments + 1 });

    // create a notification if it's not my own post
    if (post.userId !== currentUser._id) {
      await ctx.db.insert("notifications", {
        receiverId: post.userId,
        senderId: currentUser._id,
        type: "comment",
        postId: args.postId,
        commentId,
      });

      // ✅ Send push notification
      await sendPushNotification(ctx, post.userId, {
        title: "New Comment",
        body: `${currentUser.username} commented: "${args.content.substring(0, 50)}${args.content.length > 50 ? '...' : ''}"`,
        data: { type: "comment", postId: args.postId, senderId: currentUser._id },
      });
    }

    return commentId;
  },
});

export const getComments = query({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_post", (q) => q.eq("postId", args.postId))
      .collect();

    const commentsWithInfo = await Promise.all(
      comments.map(async (comment) => {
        const user = await ctx.db.get(comment.userId);
        return {
          ...comment,
          user: {
            fullname: user!.fullname,
            image: user!.image,
          },
        };
      })
    );

    return commentsWithInfo;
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