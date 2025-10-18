import React from "react";
import { View, Text, TouchableOpacity, FlatList, Modal } from "react-native";
import { useQuery } from "convex/react";
import { Id } from "../convex/_generated/schema";
import { getFollowing } from "../convex/users";
import { api } from "@/convex/_generated/api";

interface FollowersModalProps {
  visible: boolean;
  onClose: () => void;
  userId: Id<"users">;
  type?: "followers" | "following"; 
}

export function FollowersModal({ visible, onClose, userId, type = "followers" }: FollowersModalProps) {
  const followers = useQuery(api.follows.getFollowing, { userId });

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={{ flex: 1, backgroundColor: "#000000aa", justifyContent: "center" }}>
        <View style={{ margin: 20, padding: 20, backgroundColor: "#fff", borderRadius: 10 }}>
          <Text style={{ fontSize: 20, fontWeight: "bold", marginBottom: 10 }}>
            {type === "followers" ? "Followers" : "Following"}
          </Text>

          <FlatList
            data={followers}
            keyExtractor={(item) => item._id.toString()}
            renderItem={({ item }) => <Text>{item?.username}</Text>}
            ListEmptyComponent={<Text>No users found</Text>}
          />

          <TouchableOpacity onPress={onClose} style={{ marginTop: 10, alignSelf: "flex-end" }}>
            <Text style={{ color: "blue" }}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
