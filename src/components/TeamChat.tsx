import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, ImagePlus, Loader2, MessageSquare, Send, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  downloadTeamPhoto,
  fetchTeamMessages,
  getTeamPhotoUrl,
  sendTeamMessage,
  TeamMessage,
  uploadTeamPhoto,
} from '../lib/remoteDb';
import { Team, UserAccount } from '../types';

interface TeamChatProps {
  team: Team;
  user: UserAccount;
  /** Taller list for a full-page tab */
  variant?: 'page' | 'panel';
  /** Demo (örnek) oturumu: mesajlar yerel sabit taslaktan gelir, Supabase'e dokunulmaz. */
  demo?: boolean;
  /** Demo başlangıç mesajları (yalnızca demo true iken kullanılır). */
  demoMessages?: TeamMessage[];
}

const MAX_LENGTH = 2000;
const photoUrlCache = new Map<string, Promise<string>>();

function formatTime(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return sameDay ? time : `${d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' })} ${time}`;
}

function loadPhotoUrl(path: string): Promise<string> {
  if (!photoUrlCache.has(path)) {
    const p = getTeamPhotoUrl(path);
    p.catch(() => photoUrlCache.delete(path));
    photoUrlCache.set(path, p);
  }
  return photoUrlCache.get(path)!;
}

interface LightboxPhoto {
  path: string;
  url: string;
  caption: string;
  sender: string;
  createdAt: string;
  /** Demo: görsel doğrudan URL'den gelir (Supabase yerine fetch ile indirilir). */
  direct?: boolean;
}

/** Full-screen in-app photo preview; closes on Kapat, ESC or a click outside the image. */
const PhotoLightbox: React.FC<{ photo: LightboxPhoto; onClose: () => void }> = ({ photo, onClose }) => {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const handleDownload = async () => {
    setDownloading(true);
    setError('');
    try {
      const blob = photo.direct ? await (await fetch(photo.url)).blob() : await downloadTeamPhoto(photo.path);
      const ext = (photo.direct ? (blob.type.split('/').pop() || 'jpg') : photo.path.split('.').pop()) || 'jpg';
      const d = new Date(photo.createdAt);
      const p2 = (n: number) => String(n).padStart(2, '0');
      const stamp = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}`;
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = `ekip-fotografi-${stamp}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fotoğraf önizleme"
      className="fixed inset-0 z-[60] bg-black/90 flex flex-col"
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between gap-3 px-4 py-3 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0 text-sm">
          <div className="font-semibold truncate">{photo.sender}</div>
          <div className="text-xs text-white/70">{formatTime(photo.createdAt)}</div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-60"
          >
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            İndir
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-white/10 hover:bg-white/20"
          >
            <X className="w-4 h-4" />
            Kapat
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 flex items-center justify-center p-4">
        <img
          src={photo.url}
          alt={photo.caption || 'Ekip fotoğrafı'}
          onClick={(e) => e.stopPropagation()}
          className="max-w-full max-h-full object-contain rounded-lg select-none"
          draggable={false}
        />
      </div>
      {(photo.caption || error) && (
        <div className="px-4 pb-4 text-center text-sm" onClick={(e) => e.stopPropagation()}>
          {photo.caption && <p className="text-white/90 whitespace-pre-wrap break-words">{photo.caption}</p>}
          {error && <p className="text-rose-300 mt-1">{error}</p>}
        </div>
      )}
    </div>
  );
};

/** Loads a short-lived signed URL for a stored team photo. */
const MessagePhoto: React.FC<{ path: string; onLoad: () => void; onOpen: (url: string) => void }> = ({
  path,
  onLoad,
  onOpen,
}) => {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    loadPhotoUrl(path)
      .then((u) => !cancelled && setUrl(u))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [path]);

  if (failed) return <div className="text-[11px] italic opacity-80">Fotoğraf açılamadı</div>;
  if (!url) return <div className="w-48 h-32 rounded-lg bg-black/10 animate-pulse" />;
  return (
    <button
      type="button"
      onClick={() => onOpen(url)}
      className="block rounded-lg overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-zoom-in"
      aria-label="Fotoğrafı tam ekran aç"
    >
      <img src={url} alt="Gönderilen fotoğraf" onLoad={onLoad} className="max-w-full w-64 max-h-80 object-cover rounded-lg" />
    </button>
  );
};

