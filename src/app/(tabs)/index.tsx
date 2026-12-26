import { useClerk } from "@clerk/expo";
import { Pressable, Text, View } from "react-native";

export default function Home() {
  const { signOut } = useClerk();
  return (
    <View className="flex-1 items-center justify-center bg-background">
      <Text className="text-2xl font-extrabold text-ink">Home</Text>
      <Pressable onPress={() => signOut()}>
        <Text className="font-bold text-accent">Sign Out</Text>
      </Pressable>
    </View>
  );
}
