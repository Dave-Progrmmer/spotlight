import { api } from "@/convex/_generated/api";
import { useAuth, useUser } from "@clerk/clerk-expo";
import { useMutation } from "convex/react";
import { useEffect } from "react";

export default function AuthSync() {
  const { isSignedIn } = useAuth();
  const { isLoaded, user } = useUser();
  const createUser = useMutation(api.users.createUser);

  useEffect(() => {
    if (!isSignedIn || !isLoaded || !user) return;

    const run = async () => {
      try {
        console.log("Creating user in Convex:", user.id);
        await createUser({
          clerkId: user.id,
          username: user.username || (user.primaryEmailAddress?.emailAddress?.split("@")[0] ?? user.id.slice(0, 8)),
          fullname: user.fullName || user.firstName || "",
          email: user.primaryEmailAddress?.emailAddress || "",
          image: user.imageUrl || "",
        });
        console.log("User created successfully in Convex");
      } catch (error) {
        console.log("User creation error (may already exist):", error);
        // ignore if user already exists
      }
    };

    run();
  }, [isSignedIn, isLoaded, user, createUser]);

  return null;
}


