import { GlowOrb, TopGlow } from "@/components/soul";
import { Palette, isDark } from "@/constants/theme";
import { Typography } from "@/constants/Typography";
import { normalize } from "@/utils/responsive";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";

interface SplashOverlayProps {
  /** Triggered when auth checks / minimum display timer complete */
  isReady: boolean;
  /** Callback fired after exit animation completes */
  onFinish: () => void;
}

export const SplashOverlay: React.FC<SplashOverlayProps> = ({ isReady, onFinish }) => {
  // Animation Values
  const ringsOpacity = useRef(new Animated.Value(0)).current;
  const breathScale = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(1)).current;

  const exitOpacity = useRef(new Animated.Value(1)).current;
  const exitScale = useRef(new Animated.Value(1)).current;

  const [breathText, setBreathText] = useState("Breathe In");
  const [animationFinished, setAnimationFinished] = useState(false);

  // Scale interpolations (0: rest, 1: full breath)
  const glowScale = breathScale.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1.55],
  });
  const markScale = breathScale.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  });
  const ringScale1 = breathScale.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.7],
  });
  const ringScale2 = breathScale.interpolate({
    inputRange: [0, 1],
    outputRange: [1.15, 2.3],
  });

  // Brand lockup is visible while the rings are hidden (before and after the breath cycle)
  // Hand-off, not a cross-fade: the logo only shows once the breathing layer is nearly gone.
  const brandOpacity = ringsOpacity.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [1, 0, 0],
  });

  const ringScale3 = breathScale.interpolate({
    inputRange: [0, 1],
    outputRange: [1.3, 2.9],
  });

  useEffect(() => {
    const delayTimer = setTimeout(() => {
      // 1. Fade in rings/text quickly (750ms)
      Animated.timing(ringsOpacity, {
        toValue: 1,
        duration: 750,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          // 2. Start the 3-second rings expansion animation (Breathe In)
          Animated.timing(breathScale, {
            toValue: 1,
            duration: 3000,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start(({ finished: finishedIn }) => {
            if (finishedIn) {
              // Fade out text, change to Breathe Out, then fade in text while shrinking
              Animated.timing(textOpacity, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
              }).start(() => {
                setBreathText("Breathe Out");
                Animated.parallel([
                  Animated.timing(textOpacity, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                  }),
                  // Animate breathScale from 1 to 0 (Breathe Out / shrinking)
                  Animated.timing(breathScale, {
                    toValue: 0,
                    duration: 3000,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: true,
                  }),
                ]).start(({ finished: finishedOut }) => {
                  if (finishedOut) {
                    // 3. After rings animation, fade out rings/text
                    Animated.timing(ringsOpacity, {
                      toValue: 0,
                      duration: 600,
                      easing: Easing.out(Easing.quad),
                      useNativeDriver: true,
                    }).start(({ finished: finishedFade }) => {
                      if (finishedFade) {
                        setAnimationFinished(true);
                      }
                    });
                  }
                });
              });
            }
          });
        }
      });
    }, 2000);

    return () => clearTimeout(delayTimer);
  }, []);

  // Exit Portal Animation when isReady and animationFinished are both true
  useEffect(() => {
    if (isReady && animationFinished) {
      Animated.parallel([
        Animated.timing(exitOpacity, {
          toValue: 0,
          duration: 550,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(exitScale, {
          toValue: 1.08,
          duration: 550,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        onFinish();
      });
    }
  }, [isReady, animationFinished, exitOpacity, exitScale, onFinish]);

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        {
          opacity: exitOpacity,
          transform: [{ scale: exitScale }],
        },
      ]}
      pointerEvents="none"
    >
      <View style={styles.container}>
        <TopGlow height={360} />

        {/* Full logo — same size and position as the native launch screen, so the hand-off is seamless */}
        <Animated.View style={[styles.center, { opacity: brandOpacity }]}>
          <GlowOrb size={normalize(300)} intensity={0.28} style={styles.absCenter} />
          <Image
            source={require("@/assets/images/logo.png")}
            style={styles.fullLogo}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Breathing moment */}
        <Animated.View style={[styles.center, { opacity: ringsOpacity }]}>
          <Animated.View style={[styles.ring, styles.ring3, { transform: [{ scale: ringScale3 }] }]} />
          <Animated.View style={[styles.ring, styles.ring2, { transform: [{ scale: ringScale2 }] }]} />
          <Animated.View style={[styles.ring, styles.ring1, { transform: [{ scale: ringScale1 }] }]} />
          <Animated.View style={[styles.absCenter, { transform: [{ scale: glowScale }] }]}>
            <GlowOrb size={normalize(220)} intensity={0.9} />
          </Animated.View>
          <Animated.Image
            source={require("@/assets/images/logo-mark.png")}
            style={[styles.mark, { transform: [{ scale: markScale }] }]}
            resizeMode="contain"
          />
        </Animated.View>

        <Animated.View style={[styles.captionWrap, { opacity: ringsOpacity }]}>
          <Animated.Text style={[styles.caption, { opacity: textOpacity }]}>
            {breathText}
          </Animated.Text>
          <Text style={styles.hint}>Take a moment before you begin</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
};

const RING = normalize(170);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.black,
  },
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  absCenter: {
    position: "absolute",
  },
  fullLogo: {
    width: 220,
    height: 220,
    // match the native launch screen: lime on dark, deep green on light
    tintColor: isDark ? Palette.accent : Palette.accentDeep,
  },
  ring: {
    position: "absolute",
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: 1,
  },
  ring1: {
    borderColor: "rgba(219,239,144,0.32)",
  },
  ring2: {
    borderColor: "rgba(219,239,144,0.18)",
  },
  ring3: {
    borderColor: "rgba(219,239,144,0.09)",
  },
  mark: {
    width: normalize(84),
    height: normalize(84),
    tintColor: Palette.accentInk,
  },
  captionWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: "16%",
    alignItems: "center",
    gap: 8,
  },
  caption: {
    fontFamily: Typography.fonts.light,
    fontSize: normalize(30),
    letterSpacing: -0.4,
    color: Palette.text,
  },
  hint: {
    fontFamily: Typography.fonts.regular,
    fontSize: normalize(14),
    color: Palette.textMuted,
  },
});
