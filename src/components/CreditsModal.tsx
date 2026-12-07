import { X } from 'lucide-react';
import { motion } from 'motion/react';

interface CreditsModalProps {
  onClose: () => void;
}

export const GAME_VERSION = 'v1.6.0';

export function CreditsModal({ onClose }: CreditsModalProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070A]/86 p-4 backdrop-blur-sm"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="credits-modal-title"
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className="irn-plate relative w-full max-w-md rounded-lg border border-[#2B323F] p-6"
      >
        <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-1.5 border-b border-[#2B323F]" />

        <div className="mt-1 flex items-start justify-between gap-4">
          <div>
            <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#72B9B8] uppercase">
              Build Info & Attributions
            </div>
            <h2
              id="credits-modal-title"
              className="mt-0.5 font-display text-3xl font-bold tracking-wide text-[#EDE8DC] uppercase"
            >
              Last Stand {GAME_VERSION}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close credits"
            className="flex h-9 w-9 items-center justify-center rounded border border-[#2B323F] bg-[#0D0F13] text-[#A6A094] transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#A6A094]">
          <div className="rounded border border-[#2B323F] bg-[#0E1117] p-3">
            <div className="font-mono text-[10px] font-semibold tracking-wider text-[#D98A2B] uppercase">
              Art Direction & Engine
            </div>
            <p className="mt-1 text-[#EDE8DC]">
              Industrial Reactor Noir — Original procedural Canvas2D units, vector schematics, and
              synthesized Web Audio FX built on Phaser 3.90, React 19, and TypeScript.
            </p>
          </div>

          <div className="rounded border border-[#2B323F] bg-[#0E1117] p-3">
            <div className="font-mono text-[10px] font-semibold tracking-wider text-[#72B9B8] uppercase">
              Open-Source Credits
            </div>
            <ul className="mt-1 space-y-1">
              <li>• Phaser 3.90.0, React 19, Motion & Tailwind CSS (MIT)</li>
              <li>• Lucide Interface Icons (ISC License)</li>
              <li>• Barlow Condensed, DM Sans & JetBrains Mono (SIL OFL 1.1)</li>
            </ul>
          </div>

          <div className="font-mono text-[10px] text-[#A6A094]">
            All progression, operators, achievements, and cosmetics are stored locally in browser
            storage with zero external accounts or telemetry.
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex h-10 w-full items-center justify-center rounded border border-[#2B323F] bg-[#14171D] font-mono text-xs font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#EDE8DC]/40"
        >
          Close
        </button>
      </motion.div>
    </motion.div>
  );
}
