export default function StatusBadge({ connected, reconnecting, participantCount, maxParticipants }) {
  if (reconnecting) {
    return (
      <span style={{ ...styles.badge, ...styles.badgeWarning }}>
        <span style={{ ...styles.dot, ...styles.dotWarning }} />
        Reconnecting...
      </span>
    );
  }

  if (!connected) {
    return (
      <span style={{ ...styles.badge, ...styles.badgeDanger }}>
        <span style={{ ...styles.dot, ...styles.dotDanger }} />
        Disconnected
      </span>
    );
  }

  return (
    <span style={{ ...styles.badge, ...styles.badgeSuccess }}>
      <span style={{ ...styles.dot, ...styles.dotSuccess }} />
      {participantCount} / {maxParticipants}
    </span>
  );
}

const styles = {
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    fontSize: '0.75rem',
    fontWeight: 500,
    borderRadius: '999px',
    background: 'var(--bg)',
    border: '1px solid var(--border)',
    color: 'var(--text)'
  },
  badgeSuccess: {
    borderColor: 'rgba(16, 185, 129, 0.4)',
    color: 'var(--success)'
  },
  badgeWarning: {
    borderColor: 'rgba(245, 158, 11, 0.4)',
    color: 'var(--warning)'
  },
  badgeDanger: {
    borderColor: 'rgba(239, 68, 68, 0.4)',
    color: 'var(--danger)'
  },
  dot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: 'currentColor',
    animation: 'pulse 2s ease-in-out infinite'
  },
  dotSuccess: {
    background: 'var(--success)',
    boxShadow: '0 0 6px var(--success)'
  },
  dotWarning: {
    background: 'var(--warning)',
    boxShadow: '0 0 6px var(--warning)',
    animation: 'pulse 1s ease-in-out infinite'
  },
  dotDanger: {
    background: 'var(--danger)'
  }
};