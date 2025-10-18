import { View, Text, FlatList, TouchableOpacity, StyleSheet } from "react-native";
import { useAuth } from "@clerk/clerk-expo";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Image } from "expo-image";
import { COLORS } from "@/constants/theme";
import { useRouter } from "expo-router";

export default function Messages() {
  const { userId } = useAuth();
  const router = useRouter();

  const convexUser = useQuery(api.users.getUserByClerkId, userId ? { clerkId: userId } : "skip");
  const conversations = useQuery(
    api.messages.getConversations,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );

  if (!conversations) return <Text style={styles.loading}>Loading...</Text>;

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Messages</Text>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.userItem}
            onPress={() => router.push(`/chat/${item._id}`)}
          >
            <Image source={item.image} style={styles.avatar} />
            <View>
              <Text style={styles.name}>{item.fullname}</Text>
              <Text style={styles.username}>@{item.username}</Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 20 },
  header: { color: COLORS.white, fontSize: 24, fontWeight: "700", marginBottom: 20 },
  userItem: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  avatar: { width: 55, height: 55, borderRadius: 27.5, marginRight: 15 },
  name: { color: COLORS.white, fontSize: 18, fontWeight: "600" },
  username: { color: COLORS.grey },
  loading: { color: COLORS.white, textAlign: "center", marginTop: 40 },
});
