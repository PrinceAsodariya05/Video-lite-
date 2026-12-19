import { useState, useRef, useEffect, useCallback } from 'react';

export default function ChatPanel({ messages, onSendMessage, localParticipantName }) {
  const [inputValue, setInputValue] = useState('');
  const [sendError, setSendError] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const text = inputValue.trim();
    if (!text) return;

    const sent = await onSendMessage(text);
    if (sent) {
      setInputValue('');
      setSendError('');
      inputRef.current?.focus();
    } else {
      setSendError('Message could not be sent. Check your connection and try again.');
    }
  };

  return (
    <section className="chat-panel" aria-label="Live chat">
      <header className="chat-panel-header">
        <h2>Live chat</h2>
        <span>{messages.length} {messages.length === 1 ? 'message' : 'messages'}</span>
      </header>

      <div className="chat-messages" role="log" aria-live="polite" aria-relevant="additions">
        {messages.length === 0 ? (
          <p className="chat-empty">No messages yet. Start the conversation.</p>
        ) : (
          messages.map((message) => (
            <article
              key={message.id}
              className={`chat-message${message.senderName === localParticipantName ? ' chat-message-own' : ''}`}
            >
              <div className="chat-message-meta">
                <strong>
                  {message.senderName === localParticipantName ? 'You' : message.senderName}
                </strong>
                <time dateTime={new Date(message.timestamp).toISOString()}>
                  {new Date(message.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </time>
              </div>
              <p>{message.text}</p>
            </article>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-compose" onSubmit={handleSubmit}>
        {sendError && <p className="chat-send-error" role="alert">{sendError}</p>}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
          placeholder="Write a message..."
          maxLength={500}
          aria-label="Chat message"
        />
        <button type="submit" disabled={!inputValue.trim()} aria-label="Send message">
          Send
        </button>
      </form>
    </section>
  );
}
