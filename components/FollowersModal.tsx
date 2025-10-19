import React from "react";
import { 
  View, 
  Text, 
  TouchableOpacity, 
  FlatList, 
  Modal,
  StyleSheet,
  ActivityIndicator 
} from "react-native";
import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { Id } from "@/convex/_generated/dataModel";
import { api } from "@/convex/_generated/api";
import { COLORS } from "@/constants/theme";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

interface FollowersModalProps {
  visible: boolean;
  onClose: () => void;
  userId: Id<"users">;
  type: "followers" | "following"; 
}

export function FollowersModal({ 
  visible, 
  onClose, 
  userId, 
  type 
}: FollowersModalProps) {
  const router = useRouter();
  
  const users = useQuery(
    type === "followers" 
      ? api.users.getFollowers 
      : api.users.getFollowing,
    { userId }
  );

  const handleUserPress = (id: Id<"users">) => {
    onClose();
    router.push(`/user/${id}`);
  };

  return (
    <Modal 
      visible={visible} 
      animationType="slide" 
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {type === "followers" ? "Followers" : "Following"}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          {/* List */}
          {users === undefined ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : users.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={48} color={COLORS.grey} />
              <Text style={styles.emptyText}>
                No {type === "followers" ? "followers" : "following"} yet
              </Text>
            </View>
          ) : (
            <FlatList
              data={users}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.userItem}
                  onPress={() => handleUserPress(item._id)}
                >
                  <Image 
                    source={item.image} 
                    style={styles.avatar}
                    contentFit="cover"
                  />
                  <View style={styles.userInfo}>
                    <Text style={styles.fullname}>{item.fullname}</Text>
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
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "80%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.surface,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.white,
  },
  loadingContainer: {
    padding: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    padding: 40,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  emptyText: {
    color: COLORS.grey,
    fontSize: 16,
  },
  listContent: {
    padding: 16,
  },
  userItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  userInfo: {
    flex: 1,
  },
  fullname: {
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


