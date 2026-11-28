"use client";

import { useEffect, useRef } from "react";

type VoiceSignal = {
  type: "ready" | "offer" | "answer" | "candidate";
  from: string;
  to: string;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
};

type Peer = {
  connection: RTCPeerConnection;
  queuedCandidates: RTCIceCandidateInit[];
  audio?: HTMLAudioElement;
};

type Props = {
  roomId: string;
  playerId: string;
  stompClient: any;
  players: any[];
  enabled: boolean;
};

/**
 * WebRTC audio mesh for a live Telepathy room. STOMP carries signaling only;
 * the audio stream itself is encrypted peer-to-peer by WebRTC.
 */
export default function RoomVoiceChat({
  roomId,
  playerId,
  stompClient,
  players,
  enabled,
}: Props) {
  const playersRef = useRef(players);
  const localMutedRef = useRef(true);
  const streamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef(new Map<string, Peer>());
  const announcedRef = useRef(new Set<string>());
  const startVoiceRef = useRef<() => Promise<void>>(async () => {});

  playersRef.current = players;
  const localPlayer = players.find((player) => player.id === playerId);
  const localMuted = localPlayer?.micMuted !== false;
  localMutedRef.current = localMuted;

  useEffect(() => {
    if (!enabled || !stompClient || !playerId) return;

    const sendSignal = (signal: Omit<VoiceSignal, "from">) => {
      stompClient.publish({
        destination: `/app/game/${roomId}/voice`,
        body: JSON.stringify(signal),
      });
    };

    const getPeer = (remotePlayerId: string) => {
      const existing = peersRef.current.get(remotePlayerId);
      if (existing) return existing;

      const connection = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });
      const peer: Peer = { connection, queuedCandidates: [] };
      peersRef.current.set(remotePlayerId, peer);

      connection.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal({
            type: "candidate",
            to: remotePlayerId,
            candidate: event.candidate.toJSON(),
          });
        }
      };
      connection.ontrack = (event) => {
        const stream = event.streams[0];
        if (!stream) return;
        const audio = peer.audio || new Audio();
        audio.autoplay = true;
        audio.srcObject = stream;
        peer.audio = audio;
        void audio.play().catch(() => {
          // Browsers can defer playback until the user has interacted with the page.
        });
      };
      connection.onconnectionstatechange = () => {
        if (["failed", "closed"].includes(connection.connectionState)) {
          peer.audio?.pause();
          peersRef.current.delete(remotePlayerId);
          announcedRef.current.delete(remotePlayerId);
        }
      };
      return peer;
    };

    const attachLocalAudio = (peer: Peer) => {
      const stream = streamRef.current;
      if (!stream) return;
      for (const track of stream.getAudioTracks()) {
        if (!peer.connection.getSenders().some((sender) => sender.track?.id === track.id)) {
          peer.connection.addTrack(track, stream);
        }
      }
    };

    const makeOffer = async (remotePlayerId: string) => {
      const peer = getPeer(remotePlayerId);
      attachLocalAudio(peer);
      if (peer.connection.signalingState !== "stable") return;
      const offer = await peer.connection.createOffer();
      await peer.connection.setLocalDescription(offer);
      sendSignal({ type: "offer", to: remotePlayerId, sdp: offer });
    };

    startVoiceRef.current = async () => {
      try {
        if (!streamRef.current) {
          streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
        streamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !localMutedRef.current;
        });
        if (localMutedRef.current) return;

        for (const player of playersRef.current) {
          if (player.id === playerId || player.connected === false || announcedRef.current.has(player.id)) continue;
          announcedRef.current.add(player.id);
          if (String(playerId).localeCompare(String(player.id)) < 0) {
            void makeOffer(player.id);
          } else {
            sendSignal({ type: "ready", to: player.id });
          }
        }
      } catch (error) {
        console.warn("Unable to start room voice chat", error);
      }
    };

    const subscription = stompClient.subscribe(
      `/topic/room/${roomId}/voice`,
      (message: { body: string }) => {
        let signal: VoiceSignal;
        try {
          signal = JSON.parse(message.body);
        } catch {
          return;
        }
        if (signal.to !== playerId || signal.from === playerId) return;

        void (async () => {
          try {
            if (signal.type === "ready") {
              if (String(playerId).localeCompare(String(signal.from)) < 0) {
                await makeOffer(signal.from);
              }
              return;
            }
            const peer = getPeer(signal.from);
            if (signal.type === "offer" && signal.sdp) {
              await peer.connection.setRemoteDescription(signal.sdp);
              attachLocalAudio(peer);
              for (const candidate of peer.queuedCandidates.splice(0)) {
                await peer.connection.addIceCandidate(candidate);
              }
              const answer = await peer.connection.createAnswer();
              await peer.connection.setLocalDescription(answer);
              sendSignal({ type: "answer", to: signal.from, sdp: answer });
            } else if (signal.type === "answer" && signal.sdp) {
              await peer.connection.setRemoteDescription(signal.sdp);
              for (const candidate of peer.queuedCandidates.splice(0)) {
                await peer.connection.addIceCandidate(candidate);
              }
            } else if (signal.type === "candidate" && signal.candidate) {
              if (peer.connection.remoteDescription) {
                await peer.connection.addIceCandidate(signal.candidate);
              } else {
                peer.queuedCandidates.push(signal.candidate);
              }
            }
          } catch (error) {
            console.warn("Unable to process room voice signal", error);
          }
        })();
      },
    );

    return () => {
      subscription.unsubscribe();
      startVoiceRef.current = async () => {};
      for (const peer of peersRef.current.values()) {
        peer.audio?.pause();
        peer.connection.close();
      }
      peersRef.current.clear();
      announcedRef.current.clear();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [enabled, playerId, roomId, stompClient]);

  useEffect(() => {
    if (!enabled) return;
    if (localMuted) {
      streamRef.current?.getAudioTracks().forEach((track) => {
        track.enabled = false;
      });
    } else {
      void startVoiceRef.current();
    }
  }, [enabled, localMuted, players]);

  return null;
}
