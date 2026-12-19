import { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Info, RotateCcw, Save } from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import { getErrorMessage } from '../lib/utils';
import type { SiteContent } from '../types';
import { AdminCard, AdminField, AdminPageHeader } from './AdminUi';

type Stats = SiteContent['stats'];

export function AdminStatisticsPage() {
  const { content, updateContent } = useSiteData();
  const [draft, setDraft] = useState<Stats>(content.stats);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const editedRef = useRef(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(content.stats), [draft, content.stats]);

  useEffect(() => {
    if (!editedRef.current) setDraft(content.stats);
  }, [content.stats]);

  const edit = (updater: (previous: Stats) => Stats) => {
    editedRef.current = true;
    setSaved(false);
    setError(null);
    setDraft(updater);
  };

  const updateItem = (index: number, patch: Partial<Stats['items'][number]>) => {
    edit((previous) => ({
      ...previous,
      items: previous.items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await updateContent({ ...content, stats: draft });
      editedRef.current = false;
      setSaved(true);
      window.setTimeout(() => setSaved(false), 5000);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    editedRef.current = false;
    setDraft(content.stats);
    setError(null);
    setSaved(false);
  };

  return (
    <>
      <AdminPageHeader
        title="Homepage Statistics"
        description="Edit the figures shown in the animated statistics band on the homepage."
        actions={
          <span className={dirty ? 'admin-status admin-status--dirty' : 'admin-status'}>
            {dirty ? 'Unsaved changes' : 'All changes saved'}
          </span>
        }
      />

      {error && (
        <Alert tone="error" title="Could not save statistics">
          {error}
        </Alert>
      )}
      {saved && (
        <Alert tone="success" title="Statistics updated">
          The homepage statistics now show your new figures.
        </Alert>
      )}

      <Alert tone="info" title="Use verified figures only">
        The current values are placeholders. Enter only figures that the school can confirm. The figures appear on the
        public homepage.
      </Alert>

      <div className="admin-stats-preview" aria-label="Homepage statistics preview">
        {draft.items.map((item) => (
          <div key={item.id} className="admin-stats-preview__item">
            <span className="admin-stats-preview__value">
              {item.value || '00'}
              {item.suffix}
            </span>
            <span className="admin-stats-preview__label">{item.label}</span>
          </div>
        ))}
      </div>

      <AdminCard title="Section Heading" description="The text above the statistics on the homepage.">
        <div className="admin-grid-2">
          <AdminField label="Eyebrow" htmlFor="stats-eyebrow">
            <input
              id="stats-eyebrow"
              value={draft.eyebrow}
              onChange={(event) => edit((previous) => ({ ...previous, eyebrow: event.target.value }))}
            />
          </AdminField>
          <AdminField label="Heading" htmlFor="stats-title">
            <input
              id="stats-title"
              value={draft.title}
              onChange={(event) => edit((previous) => ({ ...previous, title: event.target.value }))}
            />
          </AdminField>
          <AdminField label="Introduction" htmlFor="stats-intro" className="admin-field--full">
            <textarea
              id="stats-intro"
              rows={2}
              value={draft.intro}
              onChange={(event) => edit((previous) => ({ ...previous, intro: event.target.value }))}
            />
          </AdminField>
          <AdminField label="Footnote" htmlFor="stats-note" className="admin-field--full">
            <input
              id="stats-note"
              value={draft.note}
              onChange={(event) => edit((previous) => ({ ...previous, note: event.target.value }))}
            />
          </AdminField>
        </div>
      </AdminCard>

      <AdminCard title="Statistics Figures" description="Four figures shown in the animated band on the homepage.">
        <div className="admin-repeater">
          {draft.items.map((item, index) => (
            <div key={item.id} className="admin-repeater__item">
              <div className="admin-repeater__head">
                <span>
                  <BarChart3 size={15} aria-hidden="true" /> Figure {String(index + 1).padStart(2, '0')}
                </span>
              </div>
              <div className="admin-grid-2">
                <AdminField label="Label" htmlFor={`stat-label-${index}`}>
                  <input
                    id={`stat-label-${index}`}
                    value={item.label}
                    onChange={(event) => updateItem(index, { label: event.target.value })}
                  />
                </AdminField>
                <div className="admin-grid-2 admin-grid-2--tight">
                  <AdminField label="Value" hint="Numbers only, e.g. 15 or 500" htmlFor={`stat-value-${index}`}>
                    <input
                      id={`stat-value-${index}`}
                      inputMode="numeric"
                      value={item.value}
                      onChange={(event) => updateItem(index, { value: event.target.value.replace(/[^0-9]/g, '') })}
                    />
                  </AdminField>
                  <AdminField label="Suffix" hint="e.g. + or %" htmlFor={`stat-suffix-${index}`}>
                    <input
                      id={`stat-suffix-${index}`}
                      value={item.suffix}
                      onChange={(event) => updateItem(index, { suffix: event.target.value })}
                    />
                  </AdminField>
                </div>
                <AdminField
                  label="Small Note"
                  hint="Optional note under the label, for example 'Placeholder'."
                  htmlFor={`stat-note-${index}`}
                  className="admin-field--full"
                >
                  <input
                    id={`stat-note-${index}`}
                    value={item.note}
                    onChange={(event) => updateItem(index, { note: event.target.value })}
                  />
                </AdminField>
              </div>
            </div>
          ))}
        </div>
        <p className="admin-field__hint">
          <Info size={14} aria-hidden="true" /> When you enter verified figures, remember to update or remove the
          footnote and placeholder notes.
        </p>
      </AdminCard>

      <div className="admin-savebar">
        <div className="admin-savebar__status">
          {dirty ? (
            <>
              <Info size={16} aria-hidden="true" />
              <span>You have unsaved changes.</span>
            </>
          ) : (
            <span>All changes are saved.</span>
          )}
        </div>
        <div className="admin-savebar__actions">
          <button type="button" className="btn btn--outline-navy" onClick={handleReset} disabled={!dirty || saving}>
            <RotateCcw size={16} aria-hidden="true" />
            Discard Changes
          </button>
          <button type="button" className="btn btn--gold" onClick={() => void handleSave()} disabled={!dirty || saving}>
            {saving ? <Spinner /> : <Save size={16} aria-hidden="true" />}
            {saving ? 'Saving…' : 'Save Statistics'}
          </button>
        </div>
      </div>
    </>
  );
}
