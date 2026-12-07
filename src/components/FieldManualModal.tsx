import { RotateCcw, X } from 'lucide-react';
import { motion } from 'motion/react';

interface FieldManualModalProps {
  onClose: () => void;
  onReplayTutorial?: () => void;
}

/** Shared How-to-Play tactical briefing accessible from both Main Menu and Pause screens. */
export function FieldManualModal({ onClose, onReplayTutorial }: FieldManualModalProps) {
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
        aria-labelledby="howto-modal-title"
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className="irn-plate relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#2B323F] p-5 sm:p-7"
      >
        <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-1.5 border-b border-[#2B323F]" />

        <div className="mt-1 flex items-start justify-between gap-4">
          <div>
            <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#72B9B8] uppercase">
              Operations Briefing // Tactical Manual
            </div>
            <h2
              id="howto-modal-title"
              className="mt-0.5 font-display text-3xl font-bold tracking-wide text-[#EDE8DC] uppercase"
            >
              How to Play
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close how to play"
            className="flex h-9 w-9 items-center justify-center rounded border border-[#2B323F] bg-[#0D0F13] text-[#A6A094] transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded border border-[#2B323F] bg-[#101319] p-3.5">
              <div className="font-mono text-[11px] font-semibold tracking-wider text-[#72B9B8] uppercase">
                01 // Movement & Aiming
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A6A094]">
                Drive your unit with <strong className="font-mono text-[#EDE8DC]">WASD</strong> or{' '}
                <strong className="font-mono text-[#EDE8DC]">Arrow Keys</strong> (or the left touch
                pad on mobile). Aim your twin-rail turret directly with the{' '}
                <strong className="font-mono text-[#EDE8DC]">Mouse Pointer</strong>.
              </p>
            </div>

            <div className="rounded border border-[#2B323F] bg-[#101319] p-3.5">
              <div className="font-mono text-[11px] font-semibold tracking-wider text-[#E5AA56] uppercase">
                02 // Manual & Auto-Fire Modes
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A6A094]">
                In <strong className="font-mono text-[#EDE8DC]">Manual</strong> mode (default), hold{' '}
                <strong className="font-mono text-[#EDE8DC]">Left Click</strong> or{' '}
                <strong className="font-mono text-[#EDE8DC]">Space</strong> to fire. Switch to{' '}
                <strong className="font-mono text-[#72B9B8]">Auto-Fire</strong> anytime in HUD or
                Settings to lock onto the nearest threat automatically.
              </p>
            </div>

            <div className="rounded border border-[#2B323F] bg-[#101319] p-3.5">
              <div className="font-mono text-[11px] font-semibold tracking-wider text-[#AD8AE4] uppercase">
                03 // XP Shards & Upgrades
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A6A094]">
                Destroyed hostiles drop violet containment shards. Enter magnetic pickup range to
                charge your core, level up, and choose 1 of 3 equipment modules with{' '}
                <strong className="font-mono text-[#EDE8DC]">1 / 2 / 3</strong>.
              </p>
            </div>

            <div className="rounded border border-[#2B323F] bg-[#101319] p-3.5">
              <div className="font-mono text-[11px] font-semibold tracking-wider text-[#C24B45] uppercase">
                04 // Abilities, Warden & Hazards
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A6A094]">
                Activate operator skills with <strong className="font-mono text-[#EDE8DC]">Shift / E / Right-Click</strong>.
                Watch for <strong className="font-mono text-[#E5AA56]">telegraphed laser locks</strong>,
                <strong className="font-mono text-[#72B9B8]"> reactor & pylon discharges</strong> (which damage hostiles too),
                and the <strong className="font-mono text-[#C24B45]">Reactor Warden</strong> boss on Wave 3 milestones.
              </p>
            </div>
          </div>

          {/* Hostile Machine Classification */}
          <div className="rounded border border-[#2B323F] bg-[#101319] p-4">
            <div className="mb-3 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#D98A2B] uppercase">
              Hostile Machines & Threat Intelligence Bestiary
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-start gap-3 rounded border border-[#2B323F]/80 bg-[#0B0D11] p-3">
                <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
                  <polygon points="18,6 28,11 23,14 18,11" fill="#252B36" stroke="#C24B45" strokeWidth="1.2" />
                  <polygon points="18,26 28,21 23,18 18,21" fill="#252B36" stroke="#C24B45" strokeWidth="1.2" />
                  <polygon points="22,16 16,7 6,10 4,16 6,22 16,25" fill="#232934" stroke="#737D8F" strokeWidth="1.3" />
                  <rect x="16" y="13" width="3" height="6" fill="#D98A2B" />
                </svg>
                <div>
                  <div className="text-xs font-semibold text-[#EDE8DC]">Stalker</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-[#A6A094]">
                    Relentless pursuit unit with steady flanking stride.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded border border-[#2B323F]/80 bg-[#0B0D11] p-3">
                <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
                  <polygon
                    points="27,16 17,6 6,9 11,14 5,16 11,18 6,23 17,26"
                    fill="#202630"
                    stroke="#D96B52"
                    strokeWidth="1.4"
                  />
                  <circle cx="17" cy="16" r="2.3" fill="#F0BE74" />
                </svg>
                <div>
                  <div className="text-xs font-semibold text-[#EDE8DC]">Rusher</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-[#A6A094]">
                    High-speed attack drone that lunges when closing in.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded border border-[#2B323F]/80 bg-[#0B0D11] p-3">
                <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
                  <rect x="6" y="6" width="18" height="20" rx="3" fill="#242B36" stroke="#7B8698" strokeWidth="1.5" />
                  <polygon points="21,6 28,11 28,21 21,26" fill="#2B323E" stroke="#C24B45" strokeWidth="1.5" />
                  <circle cx="15" cy="16" r="4.5" fill="#D98A2B" />
                </svg>
                <div>
                  <div className="text-xs font-semibold text-[#EDE8DC]">Brute & Elites</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-[#A6A094]">
                    Armoured assault frames; Elites carry amber-violet rings & drop rich shards.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          {onReplayTutorial && (
            <button
              type="button"
              onClick={onReplayTutorial}
              className="inline-flex h-10 items-center justify-center gap-2 rounded border border-[#2B323F] bg-[#0D0F13] px-4 font-mono text-xs font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#EDE8DC]/40"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#D98A2B]" />
              <span>Reset Field Tutorial</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 min-h-10 shrink-0 items-center justify-center rounded border border-[#4D9A9B]/60 bg-[#4D9A9B] font-display text-base font-bold tracking-wider text-[#0D0F13] uppercase transition-colors hover:bg-[#72B9B8] sm:flex-1"
          >
            Acknowledge
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
