import { AppTab } from "../types";
import { Calculator, Library, TreeDeciduous, ShieldCheck } from "lucide-react";
import { cn } from "../lib/utils";
import { motion } from "motion/react";

interface NavigationProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
}

const TABS = [
  { id: 'assistant' as AppTab, label: '助手', icon: Calculator },
  { id: 'wiki' as AppTab, label: '百科', icon: Library },
  { id: 'tree' as AppTab, label: '族谱', icon: TreeDeciduous },
  { id: 'shield' as AppTab, label: '应对', icon: ShieldCheck },
];

export default function Navigation({ activeTab, onTabChange }: NavigationProps) {
  return (
    <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2">
      <nav className="glass flex items-center gap-1 rounded-full p-2 shadow-2xl">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-300",
                isActive ? "text-cinnabar" : "text-neutral-500 hover:text-neutral-800"
              )}
            >
              <Icon size={18} />
              <span className={cn("overflow-hidden whitespace-nowrap transition-all duration-300", isActive ? "max-w-16 opacity-100" : "max-w-0 opacity-0")}>
                {tab.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="active-tab-bg"
                  className="absolute inset-0 z-[-1] rounded-full bg-cinnabar/10"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
