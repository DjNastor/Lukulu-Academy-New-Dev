import { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Coins, FileSpreadsheet, Plus, Trash2 } from 'lucide-react';

interface SplitRow {
  id: string;
  name: string;
  role: string;
  publishingPct: number;
  masterPct: number;
}

const RELEASE_MILESTONES = [
  { id: 'm1', week: 'Week -4', task: 'Master WAV (16/24-bit), artwork (3000×3000px), and signed split sheet locked' },
  { id: 'm2', week: 'Week -3', task: 'Upload to distributor (e.g. Symphonic), verify ISRC/UPC & pitch editorial playlists' },
  { id: 'm3', week: 'Week -2', task: 'Deliver EPK, radio/DJ servicing, and teaser audio clips' },
  { id: 'm4', week: 'Week -1', task: 'Pre-save link live, schedule release-day posts and visuals' },
  { id: 'm5', week: 'Release Day', task: 'Verify live links across stores & register work with SAMRO, CAPASSO, and SAMPRA' },
  { id: 'm6', week: 'Week +2', task: 'Review streaming analytics, thank supporters, and log metadata in label archive' },
];

export function MusicBusinessLabs() {
  const [activeLab, setActiveLab] = useState<'splits' | 'calendar' | 'royalties'>('splits');

  // Lab 1: Split Sheet Calculator
  const [splits, setSplits] = useState<SplitRow[]>([
    { id: 's1', name: 'Lead Artist / Writer', role: 'Songwriter & Vocalist', publishingPct: 50, masterPct: 60 },
    { id: 's2', name: 'Producer', role: 'Beatmaker & Arranger', publishingPct: 50, masterPct: 40 },
  ]);
  const pubTotal = useMemo(() => splits.reduce((sum, r) => sum + (Number(r.publishingPct) || 0), 0), [splits]);
  const masterTotal = useMemo(() => splits.reduce((sum, r) => sum + (Number(r.masterPct) || 0), 0), [splits]);

  // Lab 2: 4-Week Release Calendar Builder
  const [checkedMilestones, setCheckedMilestones] = useState<Set<string>>(new Set(['m1']));
  const [releaseTitle, setReleaseTitle] = useState('Midnight in Maboneng (Single)');
  const [releaseDate, setReleaseDate] = useState('');

  // Lab 3: Royalty & South African CMO Simulator
  const [grossRevenueZar, setGrossRevenueZar] = useState<number>(10000);
  const [labelSharePct, setLabelSharePct] = useState<number>(30);
  const artistMasterZar = Math.round(grossRevenueZar * ((100 - labelSharePct) / 100));
  const labelMasterZar = grossRevenueZar - artistMasterZar;

  const exportSplitSheet = () => {
    const lines = [
      `# Lukulu Academy — Song Split Sheet Draft`,
      ``,
      `Publishing Total: ${pubTotal}%`,
      `Master Total: ${masterTotal}%`,
      ``,
      `| Contributor | Role | Publishing % | Master % |`,
      `| --- | --- | ---: | ---: |`,
      ...splits.map((s) => `| ${s.name} | ${s.role} | ${s.publishingPct}% | ${s.masterPct}% |`),
      ``,
      `Note: Educational draft template only — verify final agreements with a qualified music attorney.`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lukulu-split-sheet-draft.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  return (
    <div className="pt-8 border-t border-[#E4DCD0] space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#8E632D] mb-1">Music Business Practical Simulations</p>
          <h3 className="font-display text-2xl font-semibold text-[#1A1917]">
            Interactive Label &amp; Rights Labs
          </h3>
          <p className="text-sm text-[#57524A]">
            Practise split sheets, release checklists, and South African royalty allocation hands-on.
          </p>
        </div>

        <div className="inline-flex bg-[#F3EDE2] border border-[#E4DCD0] rounded-lg p-1 text-xs">
          {[
            { id: 'splits', label: 'Split Sheet', icon: FileSpreadsheet },
            { id: 'calendar', label: 'Release Plan', icon: CalendarDays },
            { id: 'royalties', label: 'Royalty Lab', icon: Coins },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveLab(tab.id as 'splits' | 'calendar' | 'royalties')}
                className={`px-3 py-1.5 rounded-md inline-flex items-center gap-1.5 font-medium cursor-pointer transition-colors ${
                  activeLab === tab.id ? 'bg-[#FFFFFF] text-[#1A1917] shadow-xs' : 'text-[#57524A] hover:text-[#1A1917]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-[#8E632D]" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* LAB 1: Split Sheet Calculator */}
      {activeLab === 'splits' && (
        <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-display text-lg font-semibold text-[#1A1917]">Split Sheet Validator</h4>
              <p className="text-xs text-[#57524A]">
                Both Publishing (composition) and Master (sound recording) totals must equal exactly 100%.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className={pubTotal === 100 ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                Pub: {pubTotal}%
              </span>
              <span className={masterTotal === 100 ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                Master: {masterTotal}%
              </span>
            </div>
          </div>

          <div className="space-y-2.5 overflow-x-auto">
            {splits.map((row) => (
              <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center min-w-[540px]">
                <input
                  type="text"
                  value={row.name}
                  onChange={(e) =>
                    setSplits((prev) => prev.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r)))
                  }
                  className="sm:col-span-4 px-3 py-2 border border-[#E4DCD0] rounded-lg text-xs bg-[#FAF7F2]"
                  placeholder="Contributor name"
                />
                <input
                  type="text"
                  value={row.role}
                  onChange={(e) =>
                    setSplits((prev) => prev.map((r) => (r.id === row.id ? { ...r, role: e.target.value } : r)))
                  }
                  className="sm:col-span-3 px-3 py-2 border border-[#E4DCD0] rounded-lg text-xs bg-[#FAF7F2]"
                  placeholder="Role"
                />
                <label className="sm:col-span-2 flex items-center gap-1 text-xs">
                  <span className="text-[#787166]">Pub</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={row.publishingPct}
                    onChange={(e) =>
                      setSplits((prev) =>
                        prev.map((r) => (r.id === row.id ? { ...r, publishingPct: Number(e.target.value) } : r))
                      )
                    }
                    className="w-full px-2 py-2 border border-[#E4DCD0] rounded-lg text-xs bg-[#FAF7F2] font-mono"
                  />
                </label>
                <label className="sm:col-span-2 flex items-center gap-1 text-xs">
                  <span className="text-[#787166]">Mst</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={row.masterPct}
                    onChange={(e) =>
                      setSplits((prev) =>
                        prev.map((r) => (r.id === row.id ? { ...r, masterPct: Number(e.target.value) } : r))
                      )
                    }
                    className="w-full px-2 py-2 border border-[#E4DCD0] rounded-lg text-xs bg-[#FAF7F2] font-mono"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setSplits((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== row.id) : prev))}
                  className="sm:col-span-1 p-2 text-[#787166] hover:text-red-600 cursor-pointer"
                  aria-label="Remove contributor"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4DCD0]">
            <button
              type="button"
              onClick={() =>
                setSplits((prev) => [
                  ...prev,
                  { id: `s-${Date.now()}`, name: 'Featured Artist', role: 'Co-Writer', publishingPct: 0, masterPct: 0 },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#E4DCD0] hover:border-[#8E632D] rounded-lg text-xs font-medium text-[#1A1917] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#8E632D]" />
              Add Contributor
            </button>
            <button
              type="button"
              disabled={pubTotal !== 100 || masterTotal !== 100}
              onClick={exportSplitSheet}
              className="px-4 py-2 bg-[#1A1917] text-[#FAF7F2] disabled:opacity-40 hover:bg-[#8E632D] rounded-lg text-xs font-semibold cursor-pointer"
            >
              Export Validated Draft (.md)
            </button>
          </div>
        </div>
      )}

      {/* LAB 2: Release Calendar Builder */}
      {activeLab === 'calendar' && (
        <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block text-xs">
              <span className="text-[#57524A] block mb-1">Single / EP Title</span>
              <input
                type="text"
                value={releaseTitle}
                onChange={(e) => setReleaseTitle(e.target.value)}
                className="w-full px-3 py-2 border border-[#E4DCD0] rounded-lg bg-[#FAF7F2] text-[#1A1917]"
              />
            </label>
            <label className="block text-xs">
              <span className="text-[#57524A] block mb-1">Target Release Date</span>
              <input
                type="date"
                value={releaseDate}
                onChange={(e) => setReleaseDate(e.target.value)}
                className="w-full px-3 py-2 border border-[#E4DCD0] rounded-lg bg-[#FAF7F2] text-[#1A1917]"
              />
            </label>
          </div>

          <div className="space-y-2">
            {RELEASE_MILESTONES.map((m) => {
              const done = checkedMilestones.has(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setCheckedMilestones((prev) => {
                      const next = new Set(prev);
                      if (next.has(m.id)) next.delete(m.id);
                      else next.add(m.id);
                      return next;
                    })
                  }
                  className={`w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    done ? 'bg-[#F5ECE0] border-[#8E632D]/50' : 'bg-[#FAF7F2] border-[#E4DCD0]'
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${done ? 'text-[#8E632D]' : 'text-[#C7BEB0]'}`}
                  />
                  <div className="text-xs">
                    <span className="font-mono font-semibold text-[#8E632D] mr-2">{m.week}</span>
                    <span className={done ? 'text-[#57524A] line-through' : 'text-[#1A1917]'}>{m.task}</span>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#57524A]">
            {releaseTitle}: <strong className="text-[#1A1917]">{checkedMilestones.size}/{RELEASE_MILESTONES.length}</strong> launch milestones ready
            {releaseDate ? ` for ${releaseDate}.` : '.'}
          </p>
        </div>
      )}

      {/* LAB 3: Royalty & South African CMO Simulator */}
      {activeLab === 'royalties' && (
        <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block text-xs">
              <span className="text-[#57524A] block mb-1">Simulated Gross Master Statement (ZAR)</span>
              <input
                type="number"
                min={0}
                step={500}
                value={grossRevenueZar}
                onChange={(e) => setGrossRevenueZar(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 border border-[#E4DCD0] rounded-lg bg-[#FAF7F2] font-mono"
              />
            </label>
            <label className="block text-xs">
              <span className="text-[#57524A] block mb-1">Label / Distribution Split ({labelSharePct}%)</span>
              <input
                type="range"
                min={0}
                max={80}
                value={labelSharePct}
                onChange={(e) => setLabelSharePct(Number(e.target.value))}
                className="w-full accent-[#8E632D] mt-2"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg p-4">
              <p className="text-xs text-[#787166]">Artist / Creator Master Payout</p>
              <p className="font-mono text-2xl font-semibold text-[#1A1917]">R{artistMasterZar.toLocaleString()}</p>
            </div>
            <div className="bg-[#F3EDE2] border border-[#E4DCD0] rounded-lg p-4">
              <p className="text-xs text-[#787166]">Label / Distributor Share</p>
              <p className="font-mono text-2xl font-semibold text-[#8E632D]">R{labelMasterZar.toLocaleString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            {[
              { org: 'SAMRO', desc: 'Performing rights (broadcast & live composition royalties).' },
              { org: 'CAPASSO', desc: 'Mechanical & digital reproduction rights for songwriters.' },
              { org: 'SAMPRA', desc: 'Needletime / neighbouring rights for labels & performers.' },
              { org: 'RISA', desc: 'ISRC standards and South African recording industry body.' },
            ].map((item) => (
              <div key={item.org} className="bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg p-3">
                <p className="font-semibold text-[#8E632D] mb-1">{item.org}</p>
                <p className="text-[#57524A] leading-snug">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
