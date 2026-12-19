import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Inbox, Mail, Reply, Send, Users } from 'lucide-react';
import { Alert } from './Alert';
import { Spinner } from './Spinner';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../lib/roles';
import { fetchDirectMessages, fetchDirectory, markDirectMessageRead, sendDirectMessage } from '../lib/schoolApi';
import { formatDateTime, getErrorMessage } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import type { DirectMessage, Profile } from '../types';
import { AdminEmpty, AdminField, AdminLoading } from '../admin/AdminUi';

type MailTab = 'inbox' | 'sent' | 'all';

export function MessagesCenter() {
  const { user } = useAuth();
  const [directory, setDirectory] = useState<Profile[]>([]);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [tab, setTab] = useState<MailTab>('inbox');
  const [openId, setOpenId] = useState<string | null>(null);
  const [recipientId, setRecipientId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!user) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [nextDirectory, nextMessages] = await Promise.all([
        fetchDirectory(),
        fetchDirectMessages(user.id),
      ]);
      setDirectory(nextDirectory.filter((profile) => profile.id !== user.id));
      setMessages(nextMessages);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['profiles', 'direct_messages'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 4500);
    return () => window.clearTimeout(timer);
  }, [success]);

  const inbox = useMemo(() => messages.filter((message) => message.recipient_id === user?.id), [messages, user?.id]);
  const sent = useMemo(() => messages.filter((message) => message.sender_id === user?.id), [messages, user?.id]);
  const unread = inbox.filter((message) => !message.is_read).length;
  const visible = tab === 'inbox' ? inbox : tab === 'sent' ? sent : messages;

  const openMessage = async (message: DirectMessage) => {
    setOpenId((current) => (current === message.id ? null : message.id));
    if (message.recipient_id === user?.id && !message.is_read) {
      try {
        await markDirectMessageRead(message.id);
        setMessages((current) =>
          current.map((item) => (item.id === message.id ? { ...item, is_read: true } : item)),
        );
      } catch (err) {
        setError(getErrorMessage(err));
      }
    }
  };

  const replyTo = (message: DirectMessage) => {
    setRecipientId(message.sender_id);
    setSubject(message.subject.startsWith('Re:') ? message.subject : `Re: ${message.subject}`);
    setBody('');
    window.setTimeout(() => document.getElementById('mail-body')?.focus(), 50);
  };

  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    setError(null);
    const recipient = directory.find((item) => item.id === recipientId);
    if (!recipient) return setError('Choose a recipient.');
    if (subject.trim().length < 2) return setError('Enter a message subject.');
    if (body.trim().length < 2) return setError('Enter a message.');
    setSending(true);
    try {
      await sendDirectMessage({
        senderId: user.id,
        senderName: user.fullName,
        senderRole: user.role,
        recipientId: recipient.id,
        recipientName: recipient.fullName,
        subject,
        body,
      });
      setSubject('');
      setBody('');
      setRecipientId('');
      setSuccess(`Message sent to ${recipient.fullName}.`);
      await load();
      setTab('sent');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (loading) return <AdminLoading label="Loading school mail…" />;

  return (
    <div className="mail-layout">
      {error && <Alert tone="error" title="Mail error">{error}</Alert>}
      {success && <Alert tone="success" onDismiss={() => setSuccess(null)}>{success}</Alert>}

      <section className="admin-card mail-compose">
        <div className="admin-card__head">
          <div>
            <h2>New Message</h2>
            <p>Send a private message to a staff member, teacher or student in the school directory.</p>
          </div>
        </div>
        <div className="admin-card__body">
          <form className="admin-form" onSubmit={handleSend} noValidate>
            <AdminField label="Recipient" htmlFor="mail-recipient">
              <select id="mail-recipient" value={recipientId} onChange={(event) => setRecipientId(event.target.value)} required>
                <option value="">Select a person</option>
                {directory.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.fullName} — {ROLE_LABELS[person.role]}
                  </option>
                ))}
              </select>
            </AdminField>
            <AdminField label="Subject" htmlFor="mail-subject">
              <input id="mail-subject" value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={160} required />
            </AdminField>
            <AdminField label="Message" htmlFor="mail-body">
              <textarea id="mail-body" rows={5} value={body} onChange={(event) => setBody(event.target.value)} maxLength={3000} required />
            </AdminField>
            <button type="submit" className="btn btn--gold btn--block" disabled={sending || directory.length === 0}>
              {sending ? <Spinner /> : <Send size={17} aria-hidden="true" />}
              {sending ? 'Sending…' : 'Send Message'}
            </button>
            {directory.length === 0 && <p className="admin-field__hint">No other people are in the directory yet.</p>}
          </form>
        </div>
      </section>

      <section className="admin-card mail-list-card">
        <div className="admin-card__head">
          <div>
            <h2>My Messages</h2>
            <p>{unread > 0 ? `${unread} unread message${unread === 1 ? '' : 's'} in your inbox.` : 'You have no unread messages.'}</p>
          </div>
          <div className="admin-card__actions">
            <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => void load()}>
              Refresh
            </button>
          </div>
        </div>
        <div className="admin-tabs mail-tabs" role="tablist" aria-label="Message folders">
          {([
            { id: 'inbox' as MailTab, label: `Inbox (${inbox.length})`, Icon: Inbox },
            { id: 'sent' as MailTab, label: `Sent (${sent.length})`, Icon: Send },
            { id: 'all' as MailTab, label: `All (${messages.length})`, Icon: Mail },
          ]).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`admin-tabs__tab ${tab === id ? 'is-active' : ''}`}
              onClick={() => setTab(id)}
            >
              <Icon size={15} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
        <div className="admin-card__body">
          {visible.length === 0 ? (
            <AdminEmpty
              icon={<Users size={28} />}
              title="No messages in this folder"
              text="Send a message with the form to start a conversation."
            />
          ) : (
            <ul className="mail-list">
              {visible.map((message) => {
                const isInbox = message.recipient_id === user?.id;
                const isOpen = openId === message.id;
                return (
                  <li key={message.id} className={`mail-item ${isInbox && !message.is_read ? 'is-unread' : ''}`}>
                    <button type="button" className="mail-item__summary" onClick={() => void openMessage(message)} aria-expanded={isOpen}>
                      <span className="mail-item__avatar" aria-hidden="true">
                        {message.sender_name.charAt(0)}
                      </span>
                      <span className="mail-item__text">
                        <strong>
                          {isInbox ? `From ${message.sender_name}` : `To ${message.recipient_name}`}
                          <em>{ROLE_LABELS[message.sender_role]}</em>
                        </strong>
                        <span className="mail-item__subject">{message.subject}</span>
                        <span className="mail-item__meta">{formatDateTime(message.created_at)}</span>
                      </span>
                      {isInbox && !message.is_read && <span className="mail-item__dot" aria-label="Unread" />}
                    </button>
                    {isOpen && (
                      <div className="mail-item__body">
                        <p>{message.body}</p>
                        <div className="mail-item__actions">
                          <button type="button" className="btn btn--outline-navy btn--sm" onClick={() => replyTo(message)}>
                            <Reply size={15} aria-hidden="true" />
                            Reply
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
