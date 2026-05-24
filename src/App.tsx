/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import PlumLoader from "./components/PlumLoader";
import Navigation from "./components/Navigation";
import KinshipCalculator from "./components/KinshipCalculator";
import RelativeWiki from "./components/RelativeWiki";
import FamilyTree from "./components/FamilyTree";
import AIShield from "./components/AIShield";
import { AppTab } from "./types";

export default function App() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('assistant');

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'assistant': return <KinshipCalculator />;
      case 'wiki': return <RelativeWiki />;
      case 'tree': return <FamilyTree />;
      case 'shield': return <AIShield />;
      default: return <KinshipCalculator />;
    }
  };

  return (
    <div className="relative h-screen w-full overflow-hidden bg-cream chinese-pattern">
      <AnimatePresence>
        {loading && <PlumLoader key="loader" />}
      </AnimatePresence>

      <main className="relative z-0 h-full w-full pb-24 md:pb-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full max-w-7xl mx-auto"
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Decorative Corner Elements */}
      <div className="pointer-events-none fixed top-0 right-0 p-8 opacity-20 hidden md:block">
        <div className="font-serif text-6xl text-cinnabar writing-mode-vertical-rl">春节</div>
      </div>
      <div className="pointer-events-none fixed bottom-0 left-0 p-8 opacity-20 hidden md:block">
        <div className="font-serif text-6xl text-cinnabar">生存指南</div>
      </div>
    </div>
  );
}
