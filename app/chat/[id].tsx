import { COLORS } from "@/constants/theme";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { formatDistanceToNow } from "date-fns";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const MessageBubble = memo(({ item, isSent }: any) => (
  <View
    style={[
      styles.messageContainer,
      isSent ? styles.sentMessage : styles.receivedMessage,
    ]}
  >
    <Text style={styles.messageText}>{item.content}</Text>
    <Text style={styles.messageTime}>
      {formatDistanceToNow(item.timestamp, { addSuffix: true })}
    </Text>
  </View>
));

export default function ChatDetail() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { userId: clerkUserId } = useAuth();
  const flatListRef = useRef<FlatList>(null);

  const currentUser = useQuery(
    api.users.getUserByClerkId,
    clerkUserId ? { clerkId: clerkUserId } : "skip"
  );

  const otherUserId = params.id as Id<"users">;

  const messages = useQuery(
    api.messages.getMessages,
    currentUser && otherUserId
      ? { userId: currentUser._id, otherUserId }
      : "skip"
  );

  const otherUser = useQuery(
    api.users.getUserProfile,
    otherUserId ? { id: otherUserId } : "skip"
  );

  const sendMsg = useMutation(api.messages.sendMessage);
  const markAsRead = useMutation(api.messages.markAsRead);

  useEffect(() => {
    if (currentUser && otherUserId) {
      markAsRead({ otherUserId }).catch(console.error);
    }
  }, [currentUser, otherUserId]);

  useEffect(() => {
    if (messages && messages.length > 0) {
      const timer = setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [messages?.length]);

  const handleSend = useCallback(async () => {
    const trimmedMessage = message.trim();
    if (!trimmedMessage) return;

    setMessage("");

    try {
      await sendMsg({
        receiverId: otherUserId,
        content: trimmedMessage,
      });
    } catch (error) {
      console.error("Error sending message:", error);
      setMessage(trimmedMessage);
    }
  }, [message, otherUserId, sendMsg]);

  const renderMessage = useCallback(
    ({ item }: any) => {
      const isSent = item.senderId === currentUser?._id;
      return <MessageBubble item={item} isSent={isSent} />;
    },
    [currentUser?._id]
  );

  const keyExtractor = useCallback((item: any) => item._id, []);

  if (!messages || !otherUser || !currentUser) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    Platform.OS === "ios" ? (
    <KeyboardAvoidingView
      style={styles.container}
      behavior="padding"
      keyboardVerticalOffset={90}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <Image
            source={otherUser.image}
            style={styles.headerAvatar}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
          <View>
            <Text style={styles.headerName} numberOfLines={1}>
              {otherUser.fullname}
            </Text>
            <Text style={styles.headerUsername}>@{otherUser.username}</Text>
          </View>
        </View>
        <View style={{ width: 24 }} />
      </View>

      {/* Messages List */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={keyExtractor}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
        maxToRenderPerBatch={20}
        updateCellsBatchingPeriod={50}
        windowSize={10}
        initialNumToRender={20}
      />

      {/* Input Container */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={message}
          onChangeText={setMessage}
          placeholder="Type a message..."
          placeholderTextColor={COLORS.grey}
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          onPress={handleSend}
          disabled={!message.trim()}
          style={[
            styles.sendButton,
            !message.trim() && styles.sendButtonDisabled,
          ]}
        >
          <Ionicons
            name="send"
            size={20}
            color={message.trim() ? COLORS.primary : COLORS.grey}
          />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
    ) : (
      <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <Image
            source={otherUser.image}
            style={styles.headerAvatar}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
          <View>
            <Text style={styles.headerName} numberOfLines={1}>
              {otherUser.fullname}
            </Text>
            <Text style={styles.headerUsername}>@{otherUser.username}</Text>
          </View>
        </View>
        <View style={{ width: 24 }} />
      </View>

      {/* Messages List */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={keyExtractor}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        maxToRenderPerBatch={20}
        updateCellsBatchingPeriod={50}
        windowSize={10}
        initialNumToRender={20}
      />

      {/* Input Container */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={message}
          onChangeText={setMessage}
          placeholder="Type a message..."
          placeholderTextColor={COLORS.grey}
          multiline
          maxLength={1000}
          blurOnSubmit
          returnKeyType="send"
        />
        <TouchableOpacity
          onPress={handleSend}
          disabled={!message.trim()}
          style={[
            styles.sendButton,
            !message.trim() && styles.sendButtonDisabled,
          ]}
        >
          <Ionicons
            name="send"
            size={20}
            color={message.trim() ? COLORS.primary : COLORS.grey}
          />
        </TouchableOpacity>
      </View>
    </View>
    )
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.surface,
  },
  headerInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    marginLeft: 12,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  headerName: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "600",
  },
  headerUsername: {
    color: COLORS.grey,
    fontSize: 12,
  },
  messagesList: {
    padding: 16,
    paddingBottom: 8,
  },
  messageContainer: {
    maxWidth: "75%",
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
  },
  sentMessage: {
    alignSelf: "flex-end",
    backgroundColor: COLORS.primary,
  },
  receivedMessage: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.surface,
  },
  messageText: {
    color: COLORS.white,
    fontSize: 15,
    marginBottom: 4,
  },
  messageTime: {
    color: COLORS.grey,
    fontSize: 11,
    alignSelf: "flex-end",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.surface,
    backgroundColor: COLORS.background, // ✅ Explicit background color added
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    color: COLORS.white,
    maxHeight: 100,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});
