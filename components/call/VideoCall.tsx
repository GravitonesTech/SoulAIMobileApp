/**
 * In-app video session (Agora RTC). Shared design for 1:1 sessions and group calls.
 *
 * Flow: camera/mic permission → GET /users/appointments/{id}/call-token → join the booking's
 * private channel with end-to-end media encryption → leave on hang-up.
 */
import { BreathRings } from "@/components/soul/CardArt";
import { ENDPOINTS } from "@/constants/endpoints";
import { FontFamily, Space, TextStyles } from "@/constants/theme";
import { apiClient } from "@/utils/api";
import { haptics } from "@/utils/haptics";
import { Feather } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import createAgoraRtcEngine, {
  ChannelProfileType,
  ClientRoleType,
  ConnectionStateType,
  EncryptionMode,
  IRtcEngine,
  IRtcEngineEventHandler,
  RenderModeType,
  RtcSurfaceView,
} from "react-native-agora";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

type CallInfo = {
  app_id: string;
  channel: string;
  token: string;
  uid: number;
  expires_in: number;
  peer: { name: string; photo?: string | null; role: string };
  encryption: { mode: string; key: string; salt: number[] };
};

type Phase = "preparing" | "joining" | "waiting" | "live" | "reconnecting" | "ended" | "error";

// Always-dark call UI regardless of app theme: video looks best on black.
const C = {
  bg: "#050505",
  panel: "rgba(20,20,20,0.72)",
  text: "#FFFFFF",
  muted: "rgba(255,255,255,0.65)",
  lime: "#DBEF90",
  ink: "#0E1300",
  danger: "#FF5A4E",
};

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

async function ensurePermissions(): Promise<boolean> {
  if (Platform.OS !== "android") return true; // iOS prompts on first camera/mic use
  const res = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.CAMERA,
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
  ]);
  return (
    res[PermissionsAndroid.PERMISSIONS.CAMERA] === PermissionsAndroid.RESULTS.GRANTED &&
    res[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] === PermissionsAndroid.RESULTS.GRANTED
  );
}

