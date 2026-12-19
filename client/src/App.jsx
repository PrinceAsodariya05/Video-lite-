import { useState, useCallback, useEffect } from 'react';
import LandingForm from './components/LandingForm';
import VideoGrid from './components/VideoGrid';
import ControlBar from './components/ControlBar';
import ChatPanel from './components/ChatPanel';
import StatusBadge from './components/StatusBadge';
import { useCallRoom } from './hooks/useCallRoom';
import { useChatChannel } from './hooks/useChatChannel';
import { leaveRoom } from './utils/api';
import { buildInviteUrl, copyToClipboard } from './utils/invite';

function CallScreen({
  livekitUrl,
  token,
  roomId,
  participantId,
  displayName,
  onLeave
}) {
  const {
    room,
    connected,
    reconnecting,
    participants,
    localTracks,
    qualityMode,
    error,
    mediaError,
    disconnect,
    toggleVideo,
    toggleAudio,
    flipCamera,
    setQuality,
    QUALITY_PRESETS
  } = useCallRoom({ livekitUrl, token, roomId, participantId });

  const { messages, sendMessage } = useChatChannel(room);
  const [copyLinkLabel, setCopyLinkLabel] = useState('Copy link');

  const localParticipant = room?.localParticipant;

  const handleLeave = useCallback(async () => {
    await disconnect();
    try {
      await leaveRoom({ roomId, participantId, token });
    } catch (leaveError) {
      console.warn('Failed to release room participant:', leaveError);
    }
    onLeave();
  }, [disconnect, onLeave, roomId, participantId, token]);

  const handleCopyLink = useCallback(async () => {
    try {
      await copyToClipboard(buildInviteUrl(roomId));
      setCopyLinkLabel('Copied');
    } catch (copyError) {
      console.warn('Failed to copy invite link:', copyError);
      setCopyLinkLabel('Copy failed');
    }
    setTimeout(() => setCopyLinkLabel('Copy link'), 1800);
  }, [roomId]);

  useEffect(() => {
    const handlePageHide = () => {
      leaveRoom({ roomId, participantId, token, keepalive: true }).catch((leaveError) => {
        console.warn('Failed to release room participant on page exit:', leaveError);
      });
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => window.removeEventListener('pagehide', handlePageHide);
  }, [roomId, participantId, token]);

  if (error && !connected) {
    return (
      <div style={styles.errorScreen}>
        <div style={styles.errorCard}>
          <h2 style={styles.errorTitle}>Connection Failed</h2>
          <p style={styles.errorText}>{error}</p>
          <button onClick={handleLeave} style={styles.errorButton}>Back to Lobby</button>
        </div>
      </div>
    );
  }

  return (
    <div className="call-screen">
      <header className="call-header">
        <div className="call-header-room">
          <h1 className="call-room-title">{roomId}</h1>
          <StatusBadge
            connected={connected}
            reconnecting={reconnecting}
            participantCount={participants.length + 1}
            maxParticipants={4}
          />
        </div>
        <div className="call-header-actions">
          <button type="button" className="copy-link-button" onClick={handleCopyLink}>
            {copyLinkLabel}
          </button>
        </div>
      </header>

      {mediaError && (
        <div role="alert" className="call-media-warning">
          Call connected, but media access failed: {mediaError}. Check the browser's camera and microphone permissions.
        </div>
      )}

      <main className="call-video-stage">
        <VideoGrid
          participants={participants}
          localParticipant={localParticipant}
        />
      </main>

      <ControlBar
        connected={connected}
        reconnecting={reconnecting}
        localTracks={localTracks}
        qualityMode={qualityMode}
        onToggleVideo={toggleVideo}
        onToggleAudio={toggleAudio}
        onFlipCamera={flipCamera}
        canFlipCamera={Boolean(localTracks.video)}
        onSetQuality={setQuality}
        onLeave={handleLeave}
        QUALITY_PRESETS={QUALITY_PRESETS}
      />

      <ChatPanel
        messages={messages}
        onSendMessage={sendMessage}
        localParticipantName={displayName}
      />
    </div>
  );
}

export default function App() {
  const [callState, setCallState] = useState(null);

  const handleJoin = useCallback((state) => {
    setCallState(state);
  }, []);

  const handleLeave = useCallback(() => {
    setCallState(null);
  }, []);

  if (!callState) {
    return <LandingForm onJoin={handleJoin} />;
  }

  return (
    <CallScreen
      {...callState}
      onLeave={handleLeave}
    />
  );
}

const styles = {
  errorScreen: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: '24px'
  },
  errorCard: {
    textAlign: 'center',
    padding: '32px',
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    maxWidth: '400px',
    width: '100%'
  },
  errorTitle: {
    fontSize: '1.25rem',
    fontWeight: 600,
    color: 'var(--danger)',
    marginBottom: '12px'
  },
  errorText: {
    color: 'var(--text-muted)',
    marginBottom: '24px',
    fontSize: '0.9375rem'
  },
  errorButton: {
    padding: '12px 24px',
    fontSize: '0.9375rem',
    fontWeight: 500,
    color: '#fff',
    background: 'var(--accent)',
    borderRadius: 'var(--radius-sm)',
    transition: 'background var(--transition)'
  }
};