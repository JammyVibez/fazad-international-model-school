import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eye, Mail, MailOpen, Reply, Search, Trash2, X } from 'lucide-react';
import { Alert } from '../components/Alert';
import { useSiteData } from '../context/DataContext';
import { deleteContactMessage, fetchContactMessages, updateMessageRead } from '../lib/api';
import { formatDateTime, getErrorMessage, phoneToTel } from '../lib/utils';import { useRealtimeTables } from '../lib/useRealtime';

import type { ContactMessage } from '../types';
import { AdminEmpty, AdminLoading, AdminPageHeader, ConfirmDialog } from './AdminUi';

type Filter = 'all' | 'unread' | 'read';

export function AdminMessagesPage() {
  const { refreshContent } = useSiteData();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
    setError(null);
    try {
      setMessages(await fetchContactMessages());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeTables(['contact_messages'], () => {
    void load(true);
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 5000);
    return () => window.clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    if (!selected) return;
    document.body.classList.add('no-scroll');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('no-scroll');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selected]);

  const counts = useMemo(
    () => ({
      all: messages.length,
      unread: messages.filter((message) => !message.is_read).length,
      read: messages.filter((message) => message.is_read).length,
    }),
    [messages],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return messages.filter((message) => {
      const matchesFilter =
        filter === 'all' || (filter === 'unread' ? !message.is_read : message.is_read);
      const matchesSearch =
        !query ||
        [message.name, message.email, message.subject, message.message].join(' ').toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [messages, search, filter]);

  const setReadState = async (message: ContactMessage, isRead: boolean) => {
    setError(null);
    try {
      await updateMessageRead(message.id, isRead);
      const updated = { ...message, is_read: isRead };
      setMessages((current) => current.map((item) => (item.id === message.id ? updated : item)));
      setSelected((current) => (current?.id === message.id ? updated : current));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openMessage = (message: ContactMessage) => {
    setSelected(message);
    if (!message.is_read) void setReadState(message, true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteContactMessage(deleteTarget.id);
      setMessages((current) => current.filter((item) => item.id !== deleteTarget.id));
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      setSuccess('Message deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Contact Messages"
        description="Read and respond to messages sent through the school website contact form."
        actions={
          <button
            type="button"
            className="btn btn--outline-navy btn--sm"
            onClick={() => {
              void load();
              void refreshContent();
            }}
          >
            Refresh Messages
          </button>
        }
      />

      {error && (
        <Alert tone="error" title="Something went wrong">
          {error}
        </Alert>
      )}
      {success && (
        <Alert tone="success" onDismiss={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <div className="admin-status-tabs" role="group" aria-label="Filter messages">
        {(['all', 'unread', 'read'] as Filter[]).map((item) => (
          <button
            key={item}
            type="button"
            className={`admin-status-tab ${filter === item ? 'is-active' : ''}`}
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
          >
            {item.charAt(0).toUpperCase() + item.slice(1)}
            <span>{counts[item]}</span>
          </button>
        ))}
      </div>

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search by name, email, subject or message…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search contact messages"
          />
        </div>
        <div className="admin-toolbar__filters">
          <span className="admin-toolbar__count">
            {filtered.length} of {messages.length} messages
          </span>
        </div>
      </div>

      {loading ? (
        <AdminLoading label="Loading messages…" />
      ) : messages.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Mail size={28} />}
            title="No messages yet"
            text="Messages sent through the Contact page will appear here for the school office to review."
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            icon={<Search size={28} />}
            title="No messages match your filters"
            text="Try a different search term or filter."
          />
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--messages">
              <thead>
                <tr>
                  <th>From</th>
                  <th>Subject & Message</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((message) => (
                  <tr key={message.id} className={message.is_read ? '' : 'is-unread'}>
                    <td>
                      <strong>{message.name}</strong>
                      <span>{message.email}</span>
                    </td>
                    <td>
                      <strong>{message.subject}</strong>
                      <span className="admin-message-preview">{message.message}</span>
                    </td>
                    <td>{formatDateTime(message.created_at)}</td>
                    <td>
                      <span className={`status-badge ${message.is_read ? 'status-badge--closed' : 'status-badge--new'}`}>
                        {message.is_read ? 'Read' : 'Unread'}
                      </span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => openMessage(message)}
                          aria-label={`Read message from ${message.name}`}
                          title="Read message"
                        >
                          <Eye size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => void setReadState(message, !message.is_read)}
                          aria-label={message.is_read ? `Mark message from ${message.name} as unread` : `Mark message from ${message.name} as read`}
                          title={message.is_read ? 'Mark as unread' : 'Mark as read'}
                        >
                          {message.is_read ? <Mail size={16} aria-hidden="true" /> : <MailOpen size={16} aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn admin-icon-btn--danger"
                          onClick={() => setDeleteTarget(message)}
                          aria-label={`Delete message from ${message.name}`}
                          title="Delete"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelected(null);
            }}
          >
            <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="message-modal-title">
              <div className="admin-modal__head">
                <div>
                  <p className="eyebrow">Contact Message</p>
                  <h2 id="message-modal-title">{selected.subject}</h2>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => setSelected(null)}
                  aria-label="Close message"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <div className="admin-modal__body">
                <div className="enquiry-detail-grid">
                  <div>
                    <span>From</span>
                    <strong>{selected.name}</strong>
                  </div>
                  <div>
                    <span>Received</span>
                    <strong>{formatDateTime(selected.created_at)}</strong>
                  </div>
                  <div>
                    <span>Email</span>
                    <strong>
                      <a href={`mailto:${selected.email}`}>{selected.email}</a>
                    </strong>
                  </div>
                  <div>
                    <span>Phone</span>
                    <strong>
                      {selected.phone ? (
                        <a href={`tel:${phoneToTel(selected.phone)}`}>{selected.phone}</a>
                      ) : (
                        'Not provided'
                      )}
                    </strong>
                  </div>
                </div>
                <div className="enquiry-notes">
                  <span>Message</span>
                  <p className="admin-message-full">{selected.message}</p>
                </div>
              </div>
              <div className="admin-modal__foot admin-modal__foot--between">
                <div className="admin-modal__foot-left">
                  <a href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`} className="btn btn--gold btn--sm">
                    <Reply size={15} aria-hidden="true" />
                    Reply by Email
                  </a>
                  <button
                    type="button"
                    className="btn btn--outline-navy btn--sm"
                    onClick={() => void setReadState(selected, !selected.is_read)}
                  >
                    {selected.is_read ? <Mail size={15} aria-hidden="true" /> : <MailOpen size={15} aria-hidden="true" />}
                    Mark as {selected.is_read ? 'Unread' : 'Read'}
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn--outline-navy btn--sm"
                  onClick={() => setDeleteTarget(selected)}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this message?"
        message={
          deleteTarget
            ? `The message from ${deleteTarget.name} (“${deleteTarget.subject}”) will be permanently deleted.`
            : ''
        }
        confirmLabel="Delete Message"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