export const TeamChat: React.FC<TeamChatProps> = ({ team, user, variant = 'panel', demo = false, demoMessages }) => {
  const [messages, setMessages] = useState<TeamMessage[]>(() => (demo ? demoMessages ?? [] : []));
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxPhoto | null>(null);
  const closeLightbox = useCallback(() => setLightbox(null), []);
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Demo oturumu: mesajlar yerel sabit taslaktan; Supabase'e bağlanılmaz, abonelik açılmaz.
    if (demo) {
      setMessages(demoMessages ?? []);
      setLoading(false);
      setError('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');
    setMessages([]);

    fetchTeamMessages(team.id)
      .then((rows) => {
        if (!cancelled) setMessages(rows);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const channel = supabase
      .channel(`team-messages-${team.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'team_messages', filter: `team_id=eq.${team.id}` },
        (payload) => {
          const msg = payload.new as TeamMessage;
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [team.id, demo]);

  const scrollToEnd = () => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };
  useEffect(scrollToEnd, [messages.length]);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const clearPhoto = () => {
    setPhoto(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if ((!body && !photo) || sending) return;

    // Demo oturumu: mesaj yalnızca bu sekmenin belleğine eklenir; Supabase'e gönderilmez.
    if (demo) {
      const localMsg: TeamMessage = {
        id: `demo-local-${Date.now()}`,
        team_id: team.id,
        sender_user_id: user.id,
        sender_name: user.name,
        body,
        created_at: new Date().toISOString(),
        image_url: photo ? URL.createObjectURL(photo) : undefined,
      };
      setMessages((prev) => [...prev, localMsg]);
      setDraft('');
      clearPhoto();
      return;
    }

    setSending(true);
    setError('');
    try {
      const imagePath = photo ? await uploadTeamPhoto(team, photo) : undefined;
      const saved = await sendTeamMessage(team, user, body, imagePath);
      setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
      setDraft('');
      clearPhoto();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const listHeight = variant === 'page' ? 'h-[calc(100dvh-16rem)] min-h-[320px]' : 'h-80';

  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col">
      <header className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-teal-700" />
        <h2 className="text-sm font-semibold text-slate-900">Ekip Mesajları</h2>
        <span className="text-xs text-slate-500 truncate">· {team.name}</span>
      </header>

      <div ref={listRef} className={`${listHeight} overflow-y-auto overscroll-contain px-4 py-3 space-y-2.5`}>
        {loading && <p className="text-xs text-slate-500">Mesajlar yükleniyor…</p>}
        {!loading && messages.length === 0 && !error && (
          <p className="text-xs text-slate-500">Henüz mesaj yok. İlk mesajı siz yazın.</p>
        )}
        {messages.map((m) => {
          const mine = m.sender_user_id === user.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm space-y-1 ${
                  mine ? 'bg-teal-700 text-white rounded-br-sm' : 'bg-slate-100 text-slate-900 rounded-bl-sm'
                }`}
              >
                {!mine && <div className="text-[11px] font-semibold text-teal-800">{m.sender_name}</div>}
                {m.image_url ? (
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox({
                        path: '',
                        url: m.image_url!,
                        caption: m.body,
                        sender: m.sender_name,
                        createdAt: m.created_at,
                        direct: true,
                      })
                    }
                    className="block rounded-lg overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-zoom-in"
                    aria-label="Fotoğrafı tam ekran aç"
                  >
                    <img
                      src={m.image_url}
                      alt="Gönderilen fotoğraf"
                      onLoad={scrollToEnd}
                      className="max-w-full w-64 max-h-80 object-cover rounded-lg"
                    />
                  </button>
                ) : m.image_path ? (
                  <MessagePhoto
                    path={m.image_path}
                    onLoad={scrollToEnd}
                    onOpen={(url) =>
                      setLightbox({
                        path: m.image_path!,
                        url,
                        caption: m.body,
                        sender: m.sender_name,
                        createdAt: m.created_at,
                      })
                    }
                  />
                ) : null}
                {m.body && <div className="whitespace-pre-wrap break-words">{m.body}</div>}
                <div className={`text-[10px] ${mine ? 'text-teal-100' : 'text-slate-500'} text-right`}>
                  {formatTime(m.created_at)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {error && <p className="px-4 pb-2 text-xs font-medium text-rose-700">{error}</p>}

      {photoPreview && (
        <div className="px-3 pt-2 flex items-center gap-2">
          <div className="relative">
            <img src={photoPreview} alt="Gönderilecek fotoğraf" className="h-16 w-16 object-cover rounded-lg border border-slate-200" />
            <button
              type="button"
              onClick={clearPhoto}
              className="absolute -top-1.5 -right-1.5 bg-slate-800 text-white rounded-full p-0.5"
              aria-label="Fotoğrafı kaldır"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <span className="text-xs text-slate-500 truncate">{photo?.name}</span>
        </div>
      )}

      <form onSubmit={handleSend} className="p-3 border-t border-slate-100 flex items-end gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={sending}
          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-teal-700 hover:border-teal-400 disabled:opacity-50"
          aria-label="Fotoğraf ekle"
          title="Fotoğraf ekle"
        >
          <ImagePlus className="w-4 h-4" />
        </button>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, MAX_LENGTH))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSend(e);
            }
          }}
          rows={1}
          placeholder={photo ? 'Açıklama ekleyin (isteğe bağlı)…' : 'Ekibe mesaj yazın…'}
          className="flex-1 resize-none px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
        />
        <button
          type="submit"
          disabled={(!draft.trim() && !photo) || sending}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-xl transition-colors"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Gönder
        </button>
      </form>
      {lightbox && <PhotoLightbox photo={lightbox} onClose={closeLightbox} />}
    </section>
  );
};
