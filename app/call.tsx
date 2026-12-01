import { VideoCall } from "@/components/call/VideoCall";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";

/** In-app video session with a therapist. Params: appointmentId, peerName?, peerPhoto? */
export default function CallScreen() {
  const { appointmentId, peerName, peerPhoto } = useLocalSearchParams<{
    appointmentId: string;
    peerName?: string;
    peerPhoto?: string;
  }>();
  return (
    <VideoCall
      appointmentId={appointmentId}
      fallbackPeerName={peerName}
      fallbackPeerPhoto={peerPhoto}
      onLeave={() => (router.canGoBack() ? router.back() : router.replace("/human-therapists"))}
    />
  );
}
