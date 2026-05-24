import { motion } from "motion/react";

export default function PlumLoader() {
  return (
    <motion.div 
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-cream"
    >
      <div className="relative">
        {/* Simple Plum Blossom Shape using SVG */}
        <motion.svg 
          width="120" 
          height="120" 
          viewBox="0 0 100 100"
          initial={{ scale: 0.8, rotate: -10 }}
          animate={{ scale: 1, rotate: 10 }}
          transition={{
            repeat: Infinity,
            repeatType: "reverse",
            duration: 2,
            ease: "easeInOut"
          }}
        >
          <motion.circle 
            cx="50" cy="30" r="15" fill="#B22222" 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          />
          <motion.circle 
            cx="70" cy="50" r="15" fill="#B22222" 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
          />
          <motion.circle 
            cx="50" cy="70" r="15" fill="#B22222" 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
          />
          <motion.circle 
            cx="30" cy="50" r="15" fill="#B22222" 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}
          />
          <motion.circle 
            cx="50" cy="50" r="10" fill="#D4AF37" 
            initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1 }}
          />
        </motion.svg>
      </div>
      <motion.p 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2 }}
        className="mt-8 font-serif text-xl tracking-widest text-cinnabar"
      >
        春节生存指南
      </motion.p>
      <motion.p 
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        transition={{ delay: 1.5 }}
        className="mt-2 text-xs tracking-widest text-cinnabar"
      >
        LOADING SURVIVAL TIPS...
      </motion.p>
    </motion.div>
  );
}
