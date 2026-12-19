import { useState, useEffect, useCallback, useRef } from 'react';
import { Room, RoomEvent, Track } from 'livekit-client';
import { markRoomConnected } from '../utils/api';

export const QUALITY_PRESETS = {
  auto: { name: 'Auto', maxFps: 24, maxBitrate: 800000, resolution: { width: 854, height: 480 } },
  lite: { name: 'Lite (360p)', maxFps: 24, maxBitrate: 500000, resolution: { width: 640, height: 360 } },
  audioOnly: { name: 'Audio Only', maxFps: 0, maxBitrate: 0, resolution: null }
};

function getMediaAccessError() {
  if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
    return null;
  }
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return 'Camera and microphone access requires HTTPS on a phone. Open the HTTPS call URL';
  }
  return 'This browser does not support camera and microphone access.';
}

export function useCallRoom({ livekitUrl, token, roomId, participantId }) {
  const [room, setRoom] = useState(null);
  const [connected, setConnected] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [localTracks, setLocalTracks] = useState({ video: null, audio: null });
  const [qualityMode, setQualityMode] = useState('auto');
  const [error, setError] = useState(null);
  const [mediaError, setMediaError] = useState(null);
  const [reconnecting, setReconnecting] = useState(false);
  const roomRef = useRef(null);
  const qualityRef = useRef('auto');
  const facingModeRef = useRef('user');

  qualityRef.current = qualityMode;

  const applyQualityConstraints = useCallback(async (currentRoom) => {
    if (!currentRoom || !currentRoom.localParticipant) return;

    const preset = QUALITY_PRESETS[qualityRef.current];
    if (!preset) return;

    try {
      const videoTrack = currentRoom.localParticipant
        .getTrackPublication(Track.Source.Camera)?.track;
      if (videoTrack) {
        if (qualityRef.current === 'audioOnly') {
          await videoTrack.mute();
        } else {
          const settings = videoTrack.mediaStreamTrack.getSettings();
          if (
            settings.width !== preset.resolution.width ||
            settings.height !== preset.resolution.height ||
            settings.frameRate !== preset.maxFps
          ) {
            await videoTrack.restartTrack({
              resolution: preset.resolution,
              frameRate: preset.maxFps
            });
          }
        }
      }
    } catch (err) {
      console.warn('Failed to apply quality constraints:', err);
    }
  }, []);

  const connect = useCallback(async () => {
    if (roomRef.current) return;

    let newRoom;
    try {
      setError(null);
      setMediaError(null);
      newRoom = new Room({
        adaptiveStream: true,
        dynacast: true,
        videoCaptureDefaults: {
          resolution: { width: 854, height: 480 },
          frameRate: 24
        }
      });

      roomRef.current = newRoom;
      setRoom(newRoom);

      const refreshParticipants = () => {
        if (roomRef.current === newRoom) {
          setParticipants(Array.from(newRoom.remoteParticipants.values()));
        }
      };

      newRoom.on(RoomEvent.Connected, () => {
        if (roomRef.current !== newRoom) return;
        setConnected(true);
        setReconnecting(false);
        refreshParticipants();
        applyQualityConstraints(newRoom);
        markRoomConnected({ roomId, participantId, token }).catch((connectionError) => {
          console.warn('Failed to confirm room participant connection:', connectionError);
        });
      });

      newRoom.on(RoomEvent.Disconnected, () => {
        if (roomRef.current !== newRoom) return;
        setConnected(false);
        setParticipants([]);
        setLocalTracks({ video: null, audio: null });
      });

      newRoom.on(RoomEvent.Reconnecting, () => {
        if (roomRef.current !== newRoom) return;
        setReconnecting(true);
      });

      newRoom.on(RoomEvent.Reconnected, () => {
        if (roomRef.current !== newRoom) return;
        setReconnecting(false);
        applyQualityConstraints(newRoom);
      });

      newRoom.on(RoomEvent.ParticipantConnected, (participant) => {
        if (roomRef.current !== newRoom) return;
        setParticipants(prev => (
          prev.some(existing => existing.identity === participant.identity)
            ? prev
            : [...prev, participant]
        ));
      });

      newRoom.on(RoomEvent.ParticipantDisconnected, (participant) => {
        if (roomRef.current !== newRoom) return;
        setParticipants(prev => prev.filter(p => p.identity !== participant.identity));
      });

      newRoom.on(RoomEvent.TrackPublished, refreshParticipants);
      newRoom.on(RoomEvent.TrackUnpublished, refreshParticipants);
      newRoom.on(RoomEvent.TrackSubscribed, refreshParticipants);
      newRoom.on(RoomEvent.TrackUnsubscribed, refreshParticipants);

      newRoom.on(RoomEvent.LocalTrackPublished, (publication, participant) => {
        if (roomRef.current === newRoom && participant.identity === newRoom.localParticipant?.identity) {
          setLocalTracks(prev => ({
            ...prev,
            [publication.kind === Track.Kind.Video ? 'video' : 'audio']: publication.track
          }));
        }
      });

      newRoom.on(RoomEvent.LocalTrackUnpublished, (publication, participant) => {
        if (roomRef.current === newRoom && participant.identity === newRoom.localParticipant?.identity) {
          setLocalTracks(prev => ({
            ...prev,
            [publication.kind === Track.Kind.Video ? 'video' : 'audio']: null
          }));
        }
      });

      const updateLocalTrackState = (publication, participant) => {
        if (roomRef.current !== newRoom) return;
        if (participant.identity === newRoom.localParticipant?.identity) {
          setLocalTracks(prev => ({
            ...prev,
            [publication.kind === Track.Kind.Video ? 'video' : 'audio']: publication.track
          }));
        } else {
          refreshParticipants();
        }
      };

      newRoom.on(RoomEvent.TrackMuted, updateLocalTrackState);
      newRoom.on(RoomEvent.TrackUnmuted, updateLocalTrackState);

      await newRoom.connect(livekitUrl, token, { autoSubscribe: true });
      if (roomRef.current !== newRoom) return;

      const mediaAccessError = getMediaAccessError();
      if (mediaAccessError) {
        setMediaError(mediaAccessError);
        return;
      }

      const preset = QUALITY_PRESETS[qualityRef.current];
      try {
        const cameraPublication = await newRoom.localParticipant.setCameraEnabled(true, {
          resolution: preset.resolution || QUALITY_PRESETS.auto.resolution,
          frameRate: preset.maxFps || QUALITY_PRESETS.auto.maxFps,
          facingMode: facingModeRef.current
        });
        const videoSettings = cameraPublication?.track?.mediaStreamTrack.getSettings();
        if (!videoSettings?.width || !videoSettings?.height) {
          throw new Error('Camera track did not publish a valid video resolution');
        }
      } catch (mediaErr) {
        if (roomRef.current !== newRoom) return;
        console.warn('Unable to access camera:', mediaErr);
        setMediaError(mediaErr.message || 'Camera permission denied');
      }

      try {
        await newRoom.localParticipant.setMicrophoneEnabled(true);
      } catch (mediaErr) {
        if (roomRef.current !== newRoom) return;
        console.warn('Unable to access microphone:', mediaErr);
        setMediaError(previous => (
          previous
            ? `${previous} Microphone: ${mediaErr.message || 'permission denied'}`
            : `Microphone: ${mediaErr.message || 'permission denied'}`
        ));
      }
      if (roomRef.current !== newRoom) return;

      if (preset && preset.resolution) {
        await new Promise(r => setTimeout(r, 500));
        await applyQualityConstraints(newRoom);
      }

    } catch (err) {
      if (newRoom && roomRef.current !== newRoom) return;
      console.error('Connection error:', err);
      setError(err.message || 'Failed to connect');
      setConnected(false);
      setReconnecting(false);
      if (newRoom) {
        roomRef.current = null;
        setRoom(null);
        newRoom.disconnect();
      }
    }
  }, [livekitUrl, token, applyQualityConstraints]);

  const disconnect = useCallback(async () => {
    const currentRoom = roomRef.current;
    if (!currentRoom) return;

    roomRef.current = null;
    setRoom(null);
    setConnected(false);
    setReconnecting(false);
    setParticipants([]);
    setLocalTracks({ video: null, audio: null });
    await currentRoom.disconnect();
  }, []);

  const toggleVideo = useCallback(async () => {
    if (!roomRef.current?.localParticipant) return;
    const currentRoom = roomRef.current;
    const videoPub = currentRoom.localParticipant.getTrackPublication(Track.Source.Camera);
    const enableCamera = !videoPub?.track || videoPub.isMuted;
    const mediaAccessError = enableCamera ? getMediaAccessError() : null;
    if (mediaAccessError) {
      setMediaError(mediaAccessError);
      return;
    }

    try {
      if (enableCamera && qualityRef.current === 'audioOnly') {
        qualityRef.current = 'auto';
        setQualityMode('auto');
      }
      await currentRoom.localParticipant.setCameraEnabled(enableCamera, {
        resolution: QUALITY_PRESETS[qualityRef.current].resolution || QUALITY_PRESETS.auto.resolution,
        frameRate: QUALITY_PRESETS[qualityRef.current].maxFps || QUALITY_PRESETS.auto.maxFps,
        facingMode: facingModeRef.current
      });
      if (enableCamera) {
        await applyQualityConstraints(currentRoom);
      }
      setMediaError(null);
    } catch (err) {
      setMediaError(err.message || 'Unable to access the camera');
    }
  }, [applyQualityConstraints]);

  const toggleAudio = useCallback(async () => {
    if (!roomRef.current?.localParticipant) return;
    const currentRoom = roomRef.current;
    const audioPub = currentRoom.localParticipant.getTrackPublication(Track.Source.Microphone);
    const enableMicrophone = !audioPub?.track || audioPub.isMuted;
    const mediaAccessError = enableMicrophone ? getMediaAccessError() : null;
    if (mediaAccessError) {
      setMediaError(mediaAccessError);
      return;
    }

    try {
      await currentRoom.localParticipant.setMicrophoneEnabled(enableMicrophone);
      setMediaError(null);
    } catch (err) {
      setMediaError(err.message || 'Unable to access the microphone');
    }
  }, []);

  const flipCamera = useCallback(async () => {
    const currentRoom = roomRef.current;
    const videoTrack = currentRoom?.localParticipant
      .getTrackPublication(Track.Source.Camera)?.track;
    if (!currentRoom || !videoTrack) return;

    const nextFacingMode = facingModeRef.current === 'user' ? 'environment' : 'user';
    const preset = QUALITY_PRESETS[qualityRef.current].resolution
      ? QUALITY_PRESETS[qualityRef.current]
      : QUALITY_PRESETS.auto;
    try {
      await videoTrack.restartTrack({
        facingMode: nextFacingMode,
        resolution: preset.resolution,
        frameRate: preset.maxFps
      });
      facingModeRef.current = nextFacingMode;
      setMediaError(null);
    } catch (err) {
      setMediaError(err.message || 'Unable to switch cameras');
    }
  }, []);

  const setQuality = useCallback(async (mode) => {
    const previousMode = qualityRef.current;
    qualityRef.current = mode;
    setQualityMode(mode);
    const currentRoom = roomRef.current;
    if (!currentRoom) return;

    const videoTrack = currentRoom.localParticipant
      .getTrackPublication(Track.Source.Camera)?.track;
    if (videoTrack && previousMode === 'audioOnly' && mode !== 'audioOnly') {
      await videoTrack.unmute();
    }
    await applyQualityConstraints(currentRoom);
  }, [applyQualityConstraints]);

  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, []);

  return {
    room,
    connected,
    reconnecting,
    participants,
    localTracks,
    qualityMode,
    error,
    mediaError,
    connect,
    disconnect,
    toggleVideo,
    toggleAudio,
    flipCamera,
    setQuality,
    QUALITY_PRESETS
  };
}