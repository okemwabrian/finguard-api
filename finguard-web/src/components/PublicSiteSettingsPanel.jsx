import { useEffect, useState } from 'react';
import { ImagePlus, Link2, Save, Trash2, Upload } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import usePublicSiteSettings, { cachePublicSiteSettings } from '../hooks/usePublicSiteSettings';
import compressImage from '../utils/compressImage';

const iconProps = { className: 'h-4 w-4', strokeWidth: 1.75 };
const MAX_CARDS = 8;

function copySettings(settings) {
  return {
    companyName: settings.companyName || '',
    phoneNumber: settings.phoneNumber || '',
    whatsappNumber: settings.whatsappNumber || '',
    contactEmail: settings.contactEmail || '',
    marqueeCards: (settings.marqueeCards || []).map((card) => ({ ...card })),
  };
}

function newCardId() {
  return globalThis.crypto?.randomUUID?.() || `card-${Date.now()}`;
}

export default function PublicSiteSettingsPanel() {
  const { data, isPending, error } = usePublicSiteSettings();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isPending && !form) setForm(copySettings(data));
  }, [data, form, isPending]);

  const current = form || copySettings(data);
  const updateField = (field, value) => setForm((state) => ({ ...state, [field]: value }));
  const updateCard = (index, changes) => updateField(
    'marqueeCards',
    current.marqueeCards.map((card, cardIndex) => cardIndex === index ? { ...card, ...changes } : card)
  );

  const handleImageUpload = async (index, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const imageUrl = await compressImage(file);
      updateCard(index, { imageUrl });
    } catch (imageError) {
      showToast(imageError.message || 'Could not process this image.', 'error');
    }
  };

  const addCard = () => {
    if (current.marqueeCards.length >= MAX_CARDS) return;
    updateField('marqueeCards', [
      ...current.marqueeCards,
      { id: newCardId(), imageUrl: '', title: '', subtitle: '' },
    ]);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data: saved } = await api.put('/api/admin/site-settings', current);
      const nextForm = copySettings(saved);
      setForm(nextForm);
      cachePublicSiteSettings(saved);
      queryClient.setQueryData(['publicSiteSettings'], saved);
      showToast('Public site settings saved.', 'success');
    } catch (saveError) {
      showToast(
        saveError.response?.data?.message
          || saveError.response?.data?.error
          || 'Could not save public site settings.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const cardListValid = current.marqueeCards.every((card) => Boolean(card.imageUrl?.trim()));

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-xl font-semibold tracking-tight">Public site settings</h2>
        <p className="mt-1 text-sm text-slate-500">Manage the contact details and image cards visitors see on the home page.</p>
      </header>

      {error && (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Showing the default values because saved site settings could not be loaded.
        </p>
      )}

      <form onSubmit={save} className="space-y-6">
        <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            Company name
            <input required maxLength={120} value={current.companyName} onChange={(event) => updateField('companyName', event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-emerald-600" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            Contact email
            <input required type="email" maxLength={255} value={current.contactEmail} onChange={(event) => updateField('contactEmail', event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-emerald-600" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            Call number
            <input required type="tel" maxLength={40} value={current.phoneNumber} onChange={(event) => updateField('phoneNumber', event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-emerald-600" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            WhatsApp number
            <input required type="tel" maxLength={40} value={current.whatsappNumber} onChange={(event) => updateField('whatsappNumber', event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-emerald-600" />
          </label>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">Home page image cards</h3>
              <p className="mt-1 text-sm text-slate-500">Use an image URL or upload an image; uploads are compressed and stored with the settings.</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              {current.marqueeCards.length} / {MAX_CARDS} used
            </span>
          </div>

          <div className="space-y-4">
            {current.marqueeCards.map((card, index) => (
              <article key={card.id} className="grid gap-4 rounded-lg border border-slate-200 p-4 md:grid-cols-[160px_minmax(0,1fr)]">
                <div className="flex min-h-28 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                  {card.imageUrl ? (
                    <img src={card.imageUrl} alt="" loading="lazy" className="h-full min-h-28 w-full object-cover" />
                  ) : (
                    <ImagePlus className="h-7 w-7 text-slate-400" strokeWidth={1.75} />
                  )}
                </div>
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1 text-xs font-medium text-slate-600">
                      Card title
                      <input maxLength={150} value={card.title || ''} onChange={(event) => updateCard(index, { title: event.target.value })} className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-sm font-normal text-slate-800" />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-slate-600">
                      Subtitle
                      <input maxLength={300} value={card.subtitle || ''} onChange={(event) => updateCard(index, { subtitle: event.target.value })} className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-sm font-normal text-slate-800" />
                    </label>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                    <Link2 {...iconProps} />
                    Image URL
                    <input type="url" value={card.imageUrl?.startsWith('data:') ? '' : card.imageUrl || ''} onChange={(event) => updateCard(index, { imageUrl: event.target.value })} placeholder="https://…" className="min-w-0 flex-1 rounded-md border border-slate-300 px-2.5 py-2 text-sm font-normal text-slate-800" />
                  </label>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      <Upload {...iconProps} /> Upload image
                      <input type="file" accept="image/*" className="sr-only" onChange={(event) => handleImageUpload(index, event)} />
                    </label>
                    <button type="button" onClick={() => updateField('marqueeCards', current.marqueeCards.filter((_, cardIndex) => cardIndex !== index))} className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                      <Trash2 {...iconProps} /> Remove card
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {!current.marqueeCards.length && <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No image cards have been added.</p>}
          </div>

          <button type="button" disabled={current.marqueeCards.length >= MAX_CARDS} onClick={addCard} className="rounded-lg border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50">
            Add image card
          </button>
        </section>

        <button type="submit" disabled={saving || !cardListValid || isPending} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
          <Save {...iconProps} /> {saving ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}
