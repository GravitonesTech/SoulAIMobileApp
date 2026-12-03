import { VideoCall } from "@/components/call/VideoCall";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import { goBack } from "@/utils/navigation";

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
      onLeave={() => (router.canGoBack() ? goBack() : router.replace("/human-therapists"))}
    />
  );
}
