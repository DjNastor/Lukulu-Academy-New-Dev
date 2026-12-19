import { useState } from 'react';
import { ArrowRight, Check, ChevronDown, Minus } from 'lucide-react';
import { PRICING_TIERS } from '../data/curriculum';
import type { PricingTier } from '../types/academy';

interface PricingTiersSectionProps {
  onSelectTier: (tierId: PricingTier['id']) => void;
}

const CONCISE_INCLUDES: Record<PricingTier['id'], string[]> = {
  'fl-studio-production': [
    '4 modules · 10 guided lessons',
    'Lukulu DAW Simulator & M01–M08 studio labs',
    'Workflow & Windows/Mac Shortcuts PDF guides',
    'Cloud saves, WAV export & certificate eligibility',
  ],
  'combined-programme': [
    'Both full tracks (8 modules · 17 lessons)',
    'All M01–M08 studio labs & 3 business simulators',
    'Every PDF guide, checklist & Google Classroom sync',
    'Instructor feedback & unified completion certificate',
  ],
  'music-business': [
    '4 modules · 7 guided lessons',
    'Split Sheet, Release Plan & SA CMO simulators',
    'Copyright, royalties & distribution guides',
    'Feedback, Classroom sync & certificate eligibility',
  ],
};

const COMPARISON_ROWS: { label: string; prod: boolean; master: boolean; biz: boolean }[] = [
  { label: 'FL Studio Production (4 modules · 10 lessons)', prod: true, master: true, biz: false },
  { label: 'Lukulu DAW Simulator & M01–M08 Labs', prod: true, master: true, biz: false },
  { label: 'Workflow & Shortcuts PDF Guides', prod: true, master: true, biz: false },
  { label: 'Cloud Saves & Stereo WAV Export', prod: true, master: true, biz: false },
  { label: 'Music Business (4 modules · 7 lessons)', prod: false, master: true, biz: true },
  { label: 'Split Sheet, Release & SA CMO Simulators', prod: false, master: true, biz: true },
  { label: 'Classroom, Feedback & Certificate Eligibility', prod: true, master: true, biz: true },
  { label: 'Bundle Savings (Save R2,000)', prod: false, master: true, biz: false },
];

export function PricingTiersSection({ onSelectTier }: PricingTiersSectionProps) {
  const [showCompare, setShowCompare] = useState(false);

  return (
    <div className="space-y-8">
      <div className="max-w-xl">
        <p className="text-xs font-semibold text-[#8E632D] mb-2">Tuition</p>
        <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#1A1917] mb-2">
          Simple pricing, built for full value
        </h2>
        <p className="text-sm text-[#57524A] leading-relaxed">
          Remote and self-paced. Choose your track on the application form — no online payment charged upfront.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {PRICING_TIERS.map((tier) => {
          const isFeatured = Boolean(tier.featured);
          const items = CONCISE_INCLUDES[tier.id] ?? tier.includes.slice(0, 4);
          return (
            <article
              key={tier.id}
              className={`rounded-2xl p-7 flex flex-col card-tactile ${
                isFeatured
                  ? 'surface-console-card text-[#FAF7F2] border border-[#C9964B]/60 shadow-[0_18px_40px_-20px_rgba(26,25,23,0.55)]'
                  : 'surface-paper-card text-[#1A1917] border border-[#E4DCD0] hover:border-[#CFC4B4]'
              }`}
            >
              <div className="mb-5">
                <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                  <span className={isFeatured ? 'text-[#D6B076] font-medium' : 'text-[#8E632D] font-medium'}>
                    {tier.duration} · Self-paced
                  </span>
                  {isFeatured && (
                    <span className="text-[11px] font-semibold tracking-wide text-[#E2BD82]">
                      Best Value
                    </span>
                  )}
                </div>
                <h3 className={`font-display text-2xl font-semibold ${isFeatured ? 'text-white' : 'text-[#1A1917]'}`}>
                  {tier.name}
                </h3>
                <p className={`text-xs mt-1 ${isFeatured ? 'text-[#CFC7BB]' : 'text-[#57524A]'}`}>
                  {tier.subtitle}
                </p>
              </div>

              <div className={`pb-5 mb-5 border-b ${isFeatured ? 'border-white/12' : 'border-[#EAE2D6]'}`}>
                <p className={`font-mono text-4xl font-semibold tabular-nums ${isFeatured ? 'text-white' : 'text-[#1A1917]'}`}>
                  {tier.price}
                </p>
                <p className={`text-xs mt-1.5 ${isFeatured ? 'text-[#D6B076] font-medium' : 'text-[#7A7368]'}`}>
                  {isFeatured ? 'Save R2,000 vs. separate tracks' : 'Once-off tuition'}
                </p>
              </div>

              <ul className="space-y-3 text-sm mb-8 flex-1">
                {items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check
                      className={`w-4 h-4 shrink-0 mt-0.5 ${isFeatured ? 'text-[#D6B076]' : 'text-[#8E632D]'}`}
                    />
                    <span className={isFeatured ? 'text-[#EAE3D8]' : 'text-[#3F3A34]'}>{item}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => onSelectTier(tier.id)}
                className={`w-full py-3 px-4 text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  isFeatured
                    ? 'bg-gradient-to-b from-[#D7A960] to-[#B9863B] text-[#1A1917] hover:brightness-105'
                    : 'bg-[#FAF7F2] border border-[#CFC4B4] text-[#1A1917] hover:border-[#8E632D] hover:bg-[#F3EDE2]'
                }`}
              >
                {tier.ctaLabel}
                <ArrowRight className="w-4 h-4" />
              </button>
            </article>
          );
        })}
      </div>

      {/* Progressive disclosure comparison table */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setShowCompare((v) => !v)}
          aria-expanded={showCompare}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#57524A] hover:text-[#1A1917] transition-colors cursor-pointer py-1"
        >
          <span>{showCompare ? 'Hide tier comparison' : 'Compare all tier features'}</span>
          <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${showCompare ? 'rotate-180' : ''}`} />
        </button>

        {showCompare && (
          <div className="mt-4 surface-paper-card border border-[#E4DCD0] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF7F2] text-xs text-[#57524A] border-b border-[#E4DCD0]">
                  <tr>
                    <th className="py-3 px-6 font-medium">Included</th>
                    <th className="py-3 px-4 font-medium text-center whitespace-nowrap">FL Studio</th>
                    <th className="py-3 px-4 font-semibold text-center text-[#8E632D] whitespace-nowrap">Master</th>
                    <th className="py-3 px-4 font-medium text-center whitespace-nowrap">Business</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE6DA] text-xs tabular-nums">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.label} className="hover:bg-[#FAF7F2]/60 transition-colors">
                      <td className="py-3 px-6 text-[#1A1917] font-medium">{row.label}</td>
                      <td className="py-3 px-4 text-center">
                        {row.prod ? (
                          <Check className="w-4 h-4 text-[#8E632D] mx-auto" />
                        ) : (
                          <Minus className="w-4 h-4 text-[#CFC4B4] mx-auto" />
                        )}
                      </td>
                      <td className="py-3 px-4 text-center bg-[#F5ECE0]/45">
                        {row.master ? (
                          <Check className="w-4 h-4 text-[#1A1917] mx-auto" />
                        ) : (
                          <Minus className="w-4 h-4 text-[#CFC4B4] mx-auto" />
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {row.biz ? (
                          <Check className="w-4 h-4 text-[#8E632D] mx-auto" />
                        ) : (
                          <Minus className="w-4 h-4 text-[#CFC4B4] mx-auto" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
