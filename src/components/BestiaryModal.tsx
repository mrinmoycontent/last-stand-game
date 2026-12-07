import { Crosshair, Lock, Radar, ShieldAlert, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { soundEngine } from '../game/audio/SoundEngine';
import { BESTIARY_ENTRIES, BESTIARY_ORDER } from '../game/config/bestiary';
import { loadBestiary } from '../game/storage/bestiary';
import type { BestiaryId, ThreatLevel } from '../game/types';
import { EnemyArtworkSvg } from './EnemyArtworkSvg';

interface BestiaryModalProps {
  onClose: () => void;
}

const THREAT_BADGE_STYLES: Record<ThreatLevel, string> = {
  LOW: 'border-[#4D9A9B]/60 bg-[#4D9A9B]/15 text-[#72B9B8]',
  MODERATE: 'border-[#D98A2B]/65 bg-[#D98A2B]/15 text-[#E5AA56]',
  HIGH: 'border-[#C24B45]/70 bg-[#C24B45]/18 text-[#F3D4CC]',
  EXTREME: 'border-[#8B64C7]/75 bg-[#8B64C7]/20 text-[#E9DDF8]',
  APEX: 'border-[#C24B45] bg-[#C24B45]/28 text-[#EDE8DC]',
};

export function BestiaryModal({ onClose }: BestiaryModalProps) {
  const [store] = useState(() => loadBestiary());
  const [selectedId, setSelectedId] = useState<BestiaryId>('stalker');

  const discoveredCount = BESTIARY_ORDER.filter((id) => store.entries[id]?.discovered).length;
  const activeDef = BESTIARY_ENTRIES[selectedId];
  const activeRecord = store.entries[selectedId];
  const isDiscovered = Boolean(activeRecord?.discovered);

  const handleSelectEntry = (id: BestiaryId) => {
    setSelectedId(id);
    if (store.entries[id]?.discovered) {
      soundEngine.playDiscovery();
    } else {
      soundEngine.playUiClick();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070A]/86 p-3 backdrop-blur-sm sm:p-6"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bestiary-title"
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className="irn-plate relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-[#2B323F] p-5 sm:p-6"
      >
        <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-1.5 border-b border-[#2B323F]" />

        {/* Header */}
        <div className="mt-1 flex items-start justify-between gap-4 border-b border-[#2B323F] pb-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.2em] text-[#D98A2B] uppercase">
              <Radar className="h-3.5 w-3.5" />
              <span>Facility-09 // Threat Intelligence</span>
            </div>
            <h2
              id="bestiary-title"
              className="mt-0.5 font-display text-3xl font-bold tracking-wide text-[#EDE8DC] uppercase"
            >
              Hostile Bestiary ({discoveredCount}/{BESTIARY_ORDER.length})
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close bestiary"
            className="flex h-9 w-9 items-center justify-center rounded border border-[#2B323F] bg-[#0D0F13] text-[#A6A094] transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Selector + Dossier Grid */}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Left: Hostile Index List */}
          <div className="space-y-2 md:col-span-5">
            {BESTIARY_ORDER.map((id) => {
              const def = BESTIARY_ENTRIES[id];
              const rec = store.entries[id];
              const unlocked = Boolean(rec?.discovered);
              const selected = selectedId === id;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectEntry(id)}
                  className={`flex w-full items-center gap-3 rounded border p-2.5 text-left transition-all ${
                    selected
                      ? 'border-[#D98A2B] bg-[#D98A2B]/12'
                      : 'border-[#2B323F] bg-[#0D1015] hover:border-[#EDE8DC]/30'
                  }`}
                >
                  <EnemyArtworkSvg id={id} locked={!unlocked} className="h-12 w-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-display text-base font-bold tracking-wide text-[#EDE8DC] uppercase">
                        {unlocked ? def.name : 'CLASSIFIED'}
                      </span>
                      {!unlocked ? (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#6B7687]" />
                      ) : (
                        <span className="shrink-0 font-mono text-[10px] text-[#A6A094] tabular-nums">
                          {rec.defeats} KILLS
                        </span>
                      )}
                    </div>
                    <div className="truncate font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
                      {unlocked ? def.code : `RECON LOCKED // ${def.id.toUpperCase()}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Selected Dossier Detail */}
          <div className="rounded border border-[#2B323F] bg-[#0B0E13] p-4 md:col-span-7">
            {!isDiscovered ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
                <EnemyArtworkSvg id={selectedId} locked className="h-24 w-24" />
                <div className="mt-4 inline-flex items-center gap-1.5 rounded border border-[#2B323F] bg-[#14171D] px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.2em] text-[#A6A094] uppercase">
                  <Lock className="h-3 w-3 text-[#D98A2B]" />
                  <span>Signal Unverified</span>
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold tracking-wider text-[#EDE8DC] uppercase">
                  Classified Silhouette
                </h3>
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#A6A094]">
                  {activeDef.silhouetteHint} Encounter this unit in active combat to unlock full
                  telemetry and weakness schematics.
                </p>
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#2B323F] pb-3">
                  <div className="flex items-center gap-3.5">
                    <EnemyArtworkSvg id={selectedId} className="h-20 w-20 shrink-0" />
                    <div>
                      <div className="font-mono text-[10px] font-semibold tracking-[0.18em] text-[#A6A094] uppercase">
                        {activeDef.code}
                      </div>
                      <h3 className="font-display text-2xl font-bold tracking-wide text-[#EDE8DC] uppercase">
                        {activeDef.name}
                      </h3>
                      <div className="text-xs text-[#A6A094]">{activeDef.classification}</div>
                    </div>
                  </div>

                  <span
                    className={`rounded border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.16em] uppercase ${THREAT_BADGE_STYLES[activeDef.threatLevel]}`}
                  >
                    THREAT: {activeDef.threatLevel}
                  </span>
                </div>

                {/* Encounter & Defeat Counters */}
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded border border-[#2B323F] bg-[#12161E] px-2.5 py-1.5">
                    <div className="font-mono text-[9px] text-[#A6A094] uppercase">Defeats</div>
                    <div className="font-mono text-sm font-bold text-[#E5AA56] tabular-nums">
                      {activeRecord.defeats}
                    </div>
                  </div>
                  <div className="rounded border border-[#2B323F] bg-[#12161E] px-2.5 py-1.5">
                    <div className="font-mono text-[9px] text-[#A6A094] uppercase">Encounters</div>
                    <div className="font-mono text-sm font-bold text-[#EDE8DC] tabular-nums">
                      {activeRecord.encounters}
                    </div>
                  </div>
                  <div className="rounded border border-[#2B323F] bg-[#12161E] px-2.5 py-1.5">
                    <div className="font-mono text-[9px] text-[#A6A094] uppercase">Chassis</div>
                    <div className="font-mono text-[11px] leading-tight font-semibold text-[#72B9B8]">
                      {activeDef.baseStats.armor}
                    </div>
                  </div>
                  <div className="rounded border border-[#2B323F] bg-[#12161E] px-2.5 py-1.5">
                    <div className="font-mono text-[9px] text-[#A6A094] uppercase">Speed</div>
                    <div className="font-mono text-[11px] leading-tight font-semibold text-[#EDE8DC]">
                      {activeDef.baseStats.speed}
                    </div>
                  </div>
                </div>

                {/* Behaviour */}
                <div className="mt-3">
                  <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#72B9B8] uppercase">
                    Observed Behaviour
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#EDE8DC]/85">
                    {activeDef.behaviour}
                  </p>
                </div>

                {/* Attack Patterns */}
                <div className="mt-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#C24B45] uppercase">
                    <ShieldAlert className="h-3 w-3" />
                    <span>Attack Patterns</span>
                  </div>
                  <ul className="mt-1 space-y-1">
                    {activeDef.attackPatterns.map((pattern) => (
                      <li key={pattern} className="text-xs leading-snug text-[#A6A094]">
                        • {pattern}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Tactical Tips */}
                <div className="mt-3 rounded border border-[#4D9A9B]/35 bg-[#10161B] p-2.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#D98A2B] uppercase">
                    <Crosshair className="h-3 w-3" />
                    <span>Tactical Countermeasures</span>
                  </div>
                  <ul className="mt-1 space-y-1">
                    {activeDef.tacticalTips.map((tip) => (
                      <li key={tip} className="text-xs leading-snug text-[#EDE8DC]/85">
                        → {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex h-10 w-full items-center justify-center rounded border border-[#E5AA56]/50 bg-[#D98A2B] font-display text-base font-bold tracking-wider text-[#0D0F13] uppercase transition-colors hover:bg-[#E5AA56]"
        >
          Close Intelligence Dossier
        </button>
      </motion.div>
    </motion.div>
  );
}
