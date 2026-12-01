import { GlowOrb } from "@/components/soul";
import { Palette, TextStyles } from "@/constants/theme";
import React from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

interface BreathingAnimationProps {
  currentBreathState: "inhale" | "hold_in" | "exhale" | "hold_out";
  scale: Animated.AnimatedInterpolation<string | number>;
  outerScale1: Animated.AnimatedInterpolation<string | number>;
  outerScale2: Animated.AnimatedInterpolation<string | number>;
  outerScale3: Animated.AnimatedInterpolation<string | number>;
}

// Base sizes of the glow layers (scaled by the breath interpolations).
const CORE = 120;
const RING1 = 150;
const RING2 = 180;
const RING3 = 210;

export default function BreathingAnimation({
  currentBreathState,
  scale,
  outerScale1,
  outerScale2,
  outerScale3,
}: BreathingAnimationProps) {
  const [displayedText, setDisplayedText] = React.useState("");
  const textOpacity = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    const newText =
      currentBreathState === "inhale"
        ? "Breathe In"
        : currentBreathState === "hold_in"
          ? "Hold"
          : currentBreathState === "exhale"
            ? "Breathe Out"
            : currentBreathState === "hold_out"
              ? "Hold"
              : "";

    if (!displayedText) {
      setDisplayedText(newText);
      return;
    }

    textOpacity.stopAnimation();
    Animated.timing(textOpacity, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setDisplayedText(newText);
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    });
  }, [currentBreathState]);

  return (
    <View style={styles.root}>
      <View style={styles.animationArea}>
        {/* Soft outer glow layers */}
        <Animated.View
          pointerEvents="none"
          style={[styles.layer, { opacity: 0.16, transform: [{ scale: outerScale3 }] }]}
        >
          <GlowOrb size={RING3} />
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[styles.layer, { opacity: 0.24, transform: [{ scale: outerScale2 }] }]}
        >
          <GlowOrb size={RING2} />
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[styles.layer, { opacity: 0.32, transform: [{ scale: outerScale1 }] }]}
        >
          <GlowOrb size={RING1} />
        </Animated.View>

        {/* Bright core */}
        <Animated.View pointerEvents="none" style={[styles.layer, { transform: [{ scale }] }]}>
          <GlowOrb size={CORE} />
        </Animated.View>
      </View>

      {/* Phase label sits below the glow so it stays readable at any breath size */}
      <Animated.View
        style={[styles.textContainer, { opacity: textOpacity }]}
        pointerEvents="none"
        accessibilityLiveRegion="polite"
      >
        <Text style={styles.breathText} numberOfLines={1} adjustsFontSizeToFit>
          {displayedText}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  animationArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  layer: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 8,
    paddingBottom: 4,
  },
  breathText: {
    ...TextStyles.display,
    color: Palette.text,
    textAlign: "center",
    paddingHorizontal: 20,
  },
});