export function VideoCall({
  appointmentId,
  fallbackPeerName,
  fallbackPeerPhoto,
  onLeave,
}: {
  appointmentId: string | number;
  fallbackPeerName?: string;
  fallbackPeerPhoto?: string;
  onLeave: () => void;
}) {
  const engine = useRef<IRtcEngine | null>(null);
  const handler = useRef<IRtcEngineEventHandler | null>(null);
  const [phase, setPhase] = useState<Phase>("preparing");
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [info, setInfo] = useState<CallInfo | null>(null);
  const [remotes, setRemotes] = useState<number[]>([]);
  const [remoteVideoOff, setRemoteVideoOff] = useState<Record<number, boolean>>({});
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [peerLeft, setPeerLeft] = useState(false);

  const peerName = info?.peer?.name || fallbackPeerName || "your therapist";
  const peerPhoto = info?.peer?.photo || fallbackPeerPhoto || null;

  const fetchToken = useCallback(async () => {
    const res = await apiClient.get<CallInfo>(ENDPOINTS.users.callToken(appointmentId), {
      showToastOnError: false,
    });
    return res;
  }, [appointmentId]);

  const teardown = useCallback(() => {
    const e = engine.current;
    if (!e) return;
    try {
      if (handler.current) e.unregisterEventHandler(handler.current);
      e.leaveChannel();
      e.release();
    } catch {}
    engine.current = null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!(await ensurePermissions())) {
        setError({
          title: "Camera and microphone needed",
          message: "Allow camera and microphone for Soul AI in your phone's Settings to join the session.",
        });
        setPhase("error");
        return;
      }
      const res = await fetchToken();
      if (cancelled) return;
      if (!res.success || !res.data) {
        const msg = res.message || "Couldn't start the session.";
        const title = /join from/i.test(msg)
          ? "It's a little early"
          : /ended/i.test(msg)
            ? "This session has ended"
            : /configured/i.test(msg)
              ? "Video calls are being set up"
              : "Couldn't join the session";
        setError({ title, message: msg });
        setPhase("error");
        return;
      }
      const ci = res.data;
      setInfo(ci);
      setPhase("joining");

      const e = createAgoraRtcEngine();
      engine.current = e;
      e.initialize({ appId: ci.app_id, channelProfile: ChannelProfileType.ChannelProfileCommunication });

      const h: IRtcEngineEventHandler = {
        onJoinChannelSuccess: () => {
          console.log("[call] joined channel");
          setPhase((p) => (p === "live" ? p : "waiting"));
        },
        onUserJoined: (_c, uid) => {
          haptics.light();
          setPeerLeft(false);
          setRemotes((r) => (r.includes(uid) ? r : [...r, uid]));
          setPhase("live");
        },
        onUserOffline: (_c, uid) => {
          setRemotes((r) => {
            const next = r.filter((x) => x !== uid);
            if (next.length === 0) {
              setPeerLeft(true);
              setPhase("waiting");
            }
            return next;
          });
        },
        onRemoteVideoStateChanged: (_c, uid, state) => {
          // 0 = stopped, 2 = decoding
          setRemoteVideoOff((m) => ({ ...m, [uid]: state === 0 }));
        },
        onConnectionStateChanged: (_c, state) => {
          if (state === ConnectionStateType.ConnectionStateReconnecting) setPhase("reconnecting");
          else if (state === ConnectionStateType.ConnectionStateConnected)
            setPhase((p) => (p === "reconnecting" ? "live" : p));
        },
        onTokenPrivilegeWillExpire: async () => {
          const r = await fetchToken();
          if (r.success && r.data) engine.current?.renewToken(r.data.token);
        },
        onError: (err, msg) => console.warn("[call] agora error", err, msg),
      };
      handler.current = h;
      e.registerEventHandler(h);

      e.enableEncryption(true, {
        encryptionMode: EncryptionMode.Aes256Gcm2,
        encryptionKey: ci.encryption.key,
        encryptionKdfSalt: ci.encryption.salt,
      });
      e.enableVideo();
      e.startPreview();
      e.joinChannel(ci.token, ci.channel, ci.uid, {
        clientRoleType: ClientRoleType.ClientRoleBroadcaster,
        publishMicrophoneTrack: true,
        publishCameraTrack: true,
        autoSubscribeAudio: true,
        autoSubscribeVideo: true,
      });
    })();
    return () => {
      cancelled = true;
      teardown();
    };
  }, [fetchToken, teardown]);

  // session timer once the other side is here
  useEffect(() => {
    if (phase !== "live") return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const toggleMic = () => {
    haptics.selection();
    engine.current?.muteLocalAudioStream(micOn);
    setMicOn(!micOn);
  };
  const toggleCam = () => {
    haptics.selection();
    engine.current?.enableLocalVideo(!camOn);
    engine.current?.muteLocalVideoStream(camOn);
    setCamOn(!camOn);
  };
  const flip = () => {
    haptics.selection();
    engine.current?.switchCamera();
  };
  const hangUp = () => {
    haptics.medium();
    teardown();
    setPhase("ended");
    onLeave();
  };

  const grid = remotes.length > 1;
  const status = useMemo(() => {
    if (phase === "reconnecting") return "Reconnecting…";
    if (phase === "live") return fmt(seconds);
    if (phase === "joining" || phase === "preparing") return "Connecting…";
    return peerLeft ? `${peerName} left the session` : `Waiting for ${peerName}…`;
  }, [phase, seconds, peerLeft, peerName]);

  if (phase === "error" && error) {
    return (
      <View style={[styles.root, styles.center]}>
        <StatusBar style="light" />
        <SafeAreaView style={styles.center}>
          <View style={styles.errorIcon}>
            <Feather name="video-off" size={30} color={C.lime} />
          </View>
          <Text style={styles.errorTitle}>{error.title}</Text>
          <Text style={styles.errorMsg}>{error.message}</Text>
          <Pressable style={styles.primaryBtn} onPress={onLeave} accessibilityRole="button">
            <Text style={styles.primaryBtnText}>Go back</Text>
          </Pressable>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      {/* Remote video(s) or the calm waiting state */}
      {remotes.length > 0 ? (
        <View style={[StyleSheet.absoluteFill, grid && styles.grid]}>
          {remotes.map((uid) => (
            <View key={uid} style={grid ? styles.gridCell : StyleSheet.absoluteFill}>
              {remoteVideoOff[uid] ? (
                <View style={[StyleSheet.absoluteFill, styles.center]}>
                  <Avatar name={peerName} photo={peerPhoto} size={grid ? 72 : 120} />
                  <Text style={styles.videoOffText}>Camera is off</Text>
                </View>
              ) : (
                <RtcSurfaceView style={StyleSheet.absoluteFill} canvas={{ uid, renderMode: RenderModeType.RenderModeHidden }} />
              )}
            </View>
          ))}
        </View>
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <View style={styles.ringWrap}>
            <BreathRings size={220} color={C.lime} style={{ position: "absolute" }} />
            <Avatar name={peerName} photo={peerPhoto} size={112} />
          </View>
          <Text style={styles.waitTitle}>{peerName}</Text>
          <Text style={styles.waitSub}>{status}</Text>
          {(phase === "joining" || phase === "preparing") && <ActivityIndicator color={C.lime} style={{ marginTop: 16 }} />}
        </View>
      )}

      {/* Local preview */}
      {info && camOn && (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.pip}>
          <RtcSurfaceView style={StyleSheet.absoluteFill} zOrderMediaOverlay canvas={{ uid: 0, renderMode: RenderModeType.RenderModeHidden }} />
        </Animated.View>
      )}

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        {/* Top bar */}
        <View style={styles.topBar}>
          <View style={styles.pill}>
            <Feather name="lock" size={12} color={C.lime} />
            <Text style={styles.pillText}>End-to-end encrypted</Text>
          </View>
          {remotes.length > 0 && (
            <View style={styles.pill}>
              <View style={[styles.dot, phase === "reconnecting" && { backgroundColor: "#FFB547" }]} />
              <Text style={styles.pillText}>{status}</Text>
            </View>
          )}
        </View>

        <View style={{ flex: 1 }} pointerEvents="none" />

        {/* Controls */}
        <View style={styles.controls}>
          <CtrlButton icon={micOn ? "mic" : "mic-off"} label={micOn ? "Mute" : "Unmute"} active={!micOn} onPress={toggleMic} />
          <CtrlButton icon={camOn ? "video" : "video-off"} label={camOn ? "Camera off" : "Camera on"} active={!camOn} onPress={toggleCam} />
          <CtrlButton icon="refresh-cw" label="Flip camera" onPress={flip} disabled={!camOn} />
          <Pressable onPress={hangUp} accessibilityRole="button" accessibilityLabel="End session" style={({ pressed }) => [styles.endBtn, pressed && { opacity: 0.85 }]}>
            <Feather name="phone-off" size={24} color="#fff" />
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

function Avatar({ name, photo, size }: { name: string; photo?: string | null; size: number }) {
  const initials =
    name
      .replace(/^Dr\.?\s+/i, "")
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "?";
  return photo ? (
    <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: size / 2 }} />
  ) : (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: "#243100", alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontFamily: FontFamily.semibold, fontSize: size * 0.36, color: C.lime }}>{initials}</Text>
    </View>
  );
}

