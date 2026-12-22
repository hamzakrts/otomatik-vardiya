import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { fetchTeamMessages, sendTeamMessage, TeamMessage } from '../lib/remoteDb';
import { Team, UserAccount } from '../types';

interface TeamChatProps {
  team: Team;
  user: UserAccount;
  /** Taller list for the manager's full-page view */
  variant?: 'page' | 'panel';
}

const MAX_LENGTH = 2000;

function formatTime(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return sameDay ? time : `${d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' })} ${time}`;
}

export const TeamChat: React.FC<TeamChatProps> = ({ team, user, variant = 'panel' }) => {
  const [messages, setMessages] = useState<TeamMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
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
  }, [team.id]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError('');
    try {
      const saved = await sendTeamMessage(team.id, user, body);
      setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
      setDraft('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const listHeight = variant === 'page' ? 'h-[60vh] min-h-[320px]' : 'h-80';

  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col">
      <header className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-teal-700" />
        <h2 className="text-sm font-semibold text-slate-900">Ekip Mesajları</h2>
        <span className="text-xs text-slate-500 truncate">· {team.name}</span>
      </header>

      <div ref={listRef} className={`${listHeight} overflow-y-auto px-4 py-3 space-y-2.5`}>
        {loading && <p className="text-xs text-slate-500">Mesajlar yükleniyor…</p>}
        {!loading && messages.length === 0 && !error && (
          <p className="text-xs text-slate-500">Henüz mesaj yok. İlk mesajı siz yazın.</p>
        )}
        {messages.map((m) => {
          const mine = m.sender_user_id === user.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                  mine ? 'bg-teal-700 text-white rounded-br-sm' : 'bg-slate-100 text-slate-900 rounded-bl-sm'
                }`}
              >
                {!mine && <div className="text-[11px] font-semibold text-teal-800 mb-0.5">{m.sender_name}</div>}
                <div className="whitespace-pre-wrap break-words">{m.body}</div>
                <div className={`mt-1 text-[10px] ${mine ? 'text-teal-100' : 'text-slate-500'} text-right`}>
                  {formatTime(m.created_at)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {error && <p className="px-4 pb-2 text-xs font-medium text-rose-700">{error}</p>}

      <form onSubmit={handleSend} className="p-3 border-t border-slate-100 flex items-end gap-2">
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
          placeholder="Ekibe mesaj yazın…"
          className="flex-1 resize-none px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-xl transition-colors"
        >
          <Send className="w-4 h-4" />
          Gönder
        </button>
      </form>
    </section>
  );
};
