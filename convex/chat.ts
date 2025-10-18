import { mutation, query } from "../convex/_generated/server"; 
import { Id, Database } from "../convex/_generated/schema";

// Example: Get chats for a user
export const getUserChats = query(
  ({ db }: { db: Database }, userId: Id<"users">) => {
    return db
      .query("chats")
      .filter((q) => q.eq(q.field("senderId"), userId))
      .collect();
  }
);

// Example: Send a message
export const sendMessage = mutation(
  ({ db }: { db: Database }, { chatId, senderId, text }: { chatId: Id<"chats">, senderId: Id<"users">, text: string }) => {
    return db.insert("chats", {
      chatId,
      senderId,
      text,
      createdAt: new Date()
    });
  }
);
