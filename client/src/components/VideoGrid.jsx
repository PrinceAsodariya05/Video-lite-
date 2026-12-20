import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Track } from 'livekit-client';

export default function VideoGrid({ participants, localParticipant }) {
  const gridRef = useRef(null);
  const selfViewRef = useRef(null);
  const dragRef = useRef(null);
  const [selfViewPosition, setSelfViewPosition] = useState(null);

  const allParticipants = useMemo(() => {
    const locals = localParticipant ? [localParticipant] : [];
    const remotes = participants.filter(p => p.identity !== localParticipant?.identity);
    return [...locals, ...remotes];
  }, [participants, localParticipant]);
  const remoteParticipants = allParticipants.filter(
    participant => participant.identity !== localParticipant?.identity
  );
  const isTwoParticipantCall = Boolean(localParticipant) && remoteParticipants.length === 1;
  const visibleParticipants = isTwoParticipantCall
    ? [remoteParticipants[0], localParticipant]
    : allParticipants;

  useEffect(() => {
    const clampSelfView = () => {
      const grid = gridRef.current;
      const selfView = selfViewRef.current;
      if (!grid || !selfView) return;

      const gridRect = grid.getBoundingClientRect();
      const selfViewRect = selfView.getBoundingClientRect();
      const maxX = Math.max(0, gridRect.width - selfViewRect.width);
      const maxY = Math.max(0, gridRect.height - selfViewRect.height);
      setSelfViewPosition(current => {
        if (!current) return current;
        const x = Math.min(maxX, Math.max(0, current.x));
        const y = Math.min(maxY, Math.max(0, current.y));
        return x === current.x && y === current.y ? current : { x, y };
      });
    };

    window.addEventListener('resize', clampSelfView);
    return () => window.removeEventListener('resize', clampSelfView);
  }, []);

  const handleSelfViewPointerDown = useCallback((event) => {
    if (event.button !== 0 || !gridRef.current) return;

    const tileRect = event.currentTarget.getBoundingClientRect();
    const gridRect = gridRef.current.getBoundingClientRect();
    event.preventDefault();
    setSelfViewPosition({
      x: tileRect.left - gridRect.left,
      y: tileRect.top - gridRect.top
    });
    dragRef.current = {
      pointerId: event.pointerId,
      offsetX: event.clientX - tileRect.left,
      offsetY: event.clientY - tileRect.top
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }, []);

  const handleSelfViewPointerMove = useCallback((event) => {
    const drag = dragRef.current;
    const grid = gridRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !grid) return;

    const gridRect = grid.getBoundingClientRect();
    const tileRect = event.currentTarget.getBoundingClientRect();
    const maxX = Math.max(0, gridRect.width - tileRect.width);
    const maxY = Math.max(0, gridRect.height - tileRect.height);
    setSelfViewPosition({
      x: Math.min(maxX, Math.max(0, event.clientX - gridRect.left - drag.offsetX)),
      y: Math.min(maxY, Math.max(0, event.clientY - gridRect.top - drag.offsetY))
    });
  }, []);

  const handleSelfViewPointerUp = useCallback((event) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  return (
    <div
      ref={gridRef}
      className={`video-grid${isTwoParticipantCall ? ' video-grid-two-participant' : ''}`}
      role="region"
      aria-label="Video participants"
    >
      {visibleParticipants.map((participant) => {
        const isLocal = participant.identity === localParticipant?.identity;
        const videoPublication = participant.getTrackPublication(Track.Source.Camera);
        const videoTrack = videoPublication?.track;
        const videoMuted = videoPublication?.isMuted ?? !videoTrack;
        const hasVideo = !!videoTrack && !videoMuted;
        const audioPublication = participant.getTrackPublication(Track.Source.Microphone);
        const microphoneMuted = !audioPublication || audioPublication.isMuted;
        const isSelfView = isTwoParticipantCall && isLocal;

        return (
          <div
            key={participant.identity}
            className={`video-tile${isLocal ? ' video-tile-local' : ''}${isTwoParticipantCall ? (isLocal ? ' video-tile-self-view' : ' video-tile-main') : ''}`}
            ref={isSelfView ? selfViewRef : undefined}
            style={isSelfView && selfViewPosition ? {
              left: `${selfViewPosition.x}px`,
              top: `${selfViewPosition.y}px`,
              right: 'auto',
              bottom: 'auto'
            } : undefined}
            onPointerDown={isSelfView ? handleSelfViewPointerDown : undefined}
            onPointerMove={isSelfView ? handleSelfViewPointerMove : undefined}
            onPointerUp={isSelfView ? handleSelfViewPointerUp : undefined}
            onPointerCancel={isSelfView ? handleSelfViewPointerUp : undefined}
            aria-label={isSelfView ? 'Your camera preview. Drag to move.' : undefined}
          >
            {hasVideo ? (
              <ParticipantVideo
                track={videoTrack}
                isLocal={isLocal}
                isMain={isTwoParticipantCall && !isLocal}
              />
            ) : (
              <div className="video-placeholder">
                <div className="participant-avatar">
                  {participant.name?.charAt(0).toUpperCase() || '?'}
                </div>
                <span className="participant-placeholder-name">{participant.name || 'Unknown'}</span>
                <span className="participant-video-state">
                  {isLocal ? 'Camera off' : 'No video'}
                </span>
              </div>
            )}
            <div className="participant-name-overlay">
              <span>{participant.name || 'Unknown'}{isLocal ? ' (You)' : ''}</span>
              {microphoneMuted && <span className="participant-mic-muted">Mic off</span>}
            </div>
            {isLocal && videoTrack && (
              <div className="local-preview-badge">Preview</div>
            )}
            {!isLocal && audioPublication?.track && (
              <ParticipantAudio track={audioPublication.track} />
            )}
          </div>
        );
      })}
      {allParticipants.length === 0 && (
        <div className="video-grid-empty">
          Waiting for participants...
        </div>
      )}
    </div>
  );
}

function ParticipantVideo({ track, isLocal, isMain }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;

    track.attach(element);
    element.muted = isLocal;
    return () => {
      track.detach(element);
    };
  }, [track]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={isLocal}
      style={{ ...styles.video, objectFit: isMain ? 'contain' : 'cover' }}
    />
  );
}

function ParticipantAudio({ track }) {
  const audioRef = useRef(null);

  useEffect(() => {
    const element = audioRef.current;
    if (!element) return;

    track.attach(element);
    return () => {
      track.detach(element);
    };
  }, [track]);

  return <audio ref={audioRef} className="remote-audio" autoPlay playsInline />;
}

const styles = {
  video: {
    width: '100%',
    height: '100%'
  }
};