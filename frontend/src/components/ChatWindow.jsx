import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

export default function ChatWindow({ conversationId, currentUserId, onMessageSent }) {
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState('');
  const [loadedConversationId, setLoadedConversationId] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState({ conversationId: null, message: '' });
  const loading = loadedConversationId !== conversationId;
  const visibleError =
    error.conversationId === conversationId ? error.message : '';

  useEffect(() => {
    if (!conversationId) return;

    let active = true;

    Promise.all([
      apiFetch(`/api/conversations/${conversationId}/messages`),
      apiFetch(`/api/conversations/${conversationId}/read`, { method: 'POST' }).catch(
        () => null
      ),
    ])
      .then(([msgData]) => {
        if (active) {
          setMessages(msgData.messages ?? []);
          setError({ conversationId, message: '' });
        }
      })
      .catch((err) => {
        if (active) setError({ conversationId, message: err.message });
      })
      .finally(() => {
        if (active) setLoadedConversationId(conversationId);
      });

    return () => {
      active = false;
    };
  }, [conversationId]);

  async function handleSend(e) {
    e.preventDefault();
    const clean = content.trim();
    if (!clean || !conversationId) return;

    setSending(true);
    setError({ conversationId, message: '' });
    try {
      const { message } = await apiFetch(
        `/api/conversations/${conversationId}/messages`,
        {
          method: 'POST',
          body: { content: clean },
        }
      );
      setMessages((prev) => [...prev, message]);
      setContent('');
      onMessageSent?.();
    } catch (err) {
      setError({ conversationId, message: err.message });
    } finally {
      setSending(false);
    }
  }

  if (!conversationId) {
    return (
      <section className="chat-window empty">
        <p>Elegí una conversación o iniciá un chat nuevo.</p>
      </section>
    );
  }

  return (
    <section className="chat-window">
      <div className="messages-list">
        {loading ? (
          <p>Cargando mensajes...</p>
        ) : messages.length === 0 ? (
          <p>Todavía no hay mensajes. ¡Mandá el primero!</p>
        ) : (
          messages.map((msg) => {
            const mine = msg.senderId === currentUserId;
            return (
              <article key={msg.id} className={`message ${mine ? 'mine' : 'theirs'}`}>
                <header>
                  <strong>{msg.sender?.displayName || 'Usuario'}</strong>
                  <time>{new Date(msg.createdAt).toLocaleTimeString()}</time>
                </header>
                {msg.content && <p>{msg.content}</p>}
                {msg.imageUrl && <img src={msg.imageUrl} alt="adjunto" />}
              </article>
            );
          })
        )}
      </div>

      {visibleError && <p className="error-text">{visibleError}</p>}

      <form onSubmit={handleSend} className="message-form">
        <input
          type="text"
          placeholder="Escribí un mensaje..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          disabled={sending}
        />
        <button type="submit" disabled={sending || !content.trim()}>
          {sending ? 'Enviando...' : 'Enviar'}
        </button>
      </form>
    </section>
  );
}