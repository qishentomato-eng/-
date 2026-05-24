import { useState } from "react";
import { motion } from "motion/react";
import relationship from "relationship.js";
import { KINSHIP_BUTTONS, HIGH_EQ_HINTS } from "../constants";
import { cn } from "../lib/utils";
import { Delete, RotateCcw, Quote } from "lucide-react";

export default function KinshipCalculator() {
  const [chain, setChain] = useState<string[]>([]);
  const [hint, setHint] = useState(HIGH_EQ_HINTS[0]);
  const [mySex, setMySex] = useState<0 | 1>(1); // 1: Male, 0: Female

  const addRelative = (label: string) => {
    setChain([...chain, label]);
    setHint(HIGH_EQ_HINTS[Math.floor(Math.random() * HIGH_EQ_HINTS.length)]);
  };

  const clear = () => setChain([]);
  const backspace = () => setChain(chain.slice(0, -1));

  const getResult = () => {
    if (chain.length === 0) return { target: "点击按钮计算称呼", reverse: "" };
    
    try {
      const text = chain.join('的');
      const targetResults = relationship({ 
        text, 
        sex: mySex,
        type: 'formal' 
      });

      const reverseResults = relationship({
        text,
        sex: mySex,
        reverse: true,
        type: 'formal'
      });

      return {
        target: (targetResults && targetResults.length > 0) ? targetResults[0] : "关系太远",
        reverse: (reverseResults && reverseResults.length > 0) ? reverseResults[0] : "未知"
      };
    } catch (e) {
      return { target: "计算出现错误", reverse: "错误" };
    }
  };

  const result = getResult();

  return (
    <div className="flex h-full flex-col p-4 md:p-8">
      <header className="mb-8 flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-bold text-neutral-800">亲戚助手</h2>
          <p className="text-neutral-500">快速锁定称呼，拒绝尴尬“喂”一声</p>
        </div>
        
        <div className="glass flex p-1 rounded-full shadow-sm">
          <button 
            id="sex-male"
            onClick={() => setMySex(1)}
            className={cn(
              "px-5 py-1.5 rounded-full text-sm font-bold transition-all",
              mySex === 1 ? "bg-cinnabar text-white shadow-md" : "text-neutral-400 hover:text-neutral-600"
            )}
          >
            男
          </button>
          <button 
            id="sex-female"
            onClick={() => setMySex(0)}
            className={cn(
              "px-5 py-1.5 rounded-full text-sm font-bold transition-all",
              mySex === 0 ? "bg-cinnabar text-white shadow-md" : "text-neutral-400 hover:text-neutral-600"
            )}
          >
            女
          </button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-lg flex-1 flex flex-col">
        {/* Relations Chain Visualizer */}
        <div className="glass mb-4 min-h-[60px] rounded-2xl p-4 flex items-center justify-center text-center overflow-x-auto">
           {chain.length === 0 ? (
             <span className="text-neutral-300">还没有输入关系哦...</span>
           ) : (
             <div className="flex items-center gap-1">
               {chain.map((c, i) => (
                 <div key={i} className="flex items-center gap-1">
                   {i > 0 && <span className="text-neutral-300 mx-1">的</span>}
                   <span className="bg-cinnabar/10 text-cinnabar px-3 py-1 rounded-lg font-bold text-sm">{c}</span>
                 </div>
               ))}
             </div>
           )}
        </div>

        {/* Result Display Box */}
        <motion.div 
          layout
          className="glass border-2 border-cinnabar/20 mb-6 bg-white/40 flex-1 min-h-[160px] rounded-3xl p-8 flex flex-col justify-center items-center text-center shadow-inner"
        >
          <div className="space-y-6 w-full">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-neutral-400 mb-2 font-bold">对方称呼</div>
              <motion.div 
                key={`target-${result.target}`}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-4xl font-serif font-black text-cinnabar"
              >
                {result.target}
              </motion.div>
            </div>

            {chain.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="pt-6 border-t border-cinnabar/5"
              >
                <div className="text-[10px] uppercase tracking-[0.2em] text-neutral-400 mb-1 font-bold">TA叫你</div>
                <div className="text-xl font-serif font-medium text-neutral-600">
                  {result.reverse}
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Keyboard Layout */}
        <div className="space-y-3 pb-8">
          <div className="grid grid-cols-5 gap-2 md:gap-3">
            {KINSHIP_BUTTONS.map((btn) => (
              <button
                key={btn.key}
                onClick={() => addRelative(btn.label)}
                className="glass active:scale-95 transition-all group flex flex-col items-center justify-center rounded-2xl py-3 md:py-4 hover:bg-white/80 hover:-translate-y-0.5"
              >
                <span className="mb-1 text-xl">{btn.icon}</span>
                <span className="font-serif text-base font-bold text-neutral-700">{btn.label}</span>
              </button>
            ))}
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={clear}
              className="glass flex items-center justify-center gap-2 rounded-2xl py-4 text-neutral-500 font-bold hover:bg-neutral-100/50 hover:text-neutral-800 transition-colors"
            >
              <RotateCcw size={18} /> 清空全部
            </button>
            <button
              onClick={backspace}
              className="glass flex items-center justify-center gap-2 rounded-2xl py-4 text-neutral-500 font-bold hover:bg-neutral-100/50 hover:text-neutral-800 transition-colors"
            >
              <Delete size={18} /> 删除单个
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
