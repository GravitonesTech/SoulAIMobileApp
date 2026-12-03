import { LogoMark } from "@/components/soul";
import { FontFamily, Palette, Radius } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ChatAudioPlayer } from "./ChatAudioPlayer";
import { MessageActions } from "./MessageActions";
import { TherapistSuggest } from "./TherapistSuggest";

type RecommendedSound = {
  id: number;
  sound: string;
  short_name: string;
  description: string;
  image: string;
};

interface ChatBubbleProps {
  role: "user" | "assistant";
  text: string;
  onAnimationComplete?: () => void;
  shouldAnimate?: boolean;
  recommendedSound?: RecommendedSound | null;
  isHuman?: boolean;
  sessionId?: string;
  therapy?: string;
  selected_therapy?: string;
  showNewChatButton?: string;
  senderName?: string;
  /** Show helpful / save / read-aloud actions under this reply (Soul chat only). */
  actions?: { id: string; turnIndex?: number; rating?: "up" | "down" | null };
  /** Sent time, e.g. "9:42 PM", shown inside the bubble like WhatsApp. */
  time?: string;
}

export const ChatBubble = ({
  role,
  text,
  onAnimationComplete,
  shouldAnimate = true,
  recommendedSound,
  isHuman,
  sessionId,
  therapy,
  selected_therapy,
  showNewChatButton,
  senderName,
  actions,
  time,
}: ChatBubbleProps) => {
  const router = useRouter();
  const isUser = role === "user";
  const [displayedText, setDisplayedText] = useState(isUser || !shouldAnimate ? text : "");

  useEffect(() => {
    if (isUser || !shouldAnimate) {
      setDisplayedText(text);
      if (onAnimationComplete) onAnimationComplete();
      return;
    }

    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayedText(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(interval);
        if (onAnimationComplete) onAnimationComplete();
      }
    }, 25);

    return () => clearInterval(interval);
  }, [isUser, text, shouldAnimate]);

  const renderFormattedText = (textStr: string) => {
    if (!textStr) return null;
    const parts = textStr.split("**");
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        return (
          <Text key={index} style={{ fontFamily: FontFamily.bold }}>
            {part}
          </Text>
        );
      }
      return part;
    });
  };

  if (isUser) {
    return (
      <View style={[styles.bubbleRow, styles.bubbleRowRight]}>
        <View style={[styles.bubble, styles.userBubble]}>
          <Text style={[styles.bubbleText, styles.userText]}>{renderFormattedText(text)}</Text>
          {!!time && <Text style={[styles.time, styles.timeUser]}>{time}</Text>}
        </View>
      </View>
    );
  }

  const isAI = senderName === "Soul AI";
  const showSparkle = !senderName || isAI;

  return (
    <View style={[styles.bubbleRow, styles.bubbleRowLeft]}>
      {showSparkle ? (
        <View style={styles.avatar}>
          <LogoMark size={16} color={Palette.accentFg} />
        </View>
      ) : null}
      <View style={{ flexDirection: "column", maxWidth: "82%", flexShrink: 1 }}>
        {text
          ? // Soul writes separate thoughts with a blank line between them: show each as its own bubble.
            displayedText
              .split(/\n\s*\n/)
              .map((part) => part.trim())
              .filter(Boolean)
              .map((part, i, all) => (
                <View
                  key={i}
                  style={[
                    styles.bubble,
                    styles.assistantBubble,
                    {
                      maxWidth: "100%",
                      marginBottom: i < all.length - 1 ? 6 : recommendedSound ? 8 : 0,
                    },
                  ]}
                >
                  {senderName && i === 0 && (
                    <View style={styles.senderContainerInside}>
                      <Text style={[styles.senderNameInside, isAI && styles.senderNameAIInside]}>
                        {senderName}
                      </Text>
                    </View>
                  )}
                  <Text style={[styles.bubbleText, styles.assistantText]}>{renderFormattedText(part)}</Text>
                  {!!time && i === all.length - 1 && displayedText.length >= text.length && (
                    <Text style={styles.time}>{time}</Text>
                  )}
                </View>
              ))
          : null}
        {recommendedSound && (
          <ChatAudioPlayer
            sound={recommendedSound}
            sessionId={sessionId}
            therapy={therapy}
            selected_therapy={selected_therapy}
            showNewChatButton={showNewChatButton}
          />
        )}
        {actions && !!text && displayedText.length >= text.length && (
          <MessageActions
            id={actions.id}
            text={text}
            sessionId={sessionId}
            turnIndex={actions.turnIndex}
            initialRating={actions.rating}
          />
        )}
        {isHuman &&
          (actions ? (
            <TherapistSuggest />
          ) : (
            <TouchableOpacity
              onPress={() => router.push("/human-therapists")}
              activeOpacity={0.85}
              style={styles.humanLink}
              accessibilityRole="button"
            >
              <Feather name="user" size={16} color={Palette.ink} style={styles.humanLinkIcon} />
              <Text style={styles.humanLinkText}>Connect with a human therapist</Text>
              <Feather name="arrow-right" size={15} color={Palette.ink} style={styles.humanLinkArrow} />
            </TouchableOpacity>
          ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  time: {
    alignSelf: "flex-end",
    marginTop: 4,
    marginBottom: -4,
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: Palette.textSubtle,
  },
  timeUser: { color: "rgba(17,20,13,0.55)" },
  bubbleRow: {
    flexDirection: "row",
    marginBottom: 12,
  },
  bubbleRowLeft: {
    justifyContent: "flex-start",
    alignItems: "flex-end",
    gap: 8,
  },
  bubbleRowRight: {
    justifyContent: "flex-end",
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
  userBubble: {
    backgroundColor: Palette.accent,
    borderBottomRightRadius: 8,
  },
  assistantBubble: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderBottomLeftRadius: 8,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 22,
  },
  userText: {
    fontFamily: FontFamily.medium,
    color: Palette.ink,
  },
  assistantText: {
    fontFamily: FontFamily.regular,
    color: Palette.text,
  },
  humanLink: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    marginTop: 8,
    paddingHorizontal: 18,
    borderRadius: Radius.pill,
    backgroundColor: Palette.accent,
  },
  humanLinkIcon: {
    marginRight: 8,
  },
  humanLinkText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.ink,
  },
  humanLinkArrow: {
    marginLeft: 6,
  },
  senderContainerInside: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  senderNameInside: {
    fontFamily: FontFamily.semibold,
    fontSize: 12,
    color: Palette.textMuted,
  },
  senderNameAIInside: {
    color: Palette.accentFg,
  },
});
