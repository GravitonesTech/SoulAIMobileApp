import { SoulTabBar } from "@/components/soul";
import { Palette } from "@/constants/theme";
import { Tabs } from "expo-router";
import { ReviewNoticeModal } from "@/components/ReviewNoticeModal";
import React from "react";

/**
 * Main app shell: four tabs (Today, Talk, Heal, Therapists) with a floating tab bar.
 * Inner screens live in the same navigator with `href: null`, so the tab bar hides on them
 * (see SoulTabBar) while existing routes such as "/chat" keep working.
 */
export default function TabsLayout() {
  return (
    <>
    <ReviewNoticeModal />
    <Tabs
      initialRouteName="today"
      tabBar={(props) => <SoulTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: Palette.black },
      }}
    >
      <Tabs.Screen name="today" />
      <Tabs.Screen name="talk" />
      <Tabs.Screen name="heal" />
      <Tabs.Screen name="human-therapists" />

      <Tabs.Screen name="chat" options={{ href: null }} />
      <Tabs.Screen name="conversations" options={{ href: null }} />
      <Tabs.Screen name="group-chat" options={{ href: null }} />
      <Tabs.Screen name="breathing" options={{ href: null }} />
      <Tabs.Screen name="sound-healing-flow" options={{ href: null }} />
      <Tabs.Screen name="sos" options={{ href: null }} />
      <Tabs.Screen name="faq" options={{ href: null }} />
    </Tabs>
    </>
  );
}
