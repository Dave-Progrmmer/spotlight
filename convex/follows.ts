import { query } from "./_generated/server";
import { v } from "convex/values";

export const getFollowers = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const follows = await ctx.db
      .query("follows")
      .withIndex("by_followingId", (q) => q.eq("followingId", userId))
      .collect();

    // Expand each follower into full user info
    const followers = await Promise.all(
      follows.map(async (f) => {
        const user = await ctx.db.get(f.followerId);
        return user ? { ...user, _id: f._id } : null;
      })
    );

    return followers.filter(Boolean);
  },
});

export const getFollowing = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const follows = await ctx.db
      .query("follows")
      .withIndex("by_followerId", (q) => q.eq("followerId", userId))
      .collect();

    const following = await Promise.all(
      follows.map(async (f) => {
        const user = await ctx.db.get(f.followingId);
        return user ? { ...user, _id: f._id } : null;
      })
    );

    return following.filter(Boolean);
  },
});
