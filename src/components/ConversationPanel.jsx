import { useCallback, useEffect, useState } from 'react';
import { getConversation, sendConversationMessage } from '../services/communicationService.js';

export default function ConversationPanel({ requestId, userId, personName, onClose }) {
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setMessages(await getConversation(requestId));
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const send = async (event) => {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError('');
    try {
      const message = await sendConversationMessage(requestId, trimmed);
      setMessages((items) => [...items, { ...message, senderId: userId }]);
      setBody('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="conversation" aria-label={`Private messages with ${personName}`}>
      <div className="row row--between">
        <strong>Private conversation with {personName}</strong>
        <button type="button" className="btn btn--quiet btn--sm" onClick={onClose}>Close</button>
      </div>
      <div className="conversation__messages" aria-live="polite">
        {loading ? <p className="muted small">Loading messages…</p> : null}
        {!loading && messages.length === 0 ? <p className="muted small">No messages yet. Send a note to start the conversation.</p> : null}
        {messages.map((message) => (
          <article className={`conversation__message${message.senderId === userId ? ' is-mine' : ''}`} key={message.id}>
            <strong>{message.senderId === userId ? 'You' : message.senderName || personName}</strong>
            <span>{message.body}</span>
            <time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time>
          </article>
        ))}
      </div>
      {error ? <p className="status status--warn" role="alert">{error}</p> : null}
      <form className="stack" onSubmit={send} style={{ '--gap': '8px' }}>
        <label className="field__label" htmlFor={`message-${requestId}`}>Message (up to 2,000 characters)</label>
        <textarea
          id={`message-${requestId}`}
          className="control"
          rows={2}
          maxLength={2000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
        <button className="btn btn--navy btn--sm" type="submit" disabled={!body.trim() || sending}>
          {sending ? 'Sending…' : 'Send private message'}
        </button>
      </form>
    </section>
  );
}
