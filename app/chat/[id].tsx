import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { getUserChats, sendMessage } from "../../convex/chat";
import { Id } from "../../convex/_generated/schema";

export default function ChatDetail() {
  const params = useLocalSearchParams<{ id: string }>();
  const chatId = params.id as string; // string from URL
  const [message, setMessage] = useState("");
  
  const chats = useQuery(getUserChats, chatId as unknown as Id<"users">);
  const send = useMutation(sendMessage);

  if (!chats) return <div>Loading...</div>;

  const handleSend = () => {
    if (!message) return;
    send({ chatId: chatId as unknown as Id<"chats">, senderId: "user-id" as Id<"users">, text: message });
    setMessage("");
  };

  return (
    <div>
      {chats.map((c) => (
        <div key={c._id.toString()}>{c.text}</div>
      ))}
      <input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Type a message"
      />
      <button onClick={handleSend}>Send</button>
    </div>
  );
}