function CtrlButton({
  icon,
  label,
  onPress,
  active,
  disabled,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.ctrl,
        active && { backgroundColor: C.text },
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      <Feather name={icon} size={22} color={active ? C.ink : C.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  center: { alignItems: "center", justifyContent: "center", flex: 1, paddingHorizontal: Space.xxl },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: "space-between" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  gridCell: { width: "50%", height: "50%", borderWidth: 1, borderColor: C.bg },
  topBar: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: Space.lg, paddingTop: Space.sm },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 15,
    backgroundColor: C.panel,
  },
  pillText: { fontFamily: FontFamily.medium, fontSize: 12, color: C.text },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.lime },
  pip: {
    position: "absolute",
    right: 16,
    top: 110,
    width: 108,
    height: 152,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.25)",
    backgroundColor: "#111",
  },
  ringWrap: { width: 220, height: 220, alignItems: "center", justifyContent: "center" },
  waitTitle: { ...TextStyles.title, color: C.text, marginTop: 24, textAlign: "center" },
  waitSub: { ...TextStyles.bodySmall, color: C.muted, marginTop: 6, textAlign: "center" },
  videoOffText: { ...TextStyles.caption, color: C.muted, marginTop: 10 },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    marginHorizontal: Space.lg,
    marginBottom: Space.lg,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: C.panel,
  },
  ctrl: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  endBtn: {
    width: 64,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.danger,
  },
  errorIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(219,239,144,0.12)",
    marginBottom: Space.lg,
  },
  errorTitle: { ...TextStyles.title, color: C.text, textAlign: "center" },
  errorMsg: { ...TextStyles.body, color: C.muted, textAlign: "center", marginTop: 8, maxWidth: 320 },
  primaryBtn: {
    marginTop: Space.xxl,
    height: 52,
    paddingHorizontal: 32,
    borderRadius: 26,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { fontFamily: FontFamily.semibold, fontSize: 16, color: C.ink },
});
