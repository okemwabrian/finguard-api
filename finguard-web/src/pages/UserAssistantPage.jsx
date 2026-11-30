import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bot, Send, Sparkles } from 'lucide-react';
import BorrowerNavbar from '../components/BorrowerNavbar';
import api from '../api/axios';
import { extractApiError } from '../utils/extractErrorMessage';

const iconProps = { className: 'h-4 w-4', strokeWidth: 1.75 };
const SUGGESTIONS = [
  'Explain compound interest in simple terms.',
  'What documents should I prepare before applying for a loan?',
  'Give me a fun fact about space.',
  'Suggest a simple way to plan a monthly budget.',
];

export default function UserAssistantPage({ showBorrowerNavbar = true }) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const { data: status, isPending: checkingStatus, error: statusError } = useQuery({
    queryKey: ['aiStatus'],
    queryFn: async () => {
      const { data } = await api.get('/api/ai/status');
      return data;
    },
    staleTime: 60_000,
  });
  const { data: summary, error: summaryError } = useQuery({
    queryKey: ['loanStats'],
    queryFn: async () => {
      const { data } = await api.get('/api/analytics/summary');
      return data;
    },
    staleTime: 30_000,
  });

  const sendQuestion = async (value = question) => {
    const message = value.trim();
    if (!message || sending) return;
    setError('');
    setSending(true);
    try {
      const history = messages.slice(-12).map(({ role, content }) => ({ role, content }));
      const { data } = await api.post('/api/ai/chat', { message, history });
      setMessages((current) => [
        ...current,
        { role: 'user', content: message },
        { role: 'model', content: data.answer },
      ]);
      setQuestion('');
    } catch (requestError) {
      setError(extractApiError(requestError, 'The assistant could not answer. Please try again.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={`${showBorrowerNavbar ? 'min-h-screen ' : ''}bg-slate-50 text-slate-900`}>
      {showBorrowerNavbar && <BorrowerNavbar />}
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <header className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-800">
                <Sparkles {...iconProps} /> General questions and helpful answers
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight">FinGuard Assistant</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Ask about loans, everyday topics, learning, writing, or anything else. The assistant does not have access to your private account records.
              </p>
            </div>
            <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status?.configured ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>
              {checkingStatus ? 'Checking assistant' : status?.configured ? 'Gemini configured' : 'Gemini unavailable'}
            </span>
          </div>
          {statusError && <p role="status" className="mt-3 text-xs text-rose-700">Could not check the assistant configuration.</p>}
          {status && !status.configured && (
            <p className="mt-3 text-xs text-amber-900">The backend needs a GEMINI_API_KEY before it can answer questions.</p>
          )}
          {summary && (
            <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div><p className="text-xs text-slate-500">Your applications</p><p className="mt-1 text-lg font-semibold">{summary.totalLoans || 0}</p></div>
              <div><p className="text-xs text-slate-500">Requested amount</p><p className="mt-1 text-lg font-semibold">KES {Number(summary.totalVolume || 0).toLocaleString()}</p></div>
            </div>
          )}
          {summaryError && <p role="status" className="mt-3 text-xs text-rose-700">Could not load your application summary.</p>}
        </header>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-800"><Bot className="h-5 w-5" strokeWidth={1.75} /></span>
            <div>
              <h2 className="text-sm font-semibold">Ask a question</h2>
              <p className="text-xs text-slate-500">{status?.model || 'Gemini assistant'}</p>
            </div>
          </div>

          <div className="max-h-[55vh] min-h-56 space-y-4 overflow-y-auto p-5" aria-live="polite">
            {!messages.length && (
              <div className="mx-auto max-w-xl py-8 text-center">
                <Bot className="mx-auto h-8 w-8 text-emerald-700" strokeWidth={1.75} />
                <p className="mt-3 text-sm font-medium text-slate-800">What would you like to know?</p>
                <p className="mt-1 text-xs text-slate-500">Choose a suggestion or write your own question.</p>
              </div>
            )}
            {messages.map((entry, index) => (
              <div key={`${entry.role}-${index}`} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <p className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${entry.role === 'user' ? 'bg-emerald-700 text-white' : 'border border-slate-200 bg-slate-50 text-slate-800'}`}>
                  {entry.content}
                </p>
              </div>
            ))}
            {sending && <p className="text-xs text-slate-500">Preparing an answer…</p>}
          </div>

          {error && <p role="alert" className="mx-5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

          <div className="border-t border-slate-100 p-4 sm:p-5">
            {!messages.length && (
              <div className="mb-4 flex flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button key={suggestion} type="button" disabled={sending} onClick={() => sendQuestion(suggestion)} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-50">
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={(event) => { event.preventDefault(); sendQuestion(); }} className="flex items-end gap-2">
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                maxLength={4000}
                rows={2}
                placeholder="Ask anything…"
                aria-label="Ask the FinGuard assistant a question"
                className="min-h-12 flex-1 resize-y rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
              <button type="submit" disabled={sending || !question.trim()} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
                <Send {...iconProps} /> <span className="hidden sm:inline">{sending ? 'Sending…' : 'Send'}</span>
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
