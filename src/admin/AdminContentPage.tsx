import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Code2, Info, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';
import { useSiteData } from '../context/DataContext';
import { getErrorMessage } from '../lib/utils';
import type { SiteContent } from '../types';
import { AdminCard, AdminField, AdminPageHeader, AdminTabs, ImageField } from './AdminUi';

const TABS = [
  { id: 'branding', label: 'Branding' },
  { id: 'homepage', label: 'Homepage' },
  { id: 'why-levels', label: 'Why Us & Levels' },
  { id: 'management', label: 'Management' },
  { id: 'contact', label: 'Contact & Socials' },
  { id: 'admissions', label: 'Admissions Info' },
  { id: 'academics', label: 'Academics Page' },
  { id: 'about', label: 'About Page' },
  { id: 'banners', label: 'Page Banners' },
  { id: 'json', label: 'Advanced JSON' },
];

function toLines(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function toCommaList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function RepeaterItem({
  index,
  title,
  onRemove,
  children,
}: {
  index: number;
  title: string;
  onRemove?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="admin-repeater__item">
      <div className="admin-repeater__head">
        <span>
          {title} {String(index + 1).padStart(2, '0')}
        </span>
        {onRemove && (
          <button
            type="button"
            className="admin-icon-btn admin-icon-btn--danger"
            onClick={onRemove}
            aria-label={`Remove ${title} ${index + 1}`}
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="admin-grid-2">{children}</div>
    </div>
  );
}

export function AdminContentPage() {
  const { content, updateContent } = useSiteData();
  const [searchParams] = useSearchParams();
  const [draft, setDraft] = useState<SiteContent>(content);
  const [activeTab, setActiveTab] = useState(() => {
    const requested = searchParams.get('tab');
    return requested && TABS.some((tab) => tab.id === requested) ? requested : 'branding';
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [jsonApplied, setJsonApplied] = useState(false);
  const editedRef = useRef(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(content), [draft, content]);

  useEffect(() => {
    if (!editedRef.current) setDraft(content);
  }, [content]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  useEffect(() => {
    if (activeTab === 'json') {
      setJsonText(JSON.stringify(draft, null, 2));
      setJsonError(null);
      setJsonApplied(false);
    }
    // Only resync when the tab changes, so typing in the JSON editor is not overwritten.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const editDraft = (updater: (previous: SiteContent) => SiteContent) => {
    editedRef.current = true;
    setSaved(false);
    setError(null);
    setDraft(updater);
  };

  const updateSection = <K extends keyof SiteContent>(section: K, patch: Partial<SiteContent[K]>) => {
    editDraft((previous) => ({
      ...previous,
      [section]: { ...previous[section], ...patch },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const result = await updateContent(draft);
      editedRef.current = false;
      setDraft(result);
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
    setDraft(content);
    setError(null);
    setSaved(false);
  };

  const applyJson = () => {
    try {
      const parsed = JSON.parse(jsonText) as SiteContent;
      if (!parsed || typeof parsed !== 'object' || !parsed.school || !parsed.hero || !parsed.contact) {
        throw new Error('The JSON must contain the full website content object.');
      }
      editDraft(() => parsed);
      setJsonError(null);
      setJsonApplied(true);
    } catch (err) {
      setJsonError(getErrorMessage(err));
      setJsonApplied(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Website Content"
        description="Update the words, images and school information shown across the public website."
        actions={
          <div className="admin-page-header__status">
            <span className={dirty ? 'admin-status admin-status--dirty' : 'admin-status'}>
              {dirty ? 'Unsaved changes' : 'All changes saved'}
            </span>
          </div>
        }
      />

      {error && (
        <Alert tone="error" title="Could not save changes">
          {error}
        </Alert>
      )}
      {saved && (
        <Alert tone="success" title="Changes saved">
          Your website content has been updated and is now live.
        </Alert>
      )}

      <AdminTabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      <div className="admin-tab-panel" role="tabpanel">
        {activeTab === 'branding' && (
          <>
            <AdminCard title="School Identity" description="The name, motto and description used across the website.">
              <div className="admin-grid-2">
                <AdminField label="School Name" htmlFor="school-name">
                  <input
                    id="school-name"
                    value={draft.school.name}
                    onChange={(event) => updateSection('school', { name: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Short Name" htmlFor="school-short-name">
                  <input
                    id="school-short-name"
                    value={draft.school.shortName}
                    onChange={(event) => updateSection('school', { shortName: event.target.value })}
                  />
                </AdminField>
                <AdminField label="School Motto" htmlFor="school-motto">
                  <input
                    id="school-motto"
                    value={draft.school.motto}
                    onChange={(event) => updateSection('school', { motto: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Tagline" htmlFor="school-tagline">
                  <input
                    id="school-tagline"
                    value={draft.school.tagline}
                    onChange={(event) => updateSection('school', { tagline: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Location Line (top bar)" htmlFor="school-location" className="admin-field--full">
                  <input
                    id="school-location"
                    value={draft.school.locationLine}
                    onChange={(event) => updateSection('school', { locationLine: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Footer Description" htmlFor="school-footer-desc" className="admin-field--full">
                  <textarea
                    id="school-footer-desc"
                    rows={3}
                    value={draft.school.footerDescription}
                    onChange={(event) => updateSection('school', { footerDescription: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Copyright Text" htmlFor="school-copyright" className="admin-field--full">
                  <input
                    id="school-copyright"
                    value={draft.footer.copyright}
                    onChange={(event) => updateSection('footer', { copyright: event.target.value })}
                  />
                </AdminField>
              </div>
            </AdminCard>

            <AdminCard title="School Logo" description="This logo appears in the header, footer, admin console and browser tab.">
              <ImageField
                label="Logo Image"
                value={draft.school.logoUrl}
                onChange={(url) => updateSection('school', { logoUrl: url })}
                folder="branding"
                maxWidth={700}
                help="Upload a portrait or square PNG with a transparent or white background. The supplied school logo is used by default. If the image fails to load, the site falls back to /logo.png."
              />
            </AdminCard>
          </>
        )}

        {activeTab === 'homepage' && (
          <>
            <AdminCard title="Hero Section" description="The first message visitors see on the homepage.">
              <div className="admin-grid-2">
                <AdminField label="Eyebrow Text" htmlFor="hero-eyebrow">
                  <input
                    id="hero-eyebrow"
                    value={draft.hero.eyebrow}
                    onChange={(event) => updateSection('hero', { eyebrow: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Image Caption" htmlFor="hero-caption">
                  <input
                    id="hero-caption"
                    value={draft.hero.imageCaption}
                    onChange={(event) => updateSection('hero', { imageCaption: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Headline — Line 1" htmlFor="hero-line1">
                  <input
                    id="hero-line1"
                    value={draft.hero.titleLine1}
                    onChange={(event) => updateSection('hero', { titleLine1: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Headline — Line 2" htmlFor="hero-line2">
                  <input
                    id="hero-line2"
                    value={draft.hero.titleLine2}
                    onChange={(event) => updateSection('hero', { titleLine2: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Supporting Text" htmlFor="hero-description" className="admin-field--full">
                  <textarea
                    id="hero-description"
                    rows={3}
                    value={draft.hero.description}
                    onChange={(event) => updateSection('hero', { description: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Primary Button Label" htmlFor="hero-primary">
                  <input
                    id="hero-primary"
                    value={draft.hero.primaryCta}
                    onChange={(event) => updateSection('hero', { primaryCta: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Secondary Button Label" htmlFor="hero-secondary">
                  <input
                    id="hero-secondary"
                    value={draft.hero.secondaryCta}
                    onChange={(event) => updateSection('hero', { secondaryCta: event.target.value })}
                  />
                </AdminField>
                <AdminField
                  label="Hero Highlights"
                  hint="One short highlight per line. These appear below the hero buttons."
                  htmlFor="hero-highlights"
                  className="admin-field--full"
                >
                  <textarea
                    id="hero-highlights"
                    rows={3}
                    value={draft.hero.highlights.join('\n')}
                    onChange={(event) => updateSection('hero', { highlights: toLines(event.target.value) })}
                  />
                </AdminField>
              </div>
              <ImageField
                label="Hero Background Image"
                value={draft.hero.image}
                onChange={(url) => updateSection('hero', { image: url })}
                folder="homepage"
                help="Use a wide landscape photograph. The left side should have space for the headline."
              />
            </AdminCard>

            <AdminCard title="Welcome Section" description="The introduction to the school on the homepage.">
              <div className="admin-grid-2">
                <AdminField label="Eyebrow Text" htmlFor="welcome-eyebrow">
                  <input
                    id="welcome-eyebrow"
                    value={draft.welcome.eyebrow}
                    onChange={(event) => updateSection('welcome', { eyebrow: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Heading" htmlFor="welcome-title">
                  <input
                    id="welcome-title"
                    value={draft.welcome.title}
                    onChange={(event) => updateSection('welcome', { title: event.target.value })}
                  />
                </AdminField>
                <AdminField
                  label="Paragraphs"
                  hint="One paragraph per line."
                  htmlFor="welcome-paragraphs"
                  className="admin-field--full"
                >
                  <textarea
                    id="welcome-paragraphs"
                    rows={6}
                    value={draft.welcome.paragraphs.join('\n')}
                    onChange={(event) => updateSection('welcome', { paragraphs: toLines(event.target.value) })}
                  />
                </AdminField>
                <AdminField label="Badge Title" htmlFor="welcome-badge-title">
                  <input
                    id="welcome-badge-title"
                    value={draft.welcome.badgeTitle}
                    onChange={(event) => updateSection('welcome', { badgeTitle: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Badge Text" htmlFor="welcome-badge-text">
                  <input
                    id="welcome-badge-text"
                    value={draft.welcome.badgeText}
                    onChange={(event) => updateSection('welcome', { badgeText: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Signature Name" htmlFor="welcome-signature-name">
                  <input
                    id="welcome-signature-name"
                    value={draft.welcome.signatureName}
                    onChange={(event) => updateSection('welcome', { signatureName: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Signature Role" htmlFor="welcome-signature-role">
                  <input
                    id="welcome-signature-role"
                    value={draft.welcome.signatureRole}
                    onChange={(event) => updateSection('welcome', { signatureRole: event.target.value })}
                  />
                </AdminField>
              </div>
              <div className="admin-grid-2">
                <ImageField
                  label="Main Welcome Image"
                  value={draft.welcome.imageMain}
                  onChange={(url) => updateSection('welcome', { imageMain: url })}
                  folder="homepage"
                />
                <ImageField
                  label="Overlapping Secondary Image"
                  value={draft.welcome.imageSecondary}
                  onChange={(url) => updateSection('welcome', { imageSecondary: url })}
                  folder="homepage"
                />
              </div>
            </AdminCard>

            <AdminCard title="Section Introductions" description="Headings for the gallery preview and news sections.">
              <div className="admin-grid-2">
                <AdminField label="Gallery Preview Eyebrow" htmlFor="gallery-preview-eyebrow">
                  <input
                    id="gallery-preview-eyebrow"
                    value={draft.galleryPreview.eyebrow}
                    onChange={(event) => updateSection('galleryPreview', { eyebrow: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Gallery Preview Title" htmlFor="gallery-preview-title">
                  <input
                    id="gallery-preview-title"
                    value={draft.galleryPreview.title}
                    onChange={(event) => updateSection('galleryPreview', { title: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Gallery Preview Intro" htmlFor="gallery-preview-intro" className="admin-field--full">
                  <textarea
                    id="gallery-preview-intro"
                    rows={2}
                    value={draft.galleryPreview.intro}
                    onChange={(event) => updateSection('galleryPreview', { intro: event.target.value })}
                  />
                </AdminField>
                <AdminField label="News Eyebrow" htmlFor="news-eyebrow">
                  <input
                    id="news-eyebrow"
                    value={draft.news.eyebrow}
                    onChange={(event) => updateSection('news', { eyebrow: event.target.value })}
                  />
                </AdminField>
                <AdminField label="News Title" htmlFor="news-title">
                  <input
                    id="news-title"
                    value={draft.news.title}
                    onChange={(event) => updateSection('news', { title: event.target.value })}
                  />
                </AdminField>
                <AdminField label="News Intro" htmlFor="news-intro" className="admin-field--full">
                  <textarea
                    id="news-intro"
                    rows={2}
                    value={draft.news.intro}
                    onChange={(event) => updateSection('news', { intro: event.target.value })}
                  />
                </AdminField>
              </div>
            </AdminCard>

            <AdminCard title="Call to Action Band" description="The invitation shown near the bottom of most pages.">
              <div className="admin-grid-2">
                <AdminField label="Eyebrow" htmlFor="cta-eyebrow">
                  <input
                    id="cta-eyebrow"
                    value={draft.cta.eyebrow}
                    onChange={(event) => updateSection('cta', { eyebrow: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Button Label" htmlFor="cta-button">
                  <input
                    id="cta-button"
                    value={draft.cta.buttonLabel}
                    onChange={(event) => updateSection('cta', { buttonLabel: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Heading" htmlFor="cta-title" className="admin-field--full">
                  <input
                    id="cta-title"
                    value={draft.cta.title}
                    onChange={(event) => updateSection('cta', { title: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Description" htmlFor="cta-description" className="admin-field--full">
                  <textarea
                    id="cta-description"
                    rows={3}
                    value={draft.cta.description}
                    onChange={(event) => updateSection('cta', { description: event.target.value })}
                  />
                </AdminField>
              </div>
              <ImageField
                label="Call to Action Background Image"
                value={draft.cta.image}
                onChange={(url) => updateSection('cta', { image: url })}
                folder="homepage"
              />
            </AdminCard>
          </>
        )}

        {activeTab === 'why-levels' && (
          <>
            <AdminCard title="Why Choose Us" description="Reasons families choose the school. These appear as cards on the homepage.">
              <div className="admin-grid-2">
                <AdminField label="Eyebrow" htmlFor="why-eyebrow">
                  <input
                    id="why-eyebrow"
                    value={draft.why.eyebrow}
                    onChange={(event) => updateSection('why', { eyebrow: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Heading" htmlFor="why-title">
                  <input
                    id="why-title"
                    value={draft.why.title}
                    onChange={(event) => updateSection('why', { title: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Introduction" htmlFor="why-intro" className="admin-field--full">
                  <textarea
                    id="why-intro"
                    rows={2}
                    value={draft.why.intro}
                    onChange={(event) => updateSection('why', { intro: event.target.value })}
                  />
                </AdminField>
              </div>
              <div className="admin-repeater">
                {draft.why.items.map((item, index) => (
                  <RepeaterItem
                    key={index}
                    index={index}
                    title="Reason"
                    onRemove={
                      draft.why.items.length > 1
                        ? () =>
                            updateSection('why', {
                              items: draft.why.items.filter((_, itemIndex) => itemIndex !== index),
                            })
                        : undefined
                    }
                  >
                    <AdminField label="Title" htmlFor={`why-item-title-${index}`}>
                      <input
                        id={`why-item-title-${index}`}
                        value={item.title}
                        onChange={(event) =>
                          updateSection('why', {
                            items: draft.why.items.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, title: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                    <AdminField label="Description" htmlFor={`why-item-desc-${index}`}>
                      <textarea
                        id={`why-item-desc-${index}`}
                        rows={3}
                        value={item.description}
                        onChange={(event) =>
                          updateSection('why', {
                            items: draft.why.items.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, description: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                  </RepeaterItem>
                ))}
              </div>
              <button
                type="button"
                className="btn btn--outline-navy btn--sm"
                onClick={() =>
                  updateSection('why', {
                    items: [...draft.why.items, { title: 'New reason', description: '' }],
                  })
                }
              >
                <Plus size={15} aria-hidden="true" />
                Add Reason
              </button>
            </AdminCard>

            <AdminCard title="Academic Levels" description="The four level cards shown on the homepage and linked from admissions.">
              <div className="admin-grid-2">
                <AdminField label="Eyebrow" htmlFor="levels-eyebrow">
                  <input
                    id="levels-eyebrow"
                    value={draft.levels.eyebrow}
                    onChange={(event) => updateSection('levels', { eyebrow: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Heading" htmlFor="levels-title">
                  <input
                    id="levels-title"
                    value={draft.levels.title}
                    onChange={(event) => updateSection('levels', { title: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Introduction" htmlFor="levels-intro" className="admin-field--full">
                  <textarea
                    id="levels-intro"
                    rows={2}
                    value={draft.levels.intro}
                    onChange={(event) => updateSection('levels', { intro: event.target.value })}
                  />
                </AdminField>
              </div>
              <div className="admin-repeater">
                {draft.levels.items.map((level, index) => (
                  <RepeaterItem key={index} index={index} title="Level">
                    <AdminField label="Level Name" htmlFor={`level-name-${index}`}>
                      <input
                        id={`level-name-${index}`}
                        value={level.name}
                        onChange={(event) =>
                          updateSection('levels', {
                            items: draft.levels.items.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, name: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                    <AdminField label="Tag / Age Range" htmlFor={`level-tag-${index}`}>
                      <input
                        id={`level-tag-${index}`}
                        value={level.tag}
                        onChange={(event) =>
                          updateSection('levels', {
                            items: draft.levels.items.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, tag: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                    <AdminField label="Short Description" htmlFor={`level-desc-${index}`} className="admin-field--full">
                      <textarea
                        id={`level-desc-${index}`}
                        rows={2}
                        value={level.description}
                        onChange={(event) =>
                          updateSection('levels', {
                            items: draft.levels.items.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, description: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                    <AdminField label="Learn More Link" htmlFor={`level-link-${index}`} className="admin-field--full">
                      <input
                        id={`level-link-${index}`}
                        value={level.link}
                        onChange={(event) =>
                          updateSection('levels', {
                            items: draft.levels.items.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, link: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                    <div className="admin-field--full">
                      <ImageField
                        label="Level Photograph"
                        value={level.image}
                        onChange={(url) =>
                          updateSection('levels', {
                            items: draft.levels.items.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, image: url } : entry,
                            ),
                          })
                        }
                        folder="academics"
                      />
                    </div>
                  </RepeaterItem>
                ))}
              </div>
            </AdminCard>
          </>
        )}

        {activeTab === 'management' && (
          <AdminCard title="Message from the School Management" description="Shown on the homepage and About Us page.">
            <div className="admin-grid-2">
              <AdminField label="Eyebrow" htmlFor="mgmt-eyebrow">
                <input
                  id="mgmt-eyebrow"
                  value={draft.management.eyebrow}
                  onChange={(event) => updateSection('management', { eyebrow: event.target.value })}
                />
              </AdminField>
              <AdminField label="Heading" htmlFor="mgmt-title">
                <input
                  id="mgmt-title"
                  value={draft.management.title}
                  onChange={(event) => updateSection('management', { title: event.target.value })}
                />
              </AdminField>
              <AdminField label="Pull Quote" htmlFor="mgmt-quote" className="admin-field--full">
                <textarea
                  id="mgmt-quote"
                  rows={2}
                  value={draft.management.quote}
                  onChange={(event) => updateSection('management', { quote: event.target.value })}
                />
              </AdminField>
              <AdminField
                label="Message Paragraphs"
                hint="One paragraph per line."
                htmlFor="mgmt-paragraphs"
                className="admin-field--full"
              >
                <textarea
                  id="mgmt-paragraphs"
                  rows={7}
                  value={draft.management.paragraphs.join('\n')}
                  onChange={(event) => updateSection('management', { paragraphs: toLines(event.target.value) })}
                />
              </AdminField>
              <AdminField label="Name / Signature" htmlFor="mgmt-name">
                <input
                  id="mgmt-name"
                  value={draft.management.name}
                  onChange={(event) => updateSection('management', { name: event.target.value })}
                />
              </AdminField>
              <AdminField label="Role / Title" htmlFor="mgmt-role">
                <input
                  id="mgmt-role"
                  value={draft.management.role}
                  onChange={(event) => updateSection('management', { role: event.target.value })}
                />
              </AdminField>
              <AdminField label="Photo Caption" htmlFor="mgmt-photo-note" className="admin-field--full">
                <input
                  id="mgmt-photo-note"
                  value={draft.management.photoNote}
                  onChange={(event) => updateSection('management', { photoNote: event.target.value })}
                />
              </AdminField>
            </div>
            <ImageField
              label="Management Photograph"
              value={draft.management.photo}
              onChange={(url) => updateSection('management', { photo: url })}
              folder="management"
              maxWidth={1000}
              help="Use a portrait photograph. The current image is a labelled placeholder until an official photograph is supplied."
            />
          </AdminCard>
        )}

        {activeTab === 'contact' && (
          <>
            <AdminCard title="Contact Information" description="Used in the header, footer, contact page and WhatsApp button.">
              <div className="admin-grid-2">
                <AdminField label="Full Address" htmlFor="contact-address" className="admin-field--full">
                  <textarea
                    id="contact-address"
                    rows={2}
                    value={draft.contact.address}
                    onChange={(event) => updateSection('contact', { address: event.target.value })}
                  />
                </AdminField>
                <AdminField
                  label="Address Lines (footer)"
                  hint="One line per row."
                  htmlFor="contact-address-lines"
                  className="admin-field--full"
                >
                  <textarea
                    id="contact-address-lines"
                    rows={3}
                    value={draft.contact.addressLines.join('\n')}
                    onChange={(event) => updateSection('contact', { addressLines: toLines(event.target.value) })}
                  />
                </AdminField>
                {[0, 1, 2].map((index) => (
                  <AdminField key={index} label={`Telephone Number ${index + 1}`} htmlFor={`contact-phone-${index}`}>
                    <input
                      id={`contact-phone-${index}`}
                      value={draft.contact.phones[index] ?? ''}
                      onChange={(event) => {
                        const phones = [...draft.contact.phones];
                        phones[index] = event.target.value;
                        updateSection('contact', { phones });
                      }}
                    />
                  </AdminField>
                ))}
                <AdminField
                  label="WhatsApp Number"
                  hint="Digits only, with country code. Example: 2348086511682"
                  htmlFor="contact-whatsapp"
                >
                  <input
                    id="contact-whatsapp"
                    value={draft.contact.whatsapp}
                    onChange={(event) => updateSection('contact', { whatsapp: event.target.value })}
                  />
                </AdminField>
                <AdminField
                  label="Google Maps Search Query"
                  hint="Used for the embedded map and the 'Open in Google Maps' link."
                  htmlFor="contact-map-query"
                >
                  <input
                    id="contact-map-query"
                    value={draft.contact.mapQuery}
                    onChange={(event) => updateSection('contact', { mapQuery: event.target.value })}
                  />
                </AdminField>
              </div>
            </AdminCard>

            <AdminCard title="Opening Hours" description="Shown on the contact page and in the footer.">
              <div className="admin-repeater">
                {draft.contact.hours.map((hour, index) => (
                  <RepeaterItem
                    key={index}
                    index={index}
                    title="Hours"
                    onRemove={
                      draft.contact.hours.length > 1
                        ? () =>
                            updateSection('contact', {
                              hours: draft.contact.hours.filter((_, itemIndex) => itemIndex !== index),
                            })
                        : undefined
                    }
                  >
                    <AdminField label="Day(s)" htmlFor={`hours-day-${index}`}>
                      <input
                        id={`hours-day-${index}`}
                        value={hour.day}
                        onChange={(event) =>
                          updateSection('contact', {
                            hours: draft.contact.hours.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, day: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                    <AdminField label="Time" htmlFor={`hours-time-${index}`}>
                      <input
                        id={`hours-time-${index}`}
                        value={hour.time}
                        onChange={(event) =>
                          updateSection('contact', {
                            hours: draft.contact.hours.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, time: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                  </RepeaterItem>
                ))}
              </div>
              <button
                type="button"
                className="btn btn--outline-navy btn--sm"
                onClick={() =>
                  updateSection('contact', {
                    hours: [...draft.contact.hours, { day: 'New day', time: '' }],
                  })
                }
              >
                <Plus size={15} aria-hidden="true" />
                Add Hours Row
              </button>
            </AdminCard>

            <AdminCard title="Social Media Links" description="Leave a field blank to show a placeholder icon instead of a link.">
              <div className="admin-grid-2">
                {(['facebook', 'instagram', 'x', 'youtube'] as const).map((network) => (
                  <AdminField key={network} label={network === 'x' ? 'X (Twitter) URL' : `${network[0].toUpperCase()}${network.slice(1)} URL`} htmlFor={`social-${network}`}>
                    <input
                      id={`social-${network}`}
                      type="url"
                      placeholder="https://"
                      value={draft.contact.socials[network]}
                      onChange={(event) =>
                        updateSection('contact', {
                          socials: { ...draft.contact.socials, [network]: event.target.value },
                        })
                      }
                    />
                  </AdminField>
                ))}
              </div>
            </AdminCard>
          </>
        )}

        {activeTab === 'admissions' && (
          <>
            <AdminCard title="Admissions Overview" description="The status message and introduction on the Admissions page.">
              <div className="admin-grid-2">
                <AdminField label="Admissions Status Message" htmlFor="admissions-status" className="admin-field--full">
                  <input
                    id="admissions-status"
                    value={draft.admissions.statusText}
                    onChange={(event) => updateSection('admissions', { statusText: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Introduction" htmlFor="admissions-intro" className="admin-field--full">
                  <textarea
                    id="admissions-intro"
                    rows={4}
                    value={draft.admissions.intro}
                    onChange={(event) => updateSection('admissions', { intro: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Form Note" htmlFor="admissions-form-note" className="admin-field--full">
                  <textarea
                    id="admissions-form-note"
                    rows={2}
                    value={draft.admissions.formNote}
                    onChange={(event) => updateSection('admissions', { formNote: event.target.value })}
                  />
                </AdminField>
              </div>
            </AdminCard>

            <AdminCard title="Admission Requirements" description="One requirement per line.">
              <AdminField label="Requirements" htmlFor="admissions-requirements">
                <textarea
                  id="admissions-requirements"
                  rows={6}
                  value={draft.admissions.requirements.join('\n')}
                  onChange={(event) => updateSection('admissions', { requirements: toLines(event.target.value) })}
                />
              </AdminField>
            </AdminCard>

            <AdminCard title="Admission Process" description="The steps shown on the Admissions page.">
              <div className="admin-repeater">
                {draft.admissions.process.map((step, index) => (
                  <RepeaterItem
                    key={index}
                    index={index}
                    title="Step"
                    onRemove={
                      draft.admissions.process.length > 1
                        ? () =>
                            updateSection('admissions', {
                              process: draft.admissions.process.filter((_, itemIndex) => itemIndex !== index),
                            })
                        : undefined
                    }
                  >
                    <AdminField label="Step Title" htmlFor={`process-title-${index}`} className="admin-field--full">
                      <input
                        id={`process-title-${index}`}
                        value={step.title}
                        onChange={(event) =>
                          updateSection('admissions', {
                            process: draft.admissions.process.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, title: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                    <AdminField label="Description" htmlFor={`process-desc-${index}`} className="admin-field--full">
                      <textarea
                        id={`process-desc-${index}`}
                        rows={2}
                        value={step.description}
                        onChange={(event) =>
                          updateSection('admissions', {
                            process: draft.admissions.process.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, description: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                  </RepeaterItem>
                ))}
              </div>
              <button
                type="button"
                className="btn btn--outline-navy btn--sm"
                onClick={() =>
                  updateSection('admissions', {
                    process: [...draft.admissions.process, { title: 'New step', description: '' }],
                  })
                }
              >
                <Plus size={15} aria-hidden="true" />
                Add Step
              </button>
            </AdminCard>

            <AdminCard title="Available Classes" description="These options appear in the 'Class Applying For' dropdown. One class per line.">
              <AdminField label="Classes" htmlFor="admissions-classes">
                <textarea
                  id="admissions-classes"
                  rows={8}
                  value={draft.admissions.classes.join('\n')}
                  onChange={(event) => updateSection('admissions', { classes: toLines(event.target.value) })}
                />
              </AdminField>
            </AdminCard>

            <AdminCard title="Frequently Asked Questions" description="Shown in the FAQ accordion on the Admissions page.">
              <div className="admin-repeater">
                {draft.admissions.faqs.map((faq, index) => (
                  <RepeaterItem
                    key={index}
                    index={index}
                    title="FAQ"
                    onRemove={
                      draft.admissions.faqs.length > 1
                        ? () =>
                            updateSection('admissions', {
                              faqs: draft.admissions.faqs.filter((_, itemIndex) => itemIndex !== index),
                            })
                        : undefined
                    }
                  >
                    <AdminField label="Question" htmlFor={`faq-question-${index}`} className="admin-field--full">
                      <input
                        id={`faq-question-${index}`}
                        value={faq.question}
                        onChange={(event) =>
                          updateSection('admissions', {
                            faqs: draft.admissions.faqs.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, question: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                    <AdminField label="Answer" htmlFor={`faq-answer-${index}`} className="admin-field--full">
                      <textarea
                        id={`faq-answer-${index}`}
                        rows={3}
                        value={faq.answer}
                        onChange={(event) =>
                          updateSection('admissions', {
                            faqs: draft.admissions.faqs.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, answer: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                  </RepeaterItem>
                ))}
              </div>
              <button
                type="button"
                className="btn btn--outline-navy btn--sm"
                onClick={() =>
                  updateSection('admissions', {
                    faqs: [...draft.admissions.faqs, { question: 'New question', answer: '' }],
                  })
                }
              >
                <Plus size={15} aria-hidden="true" />
                Add FAQ
              </button>
            </AdminCard>
          </>
        )}

        {activeTab === 'academics' && (
          <>
            <AdminCard title="Academics Introduction" description="The introduction and teaching philosophy on the Academics page.">
              <div className="admin-grid-2">
                <AdminField label="Introduction" htmlFor="academics-intro" className="admin-field--full">
                  <textarea
                    id="academics-intro"
                    rows={3}
                    value={draft.academics.intro}
                    onChange={(event) => updateSection('academics', { intro: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Teaching Philosophy" htmlFor="academics-philosophy" className="admin-field--full">
                  <textarea
                    id="academics-philosophy"
                    rows={3}
                    value={draft.academics.philosophy}
                    onChange={(event) => updateSection('academics', { philosophy: event.target.value })}
                  />
                </AdminField>
              </div>
            </AdminCard>

            {draft.academics.details.map((detail, index) => (
              <AdminCard key={detail.id} title={`${detail.name} — ${detail.ageRange}`} description="Detailed programme information shown on the Academics page.">
                <div className="admin-grid-2">
                  <AdminField label="Level Name" htmlFor={`academic-name-${index}`}>
                    <input
                      id={`academic-name-${index}`}
                      value={detail.name}
                      onChange={(event) =>
                        updateSection('academics', {
                          details: draft.academics.details.map((entry, itemIndex) =>
                            itemIndex === index ? { ...entry, name: event.target.value } : entry,
                          ),
                        })
                      }
                    />
                  </AdminField>
                  <AdminField label="Age Range" htmlFor={`academic-age-${index}`}>
                    <input
                      id={`academic-age-${index}`}
                      value={detail.ageRange}
                      onChange={(event) =>
                        updateSection('academics', {
                          details: draft.academics.details.map((entry, itemIndex) =>
                            itemIndex === index ? { ...entry, ageRange: event.target.value } : entry,
                          ),
                        })
                      }
                    />
                  </AdminField>
                  <AdminField label="Overview" htmlFor={`academic-overview-${index}`} className="admin-field--full">
                    <textarea
                      id={`academic-overview-${index}`}
                      rows={3}
                      value={detail.overview}
                      onChange={(event) =>
                        updateSection('academics', {
                          details: draft.academics.details.map((entry, itemIndex) =>
                            itemIndex === index ? { ...entry, overview: event.target.value } : entry,
                          ),
                        })
                      }
                    />
                  </AdminField>
                  <AdminField label="Learning Approach" htmlFor={`academic-approach-${index}`} className="admin-field--full">
                    <textarea
                      id={`academic-approach-${index}`}
                      rows={3}
                      value={detail.approach}
                      onChange={(event) =>
                        updateSection('academics', {
                          details: draft.academics.details.map((entry, itemIndex) =>
                            itemIndex === index ? { ...entry, approach: event.target.value } : entry,
                          ),
                        })
                      }
                    />
                  </AdminField>
                  <AdminField label="Educational Objectives" hint="One objective per line." htmlFor={`academic-objectives-${index}`}>
                    <textarea
                      id={`academic-objectives-${index}`}
                      rows={5}
                      value={detail.objectives.join('\n')}
                      onChange={(event) =>
                        updateSection('academics', {
                          details: draft.academics.details.map((entry, itemIndex) =>
                            itemIndex === index ? { ...entry, objectives: toLines(event.target.value) } : entry,
                          ),
                        })
                      }
                    />
                  </AdminField>
                  <AdminField label="Developmental Benefits" hint="One benefit per line." htmlFor={`academic-benefits-${index}`}>
                    <textarea
                      id={`academic-benefits-${index}`}
                      rows={5}
                      value={detail.benefits.join('\n')}
                      onChange={(event) =>
                        updateSection('academics', {
                          details: draft.academics.details.map((entry, itemIndex) =>
                            itemIndex === index ? { ...entry, benefits: toLines(event.target.value) } : entry,
                          ),
                        })
                      }
                    />
                  </AdminField>
                  <AdminField
                    label="Subjects & Activities"
                    hint="Separate each subject with a comma."
                    htmlFor={`academic-subjects-${index}`}
                    className="admin-field--full"
                  >
                    <textarea
                      id={`academic-subjects-${index}`}
                      rows={3}
                      value={detail.subjects.join(', ')}
                      onChange={(event) =>
                        updateSection('academics', {
                          details: draft.academics.details.map((entry, itemIndex) =>
                            itemIndex === index ? { ...entry, subjects: toCommaList(event.target.value) } : entry,
                          ),
                        })
                      }
                    />
                  </AdminField>
                  <div className="admin-field--full">
                    <ImageField
                      label="Level Photograph"
                      value={detail.image}
                      onChange={(url) =>
                        updateSection('academics', {
                          details: draft.academics.details.map((entry, itemIndex) =>
                            itemIndex === index ? { ...entry, image: url } : entry,
                          ),
                        })
                      }
                      folder="academics"
                    />
                  </div>
                </div>
              </AdminCard>
            ))}
          </>
        )}

        {activeTab === 'about' && (
          <>
            <AdminCard title="About Us Introduction" description="The opening section of the About Us page.">
              <div className="admin-grid-2">
                <AdminField label="Heading" htmlFor="about-intro-title" className="admin-field--full">
                  <input
                    id="about-intro-title"
                    value={draft.about.introTitle}
                    onChange={(event) => updateSection('about', { introTitle: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Paragraphs" hint="One paragraph per line." htmlFor="about-paragraphs" className="admin-field--full">
                  <textarea
                    id="about-paragraphs"
                    rows={6}
                    value={draft.about.paragraphs.join('\n')}
                    onChange={(event) => updateSection('about', { paragraphs: toLines(event.target.value) })}
                  />
                </AdminField>
              </div>
            </AdminCard>

            <AdminCard title="Vision & Mission" description="Shown on the About Us page.">
              <div className="admin-grid-2">
                <AdminField label="Vision Statement" htmlFor="about-vision">
                  <textarea
                    id="about-vision"
                    rows={5}
                    value={draft.about.vision}
                    onChange={(event) => updateSection('about', { vision: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Mission Statement" htmlFor="about-mission">
                  <textarea
                    id="about-mission"
                    rows={5}
                    value={draft.about.mission}
                    onChange={(event) => updateSection('about', { mission: event.target.value })}
                  />
                </AdminField>
              </div>
            </AdminCard>

            <AdminCard title="Core Values" description="The values that guide school life.">
              <div className="admin-repeater">
                {draft.about.coreValues.map((value, index) => (
                  <RepeaterItem
                    key={index}
                    index={index}
                    title="Value"
                    onRemove={
                      draft.about.coreValues.length > 1
                        ? () =>
                            updateSection('about', {
                              coreValues: draft.about.coreValues.filter((_, itemIndex) => itemIndex !== index),
                            })
                        : undefined
                    }
                  >
                    <AdminField label="Value" htmlFor={`value-title-${index}`}>
                      <input
                        id={`value-title-${index}`}
                        value={value.title}
                        onChange={(event) =>
                          updateSection('about', {
                            coreValues: draft.about.coreValues.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, title: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                    <AdminField label="Description" htmlFor={`value-desc-${index}`}>
                      <textarea
                        id={`value-desc-${index}`}
                        rows={2}
                        value={value.description}
                        onChange={(event) =>
                          updateSection('about', {
                            coreValues: draft.about.coreValues.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, description: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                  </RepeaterItem>
                ))}
              </div>
              <button
                type="button"
                className="btn btn--outline-navy btn--sm"
                onClick={() =>
                  updateSection('about', {
                    coreValues: [...draft.about.coreValues, { title: 'New value', description: '' }],
                  })
                }
              >
                <Plus size={15} aria-hidden="true" />
                Add Core Value
              </button>
            </AdminCard>

            <AdminCard title="Educational Philosophy" description="The philosophy heading, introduction and pillars.">
              <div className="admin-grid-2">
                <AdminField label="Philosophy Heading" htmlFor="about-philosophy-title" className="admin-field--full">
                  <input
                    id="about-philosophy-title"
                    value={draft.about.philosophyTitle}
                    onChange={(event) => updateSection('about', { philosophyTitle: event.target.value })}
                  />
                </AdminField>
                <AdminField label="Philosophy Introduction" htmlFor="about-philosophy-intro" className="admin-field--full">
                  <textarea
                    id="about-philosophy-intro"
                    rows={3}
                    value={draft.about.philosophyIntro}
                    onChange={(event) => updateSection('about', { philosophyIntro: event.target.value })}
                  />
                </AdminField>
              </div>
              <div className="admin-repeater">
                {draft.about.pillars.map((pillar, index) => (
                  <RepeaterItem
                    key={index}
                    index={index}
                    title="Pillar"
                    onRemove={
                      draft.about.pillars.length > 1
                        ? () =>
                            updateSection('about', {
                              pillars: draft.about.pillars.filter((_, itemIndex) => itemIndex !== index),
                            })
                        : undefined
                    }
                  >
                    <AdminField label="Pillar Title" htmlFor={`pillar-title-${index}`}>
                      <input
                        id={`pillar-title-${index}`}
                        value={pillar.title}
                        onChange={(event) =>
                          updateSection('about', {
                            pillars: draft.about.pillars.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, title: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                    <AdminField label="Description" htmlFor={`pillar-desc-${index}`}>
                      <textarea
                        id={`pillar-desc-${index}`}
                        rows={2}
                        value={pillar.description}
                        onChange={(event) =>
                          updateSection('about', {
                            pillars: draft.about.pillars.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, description: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                  </RepeaterItem>
                ))}
              </div>
              <button
                type="button"
                className="btn btn--outline-navy btn--sm"
                onClick={() =>
                  updateSection('about', {
                    pillars: [...draft.about.pillars, { title: 'New pillar', description: '' }],
                  })
                }
              >
                <Plus size={15} aria-hidden="true" />
                Add Pillar
              </button>
            </AdminCard>

            <AdminCard title="School Facilities" description="Facilities listed on the About Us page.">
              <div className="admin-repeater">
                {draft.about.facilities.map((facility, index) => (
                  <RepeaterItem
                    key={index}
                    index={index}
                    title="Facility"
                    onRemove={
                      draft.about.facilities.length > 1
                        ? () =>
                            updateSection('about', {
                              facilities: draft.about.facilities.filter((_, itemIndex) => itemIndex !== index),
                            })
                        : undefined
                    }
                  >
                    <AdminField label="Facility Name" htmlFor={`facility-title-${index}`}>
                      <input
                        id={`facility-title-${index}`}
                        value={facility.title}
                        onChange={(event) =>
                          updateSection('about', {
                            facilities: draft.about.facilities.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, title: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                    <AdminField label="Description" htmlFor={`facility-desc-${index}`}>
                      <textarea
                        id={`facility-desc-${index}`}
                        rows={2}
                        value={facility.description}
                        onChange={(event) =>
                          updateSection('about', {
                            facilities: draft.about.facilities.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, description: event.target.value } : entry,
                            ),
                          })
                        }
                      />
                    </AdminField>
                  </RepeaterItem>
                ))}
              </div>
              <button
                type="button"
                className="btn btn--outline-navy btn--sm"
                onClick={() =>
                  updateSection('about', {
                    facilities: [...draft.about.facilities, { title: 'New facility', description: '' }],
                  })
                }
              >
                <Plus size={15} aria-hidden="true" />
                Add Facility
              </button>
              <div className="admin-field--full admin-mt">
                <div className="admin-grid-2">
                  <ImageField
                    label="About Page Campus Image"
                    value={draft.about.facilitiesImage}
                    onChange={(url) => updateSection('about', { facilitiesImage: url })}
                    folder="about"
                  />
                  <ImageField
                    label="Educational Philosophy Image"
                    value={draft.about.philosophyImage}
                    onChange={(url) => updateSection('about', { philosophyImage: url })}
                    folder="about"
                  />
                </div>
              </div>
            </AdminCard>
          </>
        )}

        {activeTab === 'banners' && (
          <AdminCard
            title="Subpage Hero Banners"
            description="Upload, replace, or remove the top banner photograph on every page of the website."
          >
            <div className="admin-grid-2">
              {([
                { key: 'about', label: 'About Us Banner' },
                { key: 'academics', label: 'Academics Banner' },
                { key: 'admissions', label: 'Admissions Banner' },
                { key: 'gallery', label: 'Gallery Banner' },
                { key: 'news', label: 'News & Events Banner' },
                { key: 'contact', label: 'Contact Us Banner' },
                { key: 'noticeboard', label: 'Noticeboard Banner' },
                { key: 'elearning', label: 'E-Learning Banner' },
                { key: 'results', label: 'Results Checker Banner' },
                { key: 'pinShop', label: 'PIN Shop Banner' },
                { key: 'marketplace', label: 'School Store Banner' },
              ] as const).map((item) => (
                <ImageField
                  key={item.key}
                  label={item.label}
                  value={draft.banners[item.key]}
                  onChange={(url) => updateSection('banners', { [item.key]: url })}
                  folder="banners"
                  help="Wide landscape photo works best."
                />
              ))}
            </div>
          </AdminCard>
        )}

        {activeTab === 'json' && (
          <AdminCard
            title="Advanced Content JSON"
            description="View or edit the complete website content object. This is for advanced users."
          >
            <Alert tone="info" title="Use with care">
              The JSON contains every editable section of the website. Invalid or missing fields can break page layouts.
              Apply the JSON to the draft, review the site, then click Save Changes.
            </Alert>
            <AdminField label="Website Content JSON" htmlFor="content-json">
              <textarea
                id="content-json"
                className="admin-json"
                rows={24}
                spellCheck={false}
                value={jsonText}
                onChange={(event) => {
                  setJsonText(event.target.value);
                  setJsonApplied(false);
                  setJsonError(null);
                }}
              />
            </AdminField>
            {jsonError && (
              <Alert tone="error" title="JSON could not be applied">
                {jsonError}
              </Alert>
            )}
            {jsonApplied && (
              <Alert tone="success" title="JSON applied to draft">
                Review the other tabs, then click Save Changes to publish your updates.
              </Alert>
            )}
            <div className="admin-json__actions">
              <button type="button" className="btn btn--navy" onClick={applyJson}>
                <Code2 size={16} aria-hidden="true" />
                Apply JSON to Draft
              </button>
              <button
                type="button"
                className="btn btn--outline-navy"
                onClick={() => {
                  setJsonText(JSON.stringify(draft, null, 2));
                  setJsonError(null);
                  setJsonApplied(false);
                }}
              >
                <RotateCcw size={16} aria-hidden="true" />
                Reload from Draft
              </button>
            </div>
          </AdminCard>
        )}
      </div>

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
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </>
  );
}
