import { ArrowRight, Check, Minus } from 'lucide-react';
import { PRICING_TIERS } from '../data/curriculum';
import type { PricingTier } from '../types/academy';

interface PricingTiersSectionProps {
  onSelectTier: (tierId: PricingTier['id']) => void;
}

const COMPARISON_ROWS: { label: string; prod: boolean; master: boolean; biz: boolean }[] = [
  { label: 'FL Studio Production (4 modules · 10 guided lessons)', prod: true, master: true, biz: false },
  { label: 'Lukulu DAW Simulator & M01–M08 Guided Studio Labs', prod: true, master: true, biz: false },
  { label: '10-Step Workflow & Windows/Mac Shortcuts PDF Guides', prod: true, master: true, biz: false },
  { label: 'Cloud Project Saves, Stem Mixer & Stereo WAV Export', prod: true, master: true, biz: false },
  { label: 'Music Business Curriculum (4 modules · 7 guided lessons)', prod: false, master: true, biz: true },
  { label: 'Split Sheet, Release Plan & SA CMO Royalty Simulators', prod: false, master: true, biz: true },
  { label: 'Instructor Feedback, Google Classroom & Certificate Eligibility', prod: true, master: true, biz: true },
  { label: 'Unified Production-to-Release Savings (Save R2,000)', prod: false, master: true, biz: false },
];

export function PricingTiersSection({ onSelectTier }: PricingTiersSectionProps) {
  return (
    <div className="space-y-10">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold text-[#8E632D] mb-2">Smart Enrolment Tiers</p>
        <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#1A1917] mb-3">
          Choose a focused track — or master both and save R2,000
        </h2>
        <p className="text-sm lg:text-base text-[#57524A] leading-relaxed">
          All tiers are remote and self-paced. No automated payment is charged online — choose your
          preferred tier on the application form for manual admissions review.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {PRICING_TIERS.map((tier) => {
          const isFeatured = Boolean(tier.featured);
          return (
            <article
              key={tier.id}
              className={`rounded-xl p-7 flex flex-col transition-colors ${
                isFeatured
                  ? 'bg-[#1A1917] text-[#FAF7F2] border-2 border-[#B08448] shadow-sm'
                  : 'bg-white text-[#1A1917] border border-[#E4DCD0]'
              }`}
            >
              <div className="mb-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className={`text-xs font-semibold ${isFeatured ? 'text-[#C9964B]' : 'text-[#8E632D]'}`}>
                    {tier.duration} · {tier.format}
                  </p>
                  {isFeatured && (
                    <span className="text-[11px] font-semibold tracking-wide text-[#C9964B]">
                      Best Value
                    </span>
                  )}
                </div>
                <h3 className={`font-display text-2xl font-semibold ${isFeatured ? 'text-white' : 'text-[#1A1917]'}`}>
                  {tier.name}
                </h3>
                <p className={`text-xs mt-1 ${isFeatured ? 'text-[#D6CEC2]' : 'text-[#57524A]'}`}>
                  {tier.subtitle}
                </p>
              </div>

              <div className={`pb-5 mb-5 border-b ${isFeatured ? 'border-[#332E28]' : 'border-[#E4DCD0]'}`}>
                <p className={`font-mono text-4xl font-semibold tabular-nums ${isFeatured ? 'text-white' : 'text-[#1A1917]'}`}>
                  {tier.price}
                </p>
                {tier.savingsNote ? (
                  <p className="text-xs text-[#C9964B] font-medium mt-1.5">{tier.savingsNote}</p>
                ) : (
                  <p className="text-xs text-[#7A7368] mt-1.5">Once-off track tuition</p>
                )}
              </div>

              <ul className="space-y-2.5 text-sm mb-8 flex-1">
                {tier.includes.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check
                      className={`w-4 h-4 shrink-0 mt-0.5 ${isFeatured ? 'text-[#C9964B]' : 'text-[#8E632D]'}`}
                    />
                    <span className={isFeatured ? 'text-[#EAE3D8]' : 'text-[#3F3A34]'}>{item}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => onSelectTier(tier.id)}
                className={`w-full py-3 text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  isFeatured
                    ? 'bg-[#C9964B] text-[#1A1917] hover:bg-[#D9A75B]'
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

      {/* Compact Comparison Table */}
      <div className="bg-white border border-[#E4DCD0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4DCD0] flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-[#1A1917]">
            Tier Comparison at a Glance
          </h3>
          <p className="text-xs text-[#8E632D] font-medium">
            Separate total: R12,000 · Combined Master Programme: R10,000 (Save R2,000)
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF7F2] text-xs text-[#57524A] border-b border-[#E4DCD0]">
              <tr>
                <th className="py-3 px-6 font-medium">Included Value</th>
                <th className="py-3 px-4 font-medium text-center">FL Studio (R6,500)</th>
                <th className="py-3 px-4 font-semibold text-center text-[#8E632D]">Master (R10,000)</th>
                <th className="py-3 px-4 font-medium text-center">Business (R5,500)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DCD0] text-xs">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.label}>
                  <td className="py-3 px-6 text-[#1A1917] font-medium">{row.label}</td>
                  <td className="py-3 px-4 text-center">
                    {row.prod ? (
                      <Check className="w-4 h-4 text-[#8E632D] mx-auto" />
                    ) : (
                      <Minus className="w-4 h-4 text-[#CFC4B4] mx-auto" />
                    )}
                  </td>
                  <td className="py-3 px-4 text-center bg-[#FAF7F2]/60">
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
    </div>
  );
}
