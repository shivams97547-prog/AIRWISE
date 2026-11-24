import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Lightbulb, Loader, WifiOff, Info, Sparkles, RefreshCw, Trash2, MapPin } from 'lucide-react';
import Card from '../components/Card.jsx';
import { aiApi, healthApi, airQualityApi, weatherApi } from '../services/api.js';
import { useCity } from '../context/CityContext.jsx';

const PROMPT_SUGGESTIONS = [
  'What does a PM2.5 reading of 55 µg/m³ mean for my respiratory health?',
  'What are the best indoor plants to absorb household formaldehyde & benzene?',
  'Is it safe for children to play soccer outdoors right now?',
  'Which air purifier filter standard should I look for: True HEPA vs H13 vs Carbon?',
  'What is thermal inversion and why does pollution spike in winter evenings?',
  'How do N95 and KN95 masks compare against PM2.5 exhaust particulates?',
];

const INITIAL_MESSAGES = [
  {
    role: 'assistant',
    text: "Hello! I'm AIRWISE AI, powered by Google Gemini. I can help answer questions on particulate pollutants, health safeguards, air purifier sizing, and clean commuting. My advice is grounded strictly in scientific environmental guidance.",
    time: 'Online',
    model: 'gemini-1.5-flash',
  },
];

export default function AIAirAssistant() {
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [city, setCity] = useState(() => localStorage.getItem('airwise_city') || 'Mumbai');
  const [geminiConnected, setGeminiConnected] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    healthApi.check()
      .then(res => {
        setGeminiConnected(res.services?.gemini?.status === 'Connected');
      })
      .catch(() => setGeminiConnected(false));
  }, []);

  useEffect(() => {
    const handleCityChanged = (e) => {
      if (e.detail && e.detail !== city) {
        setCity(e.detail);
      }
    };
    window.addEventListener('airwise_city_changed', handleCityChanged);
    return () => window.removeEventListener('airwise_city_changed', handleCityChanged);
  }, [city]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (messageText) => {
    const textToSend = (messageText || input).trim();
    if (!textToSend || loading) return;

    setInput('');
    setApiError(null);

    const userMessage = {
      role: 'user',
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMessage]);
    setLoading(true);

    try {
      const history = messages.slice(1).map(m => ({ role: m.role, text: m.text }));
      const res = await aiApi.chat(textToSend, history, { city });

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          model: res.data.isFallback ? 'Baseline Guidance' : (res.data.model || 'Gemini AI'),
          isFallback: Boolean(res.data.isFallback),
        },
      ]);
    } catch (e) {
      setApiError(e.message);
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: `⚠️ Telemetry Assistant Notice: ${e.message}. Ensure your GEMINI_API_KEY is configured in backend/.env. In the meantime, feel free to explore our Indoor Air Guide and Cleaner Routes tools.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages(INITIAL_MESSAGES);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '1000px', margin: '0 auto', height: 'calc(100vh - 120px)' }}>
      {/* Header bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 900, color: '#F8FAFC', letterSpacing: '-0.5px', margin: 0 }}>
              AI Air Assistant
            </h1>
            {geminiConnected ? (
              <span style={{ fontSize: '11px', fontWeight: 800, padding: '3px 8px', borderRadius: '6px', background: 'rgba(34, 211, 238, 0.15)', color: '#22D3EE', border: '1px solid rgba(34, 211, 238, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Sparkles size={12} /> GEMINI AI (LIVE)
              </span>
            ) : (
              <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B', border: '1px solid rgba(245, 158, 11, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                DEMO MODE · Gemini Offline
              </span>
            )}
          </div>
          <p style={{ color: '#94A3B8', fontSize: '13px', margin: '2px 0 0 0' }}>
            Contextually aware conversational engine grounded in verified {city} ground telemetry.
          </p>
          <p style={{ color: '#64748B', fontSize: '11px', margin: '2px 0 0 0' }}>
            ⚠️ Educational only — not a clinical medical diagnosis or treatment plan.
          </p>
        </div>

        <button
          onClick={handleClear}
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            background: '#162440', border: '1px solid #1E293B',
            color: '#94A3B8', borderRadius: '8px', padding: '6px 12px', fontSize: '12px', cursor: 'pointer',
          }}
        >
          <Trash2 size={13} /> Clear Chat
        </button>
      </div>

      {/* Main Chat Window Card */}
      <Card
        noPadding
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          background: '#0D1527',
          border: '1px solid #1E293B',
        }}
      >
        {/* Messages Scroll Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {messages.map((m, i) => {
            const isUser = m.role === 'user';
            return (
              <div
                key={i}
                style={{
                  display: 'flex',
                  gap: '12px',
                  flexDirection: isUser ? 'row-reverse' : 'row',
                  alignItems: 'flex-start',
                }}
              >
                {/* Avatar Icon */}
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '10px',
                    flexShrink: 0,
                    background: isUser ? 'linear-gradient(135deg, #3B82F6, #22D3EE)' : '#162440',
                    border: '1px solid #1E293B',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {isUser ? <User size={18} color="#FFF" /> : <Bot size={18} color="#38BDF8" />}
                </div>

                {/* Message Bubble */}
                <div style={{ maxWidth: '78%' }}>
                  <div
                    style={{
                      padding: '12px 16px',
                      borderRadius: isUser ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                      background: isUser ? 'linear-gradient(135deg, #3B82F6, #2563EB)' : m.isError ? 'rgba(239, 68, 68, 0.12)' : '#162440',
                      border: isUser ? 'none' : m.isError ? '1px solid rgba(239,68,68,0.3)' : '1px solid #1E293B',
                      fontSize: '14px',
                      lineHeight: 1.6,
                      color: isUser ? '#FFFFFF' : '#F8FAFC',
                      whiteSpace: 'pre-wrap',
                      boxShadow: isUser ? '0 4px 14px rgba(59, 130, 246, 0.3)' : 'none',
                    }}
                  >
                    {m.text}
                  </div>

                  <div style={{ fontSize: '10px', color: '#64748B', marginTop: '4px', textAlign: isUser ? 'right' : 'left' }}>
                    {m.time} {m.model ? `· ${m.model}` : ''}
                  </div>
                </div>
              </div>
            );
          })}

          {loading && (
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#162440', border: '1px solid #1E293B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bot size={18} color="#38BDF8" />
              </div>
              <div style={{ padding: '10px 16px', background: '#162440', borderRadius: '4px 16px 16px 16px', border: '1px solid #1E293B', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Loader size={14} color="#38BDF8" style={{ animation: 'spin 1s linear infinite' }} />
                <span style={{ fontSize: '13px', color: '#94A3B8' }}>Formulating response with Gemini...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompts Shelf */}
        <div style={{ padding: '10px 16px', borderTop: '1px solid #1E293B', background: '#09101F', display: 'flex', gap: '8px', overflowX: 'auto', whiteSpace: 'nowrap' }}>
          {PROMPT_SUGGESTIONS.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(p)}
              disabled={loading}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: '#162440',
                border: '1px solid #1E293B',
                borderRadius: '16px',
                padding: '6px 12px',
                fontSize: '11px',
                color: '#CBD5E1',
                cursor: loading ? 'not-allowed' : 'pointer',
                flexShrink: 0,
                transition: 'all 0.15s ease',
              }}
            >
              <Lightbulb size={12} color="#38BDF8" />
              <span>{p}</span>
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div style={{ padding: '14px 16px', borderTop: '1px solid #1E293B', background: '#0D1527', display: 'flex', gap: '10px' }}>
          <input
            type="text"
            placeholder={`Ask about air pollution, N95 respirators, PM2.5, or conditions in ${city}...`}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
            disabled={loading}
            style={{
              flex: 1,
              background: '#162440',
              border: '1px solid #1E293B',
              borderRadius: '12px',
              padding: '12px 16px',
              fontSize: '14px',
              color: '#F8FAFC',
              outline: 'none',
            }}
          />

          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
            style={{
              padding: '0 20px',
              borderRadius: '12px',
              border: 'none',
              background: input.trim() && !loading ? 'linear-gradient(135deg, #3B82F6, #22D3EE)' : '#162440',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 700,
              cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              flexShrink: 0,
            }}
          >
            {loading ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={16} />}
            <span>Send</span>
          </button>
        </div>
      </Card>
    </div>
  );
}
