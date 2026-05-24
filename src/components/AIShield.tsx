import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { GoogleGenAI } from "@google/genai";
import { Send, User, Bot, Sparkles, UserRound, Zap, MessageSquareOff } from "lucide-react";
import { cn } from "../lib/utils";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const RESPONSE_MODES = [
  { id: 'eq', label: '高情商化解', icon: '✨', prompt: '用高情商、温和但有边界感的方式回应。' },
  { id: 'humor', label: '幽默自黑', icon: '🤡', prompt: '用幽默、自嘲甚至有点无厘头的方式回应，让对方接不下去话。' },
  { id: 'refuse', label: '道德回绝', icon: '🛡️', prompt: '用道德制高点或严肃的反问方式回应，让对方意识到问题的冒犯性。' },
];

export default function AIShield() {
  const [messages, setMessages] = useState<{role: 'user' | 'assistant', content: string}[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedMode, setSelectedMode] = useState(RESPONSE_MODES[0]);

  const generateResponse = async (userText: string) => {
    if (!userText.trim()) return;
    
    setIsLoading(true);
    setMessages([...messages, { role: 'user', content: userText }]);
    setInput("");

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: userText,
        config: {
          systemInstruction: `由于现在是过年期间，你是一个“春节应对专家”。用户会输入亲戚的攻击性或冒犯性话语（如催婚、问工资、比孩子）。
          你需要根据用户选择的模式：【${selectedMode.label}】(${selectedMode.prompt}) 来提供三种不同的具体金句回复。
          回复要求：短小精悍，适合在酒桌或客厅即兴说出。请直接输出这三句话，用1. 2. 3. 标号。不要说废话。`
        }
      });

      const text = response.text || "AI 暂时无法应对，建议走为上策。";
      setMessages(prev => [...prev, { role: 'assistant', content: text }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'assistant', content: "网络不佳，建议当面微笑然后尿遁。" }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full flex-col p-4 md:p-8">
      <header className="mb-8">
        <h2 className="text-3xl font-bold text-cinnabar">AI 应对系统</h2>
        <p className="text-neutral-500">模拟亲戚“攻击”，AI 助你精准“反杀”。</p>
      </header>

      <div className="flex flex-1 flex-col gap-6 overflow-hidden md:flex-row">
        {/* Chat Area */}
        <div className="glass flex flex-1 flex-col rounded-3xl overflow-hidden border-2 border-cinnabar/5">
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center text-neutral-400">
                <Sparkles className="mb-4 h-12 w-12 text-gold/40" />
                <p>输入亲戚问你的扎心问题<br />选择模式，点击发送</p>
              </div>
            )}
            <AnimatePresence>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex max-w-[85%] flex-col gap-1",
                    msg.role === 'user' ? "ml-auto items-end" : "mr-auto items-start"
                  )}
                >
                  <div className={cn(
                    "rounded-2xl px-4 py-3 text-sm md:text-base",
                    msg.role === 'user' 
                      ? "bg-cinnabar text-white rounded-tr-none" 
                      : "bg-white border-2 border-cinnabar/10 text-neutral-800 rounded-tl-none"
                  )}>
                    {msg.role === 'assistant' ? (
                      <div className="whitespace-pre-line leading-relaxed">
                        {msg.content}
                      </div>
                    ) : msg.content}
                  </div>
                  <div className="text-[10px] uppercase tracking-widest text-neutral-400">
                    {msg.role === 'user' ? 'You' : 'AI Shield'}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {isLoading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-2 p-2">
                <span className="h-2 w-2 animate-bounce rounded-full bg-gold" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-gold delay-150" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-gold delay-300" />
              </motion.div>
            )}
          </div>

          {/* Input Area */}
          <div className="border-t border-cinnabar/5 bg-white/50 p-4">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && generateResponse(input)}
                placeholder="例如：找对象了吗？工资多少？"
                className="flex-1 bg-transparent px-2 py-2 outline-none text-neutral-800 placeholder:text-neutral-400"
              />
              <button
                disabled={isLoading || !input.trim()}
                onClick={() => generateResponse(input)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cinnabar text-white disabled:opacity-50"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Control Area */}
        <div className="w-full md:w-64 space-y-4">
          <h4 className="font-serif font-bold text-neutral-800 flex items-center gap-2">
            <Zap size={18} className="text-gold" />
            应对策略
          </h4>
          <div className="grid grid-cols-1 gap-2">
            {RESPONSE_MODES.map((mode) => (
              <button
                key={mode.id}
                onClick={() => setSelectedMode(mode)}
                className={cn(
                  "glass flex items-center gap-3 rounded-2xl p-4 text-left transition-all",
                  selectedMode.id === mode.id 
                    ? "border-cinnabar bg-cinnabar/10 text-cinnabar shadow-lg" 
                    : "hover:bg-white/50 text-neutral-600"
                )}
              >
                <span className="text-2xl">{mode.icon}</span>
                <span className="text-sm font-bold">{mode.label}</span>
              </button>
            ))}
          </div>

          <div className="glass rounded-2xl p-4 text-[11px] text-neutral-400 leading-relaxed italic">
            提示：回复仅供参考，现实生活中请根据家庭氛围酌情使用。
          </div>
        </div>
      </div>
    </div>
  );
}
