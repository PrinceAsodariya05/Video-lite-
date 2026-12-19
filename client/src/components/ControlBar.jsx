import { useState } from 'react';

export default function ControlBar({
  connected,
  reconnecting,
  localTracks,
  qualityMode,
  onToggleVideo,
  onToggleAudio,
  onFlipCamera,
  canFlipCamera,
  onSetQuality,
  onLeave,
  QUALITY_PRESETS
}) {
  const videoEnabled = Boolean(localTracks.video && !localTracks.video.isMuted);
  const audioEnabled = Boolean(localTracks.audio && !localTracks.audio.isMuted);

  const buttons = [
    {
      key: 'video',
      label: videoEnabled ? 'Camera On' : 'Camera Off',
      icon: videoEnabled ? CameraOnIcon : CameraOffIcon,
      active: videoEnabled,
      onClick: onToggleVideo,
      disabled: !connected || reconnecting
    },
    {
      key: 'audio',
      label: audioEnabled ? 'Mic On' : 'Mic Off',
      icon: audioEnabled ? MicOnIcon : MicOffIcon,
      active: audioEnabled,
      onClick: onToggleAudio,
      disabled: !connected || reconnecting
    },
    {
      key: 'flip',
      label: 'Flip Camera',
      icon: FlipCameraIcon,
      active: false,
      onClick: onFlipCamera,
      disabled: !connected || reconnecting || !canFlipCamera
    },
    {
      key: 'quality',
      label: `Quality: ${QUALITY_PRESETS[qualityMode].name}`,
      icon: QualityIcon,
      active: false,
      onClick: () => {},
      disabled: !connected || reconnecting,
      isMenu: true,
      menuItems: Object.entries(QUALITY_PRESETS).map(([key, preset]) => ({
        key,
        label: preset.name,
        active: key === qualityMode,
        onClick: () => onSetQuality(key)
      }))
    },
    {
      key: 'leave',
      label: 'Leave Call',
      icon: LeaveIcon,
      active: false,
      onClick: onLeave,
      disabled: false,
      danger: true
    }
  ];

  return (
    <div className="control-bar" role="toolbar" aria-label="Call controls">
      {buttons.map((btn) => btn.isMenu ? (
        <QualityMenu
          key={btn.key}
          label={btn.label}
          icon={btn.icon}
          active={btn.active}
          disabled={btn.disabled}
          items={btn.menuItems}
        />
      ) : (
        <ControlButton
          key={btn.key}
          label={btn.label}
          icon={btn.icon}
          active={btn.active}
          onClick={btn.onClick}
          disabled={btn.disabled}
          danger={btn.danger}
        />
      ))}
    </div>
  );
}

function ControlButton({ label, icon: Icon, active, onClick, disabled, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        ...styles.button,
        ...(active && !danger ? styles.buttonActive : {}),
        ...(danger ? styles.buttonDanger : {}),
        ...(disabled ? styles.buttonDisabled : {})
      }}
      aria-label={label}
      aria-pressed={active && !danger}
    >
      <Icon style={styles.icon} />
      <span className="control-bar-button-label">{label}</span>
    </button>
  );
}

function QualityMenu({ label, icon: Icon, active, disabled, items }) {
  const [open, setOpen] = useState(false);

  return (
    <div style={styles.menuWrapper}>
      <button
        type="button"
        onClick={() => !disabled && setOpen(!open)}
        disabled={disabled}
        style={{
          ...styles.button,
          ...(disabled ? styles.buttonDisabled : {})
        }}
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Icon style={styles.icon} />
        <span className="control-bar-button-label">{label.split(': ')[1]}</span>
        <ChevronDownIcon style={{ ...styles.icon, transform: open ? 'rotate(180deg)' : 'none' }} />
      </button>
      {open && (
        <div style={styles.menu}>
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => { item.onClick(); setOpen(false); }}
              style={{
                ...styles.menuItem,
                ...(item.active ? styles.menuItemActive : {})
              }}
            >
              {item.label}
              {item.active && <CheckIcon style={styles.checkIcon} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CameraOnIcon({ style }) {
  return (
    <svg style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="12" r="4" />
    </svg>
  );
}

function CameraOffIcon({ style }) {
  return (
    <svg style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="1" y1="1" x2="23" y2="23" />
      <path d="M21 21H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2v10" />
      <circle cx="12" cy="12" r="4" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  );
}

function MicOnIcon({ style }) {
  return (
    <svg style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="22" />
    </svg>
  );
}

function MicOffIcon({ style }) {
  return (
    <svg style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="1" y1="1" x2="23" y2="23" />
      <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
      <path d="M17 16.95a7 7 0 0 1-5 1.95M2 2l20 20" />
      <line x1="12" y1="19" x2="12" y2="22" />
    </svg>
  );
}

function QualityIcon({ style }) {
  return (
    <svg style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function FlipCameraIcon({ style }) {
  return (
    <svg style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 7h-3l-2-3H9L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="13" r="3" />
      <path d="M19 3v3m0 0-2-2m2 2 2-2" />
    </svg>
  );
}

function LeaveIcon({ style }) {
  return (
    <svg style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function ChevronDownIcon({ style }) {
  return (
    <svg style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function CheckIcon({ style }) {
  return (
    <svg style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

const styles = {
  button: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 16px',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--text)',
    background: 'var(--bg)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'var(--border)',
    borderRadius: 'var(--radius-sm)',
    transition: 'all var(--transition)',
    minWidth: '44px',
    minHeight: '44px'
  },
  buttonActive: {
    background: 'var(--accent)',
    borderColor: 'var(--accent)',
    color: '#fff'
  },
  buttonDanger: {
    background: 'rgba(239, 68, 68, 0.15)',
    borderColor: 'var(--danger)',
    color: 'var(--danger)'
  },
  buttonDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed'
  },
  icon: {
    width: '22px',
    height: '22px',
    flexShrink: 0,
    transition: 'transform var(--transition)'
  },
  menuWrapper: {
    position: 'relative',
    display: 'flex'
  },
  menu: {
    position: 'absolute',
    bottom: '100%',
    left: '50%',
    transform: 'translateX(-50%)',
    marginBottom: '8px',
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
    overflow: 'hidden',
    zIndex: 10,
    minWidth: '160px'
  },
  menuItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    padding: '12px 16px',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--text)',
    textAlign: 'left',
    background: 'transparent',
    border: 'none',
    borderBottom: '1px solid var(--border)',
    cursor: 'pointer',
    transition: 'background var(--transition)'
  },
  menuItemActive: {
    background: 'rgba(37, 99, 235, 0.15)',
    color: 'var(--accent)'
  },
  checkIcon: {
    width: '18px',
    height: '18px',
    color: 'var(--accent)',
    flexShrink: 0
  }
};