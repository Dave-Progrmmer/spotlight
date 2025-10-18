import { useState } from "react";
import { useQuery } from "convex/react";
import { getUserChats } from "../../convex/chat";
import { Id } from "../../convex/_generated/schema";

export default function ChatList({ userId }: { userId: Id<"users"> }) {
  const chats = useQuery(getUserChats, userId);

  if (!chats) return <div>Loading...</div>;

  return (
    <div>
      {chats.map((chat) => (
        <div key={chat._id.toString()}>
          {chat.text}
        </div>
      ))}
    </div>
  );
}
