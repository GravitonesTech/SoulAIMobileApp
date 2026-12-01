import { LogoMark } from "@/components/soul";
import { Palette } from "@/constants/theme";
import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

export const TypingIndicator = () => {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateDot = (dotValue: Animated.Value, leadDelay: number, tailDelay: number) => {
      const sequenceArr = [];
      if (leadDelay > 0) {
        sequenceArr.push(Animated.delay(leadDelay));
      }
      sequenceArr.push(
        Animated.timing(dotValue, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      );
      sequenceArr.push(
        Animated.timing(dotValue, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      );
      if (tailDelay > 0) {
        sequenceArr.push(Animated.delay(tailDelay));
      }
      return Animated.loop(Animated.sequence(sequenceArr));
    };

    const anim1 = animateDot(dot1, 0, 600);
    const anim2 = animateDot(dot2, 150, 450);
    const anim3 = animateDot(dot3, 300, 300);

    Animated.parallel([anim1, anim2, anim3]).start();

    return () => {
      anim1.stop();
      anim2.stop();
      anim3.stop();
    };
  }, [dot1, dot2, dot3]);

  const getStyle = (dotValue: Animated.Value) => {
    return {
      transform: [
        {
          translateY: dotValue.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -6],
          }),
        },
      ],
      opacity: dotValue.interpolate({
        inputRange: [0, 1],
        outputRange: [0.4, 1],
      }),
    };
  };

  return (
    <View style={[styles.bubbleRow, styles.bubbleRowLeft]}>
      <View style={styles.avatar}>
        <LogoMark size={16} color={Palette.accentFg} />
      </View>
      <View style={[styles.bubble, styles.assistantBubble, styles.typingBubble]}>
        <View style={styles.typingContainer}>
          <Animated.View style={[styles.typingDot, getStyle(dot1)]} />
          <Animated.View style={[styles.typingDot, getStyle(dot2)]} />
          <Animated.View style={[styles.typingDot, getStyle(dot3)]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bubbleRow: {
    flexDirection: "row",
    marginBottom: 12,
  },
  bubbleRowLeft: {
    justifyContent: "flex-start",
    alignItems: "flex-end",
    gap: 8,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: "center",
    justifyContent: "center",
  },
  bubble: {
    maxWidth: "82%",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 22,
  },
  assistantBubble: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderBottomLeftRadius: 8,
  },
  typingBubble: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    minWidth: 60,
    alignSelf: "flex-start",
  },
  typingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    height: 14,
  },
  typingDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Palette.accent,
  },
});
