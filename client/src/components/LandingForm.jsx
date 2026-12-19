import { useState, useRef, useEffect } from 'react';
import { createRoom, joinRoom } from '../utils/api';
import { buildInviteUrl, copyToClipboard } from '../utils/invite';

export default function LandingForm({ onJoin }) {
  const [activeTab, setActiveTab] = useState('create');
  const [formData, setFormData] = useState({
    displayName: '',
    roomId: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteUrl, setInviteUrl] = useState('');
  const roomIdRef = useRef(null);
  const inviteUrlRef = useRef(null);

  const inviteFromUrl = useRef(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    if (room) {
      inviteFromUrl.current = room;
      setFormData(prev => ({ ...prev, roomId: room }));
      setActiveTab('join');
    }
  }, []);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const handleRoomIdChange = (value) => {
    const normalized = value.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    setFormData(prev => ({ ...prev, roomId: normalized }));
    setError('');
  };

  const validateForm = () => {
    if (!formData.displayName.trim()) {
      setError('Display name is required');
      return false;
    }
    if (!formData.roomId.trim()) {
      setError('Room ID is required');
      return false;
    }
    if (!formData.password || formData.password.length < 4) {
      setError('Password must be at least 4 characters');
      return false;
    }
    if (!/^[a-z0-9-]{3,24}$/.test(formData.roomId)) {
      setError('Room ID must be 3-24 characters, lowercase letters, numbers, and hyphens only');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setError('');

    try {
      let result;
      if (activeTab === 'create') {
        result = await createRoom(formData);
      } else {
        result = await joinRoom(formData);
      }

      const url = buildInviteUrl(result.roomId);
      setInviteUrl(url);
      inviteUrlRef.current = url;
      setShowInvite(true);

      onJoin({
        livekitUrl: result.livekitUrl,
        token: result.token,
        roomId: result.roomId,
        participantId: result.participantId,
        displayName: formData.displayName.trim()
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    try {
      await copyToClipboard(inviteUrl);
      setError('Invite link copied!');
      setTimeout(() => setError(''), 2000);
    } catch (err) {
      setError('Failed to copy link');
    }
  };

  const inputStyle = {
    width: '100%',
    marginBottom: '16px'
  };

  const labelStyle = {
    display: 'block',
    marginBottom: '6px',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--text)'
  };

  return (
    <div style={styles.container} role="main">
      <div style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.title}>Lite Video Call</h1>
          <p style={styles.subtitle}>Low-latency calls for any device</p>
        </div>

        <div style={styles.tabs} role="tablist">
          <button
            role="tab"
            aria-selected={activeTab === 'create'}
            onClick={() => { setActiveTab('create'); setError(''); }}
            style={{ ...styles.tab, ...(activeTab === 'create' ? styles.tabActive : {}) }}
          >
            Create Room
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'join'}
            onClick={() => { setActiveTab('join'); setError(''); }}
            style={{ ...styles.tab, ...(activeTab === 'join' ? styles.tabActive : {}) }}
          >
            Join Room
          </button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form} noValidate>
          <div style={inputStyle}>
            <label htmlFor="displayName" style={labelStyle}>Display Name</label>
            <input
              id="displayName"
              type="text"
              value={formData.displayName}
              onChange={(e) => handleChange('displayName', e.target.value)}
              placeholder="Your name"
              maxLength={32}
              disabled={loading}
              autoComplete="name"
              required
            />
          </div>

          <div style={inputStyle}>
            <label htmlFor="roomId" style={labelStyle}>Room ID</label>
            <input
              id="roomId"
              type="text"
              value={formData.roomId}
              onChange={(e) => handleRoomIdChange(e.target.value)}
              placeholder={activeTab === 'create' ? 'my-call-room' : 'Enter room ID'}
              maxLength={24}
              disabled={loading}
              autoComplete="off"
              required
              ref={roomIdRef}
            />
            <p style={styles.hint}>3-24 chars, lowercase, numbers, hyphens</p>
          </div>

          <div style={inputStyle}>
            <label htmlFor="password" style={labelStyle}>Password</label>
            <input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) => handleChange('password', e.target.value)}
              placeholder="Min 4 characters"
              minLength={4}
              maxLength={64}
              disabled={loading}
              autoComplete={activeTab === 'create' ? 'new-password' : 'current-password'}
              required
            />
          </div>

          {error && (
            <div style={{ ...styles.error, ...(error.includes('copied') ? styles.success : {}) }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.submitBtn,
              ...(loading ? styles.submitBtnDisabled : {})
            }}
          >
            {loading ? 'Connecting...' : activeTab === 'create' ? 'Create & Join' : 'Join Room'}
          </button>
        </form>

        {showInvite && (
          <div style={styles.inviteCard}>
            <p style={styles.inviteLabel}>Share this link to invite others:</p>
            <div style={styles.inviteRow}>
              <input
                type="text"
                value={inviteUrl}
                readOnly
                style={styles.inviteInput}
                ref={inviteUrlRef}
              />
              <button
                type="button"
                onClick={handleCopyInvite}
                style={styles.copyBtn}
                aria-label="Copy invite link"
              >
                Copy
              </button>
            </div>
          </div>
        )}

        <p style={styles.footer}>
          Powered by LiveKit SFU &mdash; No media passes through this server
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100dvh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px 16px',
    background: 'var(--bg)'
  },
  card: {
    width: '100%',
    maxWidth: '420px',
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '28px 24px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.3)'
  },
  header: {
    textAlign: 'center',
    marginBottom: '24px'
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 600,
    color: 'var(--text)',
    marginBottom: '4px'
  },
  subtitle: {
    fontSize: '0.875rem',
    color: 'var(--text-muted)'
  },
  tabs: {
    display: 'flex',
    gap: '8px',
    marginBottom: '24px',
    background: 'var(--bg)',
    padding: '4px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border)'
  },
  tab: {
    flex: 1,
    padding: '10px 16px',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--text-muted)',
    borderRadius: '6px',
    transition: 'all var(--transition)'
  },
  tabActive: {
    background: 'var(--surface)',
    color: 'var(--text)',
    border: '1px solid var(--border)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  hint: {
    marginTop: '4px',
    fontSize: '0.75rem',
    color: 'var(--text-muted)'
  },
  error: {
    padding: '10px 12px',
    fontSize: '0.875rem',
    borderRadius: 'var(--radius-sm)',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid var(--danger)',
    color: 'var(--danger)',
    textAlign: 'center'
  },
  success: {
    background: 'rgba(16, 185, 129, 0.15)',
    border: '1px solid var(--success)',
    color: 'var(--success)'
  },
  submitBtn: {
    marginTop: '8px',
    padding: '14px 24px',
    fontSize: '1rem',
    fontWeight: 600,
    color: '#fff',
    background: 'var(--accent)',
    borderRadius: 'var(--radius-sm)',
    transition: 'background var(--transition), transform var(--transition)'
  },
  submitBtnDisabled: {
    background: 'var(--accent-hover)',
    cursor: 'not-allowed',
    opacity: 0.8
  },
  inviteCard: {
    marginTop: '24px',
    padding: '16px',
    background: 'var(--bg)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)'
  },
  inviteLabel: {
    fontSize: '0.875rem',
    color: 'var(--text-muted)',
    marginBottom: '10px',
    textAlign: 'center'
  },
  inviteRow: {
    display: 'flex',
    gap: '8px'
  },
  inviteInput: {
    flex: 1,
    fontSize: '0.8125rem',
    padding: '10px 12px'
  },
  copyBtn: {
    padding: '10px 18px',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: '#fff',
    background: 'var(--accent)',
    borderRadius: 'var(--radius-sm)',
    whiteSpace: 'nowrap'
  },
  footer: {
    marginTop: '24px',
    textAlign: 'center',
    fontSize: '0.75rem',
    color: 'var(--text-muted)'
  }
};