import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot } from 'lucide-react';

/* CHIKU's line inside the detail panel, where the 3D robot is covered. It leaves after a few seconds. */
export default function ChikuProjectComment({ text }) {
  const [shown, setShown] = useState(true);
  useEffect(() => { const t = setTimeout(() => setShown(false), 6000); return () => clearTimeout(t); }, []);
  return (
    <AnimatePresence>
      {shown && (
        <motion.p className="pj-comment" role="status" initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6 }} transition={{ delay: 0.35, duration: 0.3 }}>
          <Bot size={18} aria-hidden="true" /><span><b>CHIKU:</b> {text}</span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}
