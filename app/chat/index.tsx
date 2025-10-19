import { 
    View, 
    Text, 
    StyleSheet,
    ActivityIndicator,
    FlatList,
    TouchableOpacity 
  } from "react-native";
  import { useQuery } from "convex/react";
  import { api } from "@/convex/_generated/api";
  import { useAuth } from "@clerk/clerk-expo";
  import { useRouter } from "expo-router";
  import { COLORS } from "@/constants/theme";
  import { Image } from "expo-image";
  import { Ionicons } from "@expo/vector-icons";
  
  export default function ChatList() {
    const { userId } = useAuth();
    const router = useRouter();
  
    // Get current Convex user
    const convexUser = useQuery(
      api.users.getUserByClerkId,
      userId ? { clerkId: userId } : "skip"
    );
  
    // Get all conversations for this user
    const conversations = useQuery(
      api.messages.getConversations,
      convexUser?._id ? { userId: convexUser._id } : "skip"
    );
  
    if (!convexUser || conversations === undefined) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      );
    }
  
    if (conversations.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={64} color={COLORS.grey} />
          <Text style={styles.emptyTitle}>No messages yet</Text>
          <Text style={styles.emptySubtitle}>
            Start a conversation from a user's profile
          </Text>
        </View>
      );
    }
  
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Messages</Text>
        </View>
  
        <FlatList
          data={conversations}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.conversationItem}
              onPress={() => router.push(`/chat/${item._id}`)}
            >
              <Image 
                source={item.image} 
                style={styles.avatar}
                contentFit="cover"
              />
              <View style={styles.conversationInfo}>
                <Text style={styles.name}>{item.fullname}</Text>
                <Text style={styles.username}>@{item.username}</Text>
              </View>
              <Ionicons 
                name="chevron-forward" 
                size={20} 
                color={COLORS.grey} 
              />
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.listContent}
        />
      </View>
    );
  }
  
  const styles = StyleSheet.create({
    container: { 
      flex: 1, 
      backgroundColor: COLORS.background 
    },
    loadingContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: COLORS.background,
    },
    emptyContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: COLORS.background,
      paddingHorizontal: 40,
    },
    emptyTitle: {
      color: COLORS.white,
      fontSize: 20,
      fontWeight: "600",
      marginTop: 16,
      marginBottom: 8,
    },
    emptySubtitle: {
      color: COLORS.grey,
      fontSize: 14,
      textAlign: "center",
    },
    header: { 
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 0.5,
      borderBottomColor: COLORS.surface,
    },
    headerTitle: { 
      color: COLORS.white, 
      fontSize: 24, 
      fontWeight: "700",
      fontFamily: "JetBrainsMono-Medium",
    },
    listContent: {
      padding: 16,
    },
    conversationItem: { 
      flexDirection: "row", 
      alignItems: "center", 
      paddingVertical: 12,
      gap: 12,
    },
    avatar: { 
      width: 55, 
      height: 55, 
      borderRadius: 27.5,
      borderWidth: 2,
      borderColor: COLORS.surface,
    },
    conversationInfo: {
      flex: 1,
    },
    name: { 
      color: COLORS.white, 
      fontSize: 16, 
      fontWeight: "600",
      marginBottom: 2,
    },
    username: { 
      color: COLORS.grey,
      fontSize: 14,
    },
  });
  
  