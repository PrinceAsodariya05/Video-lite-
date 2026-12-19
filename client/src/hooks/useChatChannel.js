import { useState, useEffect, useCallback, useRef } from 'react';
import { RoomEvent } from 'livekit-client';

const CHAT_TOPIC = 'chat';

export function useChatChannel(room) {
  const [messages, setMessages] = useState([]);
  const messageIdRef = useRef(0);

  const generateId = useCallback(() => {
    messageIdRef.current += 1;
    return `msg_${Date.now()}_${messageIdRef.current}`;
  }, []);

  useEffect(() => {
    if (!room) return;

    const handleData = (payload, _participant, _kind, topic) => {
      if (topic !== CHAT_TOPIC) return;
      try {
        const data = JSON.parse(new TextDecoder().decode(payload));
        if (data.id && data.senderName && data.text && data.timestamp) {
          setMessages(prev => {
            if (prev.some(m => m.id === data.id)) return prev;
            return [...prev, data];
          });
        }
      } catch (err) {
        console.warn('Failed to parse chat message:', err);
      }
    };

    room.on(RoomEvent.DataReceived, handleData);

    return () => {
      room.off(RoomEvent.DataReceived, handleData);
    };
  }, [room]);

  const sendMessage = useCallback(async (text) => {
    if (!room || !text.trim()) return false;
    const trimmed = text.trim().slice(0, 500);
    if (!trimmed) return false;

    const message = {
      id: generateId(),
      senderName: room.localParticipant?.name || 'You',
      text: trimmed,
      timestamp: Date.now()
    };

    try {
      await room.localParticipant.publishData(
        new TextEncoder().encode(JSON.stringify(message)),
        { reliable: true, topic: CHAT_TOPIC }
      );
      setMessages(prev => [...prev, message]);
      return true;
    } catch (err) {
      console.error('Failed to send message:', err);
      return false;
    }
  }, [room, generateId]);

  return {
    messages,
    sendMessage
  };
}