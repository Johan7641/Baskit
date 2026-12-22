import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Flame,
  Minus,
  Plus,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { CUISINE_IMAGES } from '../data/media';
import { STORES } from '../data/stores';
import { formatINR } from '../domain/engine';
import {
  APPLIANCE_LABELS,
  ApplianceId,
  CUISINE_GROUPS,
  CUISINE_LABELS,
  CuisineId,
  DAYS_OF_WEEK,
  DayOfWeek,
  DIET_LABELS,
  DietType,
  MEAL_SLOT_LABELS,
  MealSlot,
  PrepTimeFilter,
  StoreId,
  WizardDraft,
} from '../domain/types';
import { BaskitImage } from './BaskitImage';
import { BaskitLoader } from './BaskitLoader';
import { StoreBadge } from './StoreBadge';

interface PlanWizardProps {
  onCancel: () => void;
  onComplete: (draft: WizardDraft) => void;
}

const TOTAL_INPUT_STEPS = 9;

export function PlanWizard({ onCancel, onComplete }: PlanWizardProps) {
  const [step, setStep] = useState(1);
  const [storeQuery, setStoreQuery] = useState('');
  const [cuisineQuery, setCuisineQuery] = useState('');
  const [buildPhase, setBuildPhase] = useState(0);

  const [draft, setDraft] = useState<WizardDraft>({
    name: '',
    slots: [MealSlot.Dinner],
    peopleCount: 4,
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    diet: DietType.Veg,
    exclusionsText: '',
    cuisine: CuisineId.All,
    cuisines: [CuisineId.All],
    appliances: [ApplianceId.GasStove, ApplianceId.Microwave],
    prepTime: PrepTimeFilter.Medium,
    weeklyBudget: 2800,
    preferredStores: [StoreId.Blinkit, StoreId.DMart],
  });

  useEffect(() => {
    if (step !== 10) return;
    setBuildPhase(0);
    const t1 = window.setTimeout(() => setBuildPhase(1), 720);
    const t2 = window.setTimeout(() => setBuildPhase(2), 1650);
    const t3 = window.setTimeout(() => setBuildPhase(3), 2600);
    const t4 = window.setTimeout(() => onComplete(draft), 3650);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const toggleSlot = (slot: MealSlot) => {
    setDraft((prev) => {
      const exists = prev.slots.includes(slot);
      if (exists && prev.slots.length === 1) return prev;
      return {
        ...prev,
        slots: exists ? prev.slots.filter((s) => s !== slot) : [...prev.slots, slot],
      };
    });
  };

  const toggleDay = (day: DayOfWeek) => {
    setDraft((prev) => {
      const exists = prev.days.includes(day);
      if (exists && prev.days.length === 1) return prev;
      const next = exists ? prev.days.filter((d) => d !== day) : [...prev.days, day];
      return {
        ...prev,
        days: DAYS_OF_WEEK.filter((d) => next.includes(d)),
      };
    });
  };

  const toggleAppliance = (id: ApplianceId) => {
    setDraft((prev) => {
      const exists = prev.appliances.includes(id);
      if (exists && prev.appliances.length === 1) return prev;
      return {
        ...prev,
        appliances: exists ? prev.appliances.filter((a) => a !== id) : [...prev.appliances, id],
      };
    });
  };

  const toggleStore = (id: StoreId) => {
    setDraft((prev) => {
      const exists = prev.preferredStores.includes(id);
      if (exists && prev.preferredStores.length === 1) return prev;
      return {
        ...prev,
        preferredStores: exists
          ? prev.preferredStores.filter((s) => s !== id)
          : [...prev.preferredStores, id],
      };
    });
  };

  const toggleCuisine = (id: CuisineId) => {
    setDraft((prev) => {
      if (id === CuisineId.All) {
        return { ...prev, cuisine: CuisineId.All, cuisines: [CuisineId.All] };
      }
      const current = (prev.cuisines ?? [prev.cuisine]).filter((c) => c !== CuisineId.All);
      const exists = current.includes(id);
      const next = exists ? current.filter((c) => c !== id) : [...current, id];
      if (next.length === 0) {
        return { ...prev, cuisine: CuisineId.All, cuisines: [CuisineId.All] };
      }
      return { ...prev, cuisine: next[0], cuisines: next };
    });
  };

  const goBack = () => {
    if (step <= 1) onCancel();
    else setStep((s) => s - 1);
  };

  const goNext = () => {
    setStep((s) => Math.min(10, s + 1));
  };

  const filteredStores = STORES.filter(
    (s) =>
      s.name.toLowerCase().includes(storeQuery.trim().toLowerCase()) ||
      s.channel.toLowerCase().includes(storeQuery.trim().toLowerCase()),
  );

  // ── STEP 10: BUILDING PLAN TRANSITION (minimalist, zero mascot) ───────────
  if (step === 10) {
    const steps = [
      { label: 'Checking your preferences', done: buildPhase >= 1 },
      { label: 'Selecting meals', done: buildPhase >= 2 },
      { label: 'Preparing your grocery list', done: buildPhase >= 3 },
    ];
    return (
      <div className="min-h-[75dvh] flex flex-col items-center justify-center px-4 py-12 max-w-md mx-auto text-center">
        <div className="mb-4">
          <BaskitLoader phase={buildPhase} />
        </div>
        <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
          {buildPhase >= 3 ? 'Your meal plan is ready' : 'Building your weekly meal plan...'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          Planning meals around your preferences and weekly budget.
        </p>

        <div className="mt-7 w-full rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 text-left">
          {steps.map((item, idx) => {
            const active = buildPhase === idx;
            return (
              <div key={item.label} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {item.done ? (
                    <span className="w-6 h-6 rounded-full bg-[#2563EB] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
                    </span>
                  ) : active ? (
                    <span className="w-6 h-6 rounded-full border-2 border-blue-200 border-t-[#2563EB] animate-spin-smooth shrink-0" />
                  ) : (
                    <span className="w-6 h-6 rounded-full border border-slate-300 dark:border-slate-600 shrink-0" />
                  )}
                  <span
                    className={`text-sm ${
                      item.done || active
                        ? 'font-medium text-slate-900 dark:text-slate-100'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
                {item.done && <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Done</span>}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto flex flex-col min-h-[78dvh]">
      {/* Header: Back pill + segmented progress bar */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            Step {step} of {TOTAL_INPUT_STEPS}
          </span>
        </div>

        {/* Thin segmented royal-blue progress bar */}
        <div className="grid grid-cols-9 gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL_INPUT_STEPS }).map((_, i) => (
            <span
              key={i}
              className={`h-1 rounded-full transition-colors duration-200 ${
                i < step ? 'bg-[#2563EB]' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="flex-1 py-7 space-y-6">
        {step === 1 && (
          <>
            <div>
              <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
                Name &amp; meal slots
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Pick which daily meals this plan should cover.
              </p>
            </div>
            <div>
              <label htmlFor="wizard-plan-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                Plan name (optional)
              </label>
              <input
                id="wizard-plan-name"
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. Hostel Quick Breakfast or Family Dinners"
                className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[MealSlot.Breakfast, MealSlot.Lunch, MealSlot.Dinner, MealSlot.Snacks].map((slot) => {
                const active = draft.slots.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleSlot(slot)}
                    className={`flex items-center justify-between px-4 py-4 rounded-2xl border text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB] text-[#2563EB] dark:text-blue-400'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {MEAL_SLOT_LABELS[slot]}
                    {active && <Check className="w-4 h-4" strokeWidth={2.5} />}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
                How many people are you cooking for?
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                We&rsquo;ll scale every meal and grocery quantity automatically.
              </p>
            </div>
            <div className="rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 flex flex-col items-center">
              <div className="flex items-center justify-center gap-8">
                <button
                  type="button"
                  aria-label="Decrease people count"
                  onClick={() => setDraft((d) => ({ ...d, peopleCount: Math.max(1, d.peopleCount - 1) }))}
                  className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <div className="text-center min-w-[84px]">
                  <p className="text-5xl font-bold tracking-[-0.03em] text-slate-900 dark:text-slate-100 tabular-nums">
                    {draft.peopleCount}
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    {draft.peopleCount === 1 ? 'person' : 'people'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Increase people count"
                  onClick={() => setDraft((d) => ({ ...d, peopleCount: Math.min(12, d.peopleCount + 1) }))}
                  className="w-12 h-12 rounded-full bg-[#2563EB] hover:bg-blue-700 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={Math.min(10, draft.peopleCount)}
                onChange={(e) => setDraft({ ...draft, peopleCount: Number(e.target.value) })}
                aria-label="Household size slider"
                className="baskit-slider w-full mt-8"
              />
              <div className="w-full flex justify-between text-xs text-slate-400 mt-2 tabular-nums">
                <span>1</span>
                <span>5</span>
                <span>10+</span>
              </div>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
                Which days of the week?
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Select every day you want meals planned for.
              </p>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
              {DAYS_OF_WEEK.map((day) => {
                const active = draft.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`py-4 px-2 rounded-2xl border text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
              {draft.days.length * draft.slots.length} total meals this week for {draft.peopleCount}{' '}
              {draft.peopleCount === 1 ? 'person' : 'people'}.
            </p>
          </>
        )}

        {step === 4 && (
          <>
            <div>
              <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
                Dietary preference &amp; exclusions
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                We only suggest recipes that strictly fit your diet.
              </p>
            </div>
            <div className="space-y-2.5">
              {[
                { id: DietType.Veg, desc: 'Plant-based & dairy, no egg or meat' },
                { id: DietType.NonVeg, desc: 'Includes chicken, fish, egg & veg' },
                { id: DietType.EggVeg, desc: 'Vegetarian plus egg dishes' },
                { id: DietType.Jain, desc: 'No onion, garlic, or root vegetables' },
              ].map((opt) => {
                const active = draft.diet === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, diet: opt.id })}
                    className={`w-full text-left flex items-center justify-between gap-3 px-4 py-4 rounded-2xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB]'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {DIET_LABELS[opt.id]}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        active ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
            <div>
              <label htmlFor="wizard-exclusions" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                Allergies or exclusions (optional)
              </label>
              <input
                id="wizard-exclusions"
                type="text"
                value={draft.exclusionsText}
                onChange={(e) => setDraft({ ...draft, exclusionsText: e.target.value })}
                placeholder="e.g. no peanuts, no mushrooms, no fish"
                className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </>
        )}

        {step === 5 && (() => {
          const selectedList = draft.cuisines && draft.cuisines.length > 0 ? draft.cuisines : [draft.cuisine];
          const q = cuisineQuery.trim().toLowerCase();
          const filteredGroups = CUISINE_GROUPS.map((group) => ({
            ...group,
            cuisines: group.cuisines.filter((c) => {
              if (!q) return true;
              return (
                CUISINE_LABELS[c].toLowerCase().includes(q) ||
                group.label.toLowerCase().includes(q)
              );
            }),
          })).filter((g) => g.cuisines.length > 0);

          const selectedSummary = selectedList.includes(CuisineId.All)
            ? 'Mix of All selected'
            : `${selectedList.length} ${selectedList.length === 1 ? 'cuisine' : 'cuisines'} selected`;

          return (
            <>
              <div>
                <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
                  What&rsquo;s your cuisine style?
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Pick one, several cuisines, or Mix of All. <span className="font-medium text-[#2563EB] dark:text-blue-400">{selectedSummary}</span>
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={cuisineQuery}
                  onChange={(e) => setCuisineQuery(e.target.value)}
                  placeholder="Search 25 cuisines (e.g. Italian, Korean, Punjabi)..."
                  aria-label="Search cuisines"
                  className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="max-h-[48dvh] overflow-y-auto pr-1 space-y-5">
                {filteredGroups.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
                    No cuisines match &ldquo;{cuisineQuery}&rdquo;.
                  </p>
                ) : (
                  filteredGroups.map((group) => (
                    <div key={group.id} className="space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400 px-1">
                        {group.label}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {group.cuisines.map((c) => {
                          const active = selectedList.includes(c);
                          return (
                            <button
                              key={c}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleCuisine(c)}
                              className={`flex items-center justify-between gap-3 p-2.5 pr-3.5 rounded-2xl border text-sm font-semibold transition-colors cursor-pointer text-left ${
                                active
                                  ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB] text-[#2563EB] dark:text-blue-400'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              <span className="flex items-center gap-3 min-w-0">
                                <BaskitImage
                                  src={CUISINE_IMAGES[c]}
                                  alt={CUISINE_LABELS[c]}
                                  containerClassName="w-11 h-11 rounded-xl shrink-0 border border-slate-200/80 dark:border-slate-700/80"
                                />
                                <span className="leading-snug text-[13px]">{CUISINE_LABELS[c]}</span>
                              </span>
                              <span
                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                  active ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-slate-300 dark:border-slate-600'
                                }`}
                              >
                                {active && <Check className="w-3 h-3" strokeWidth={3} />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          );
        })()}

        {step === 6 && (
          <>
            <div>
              <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
                What&rsquo;s in your kitchen?
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Pick the appliances available — great for hostel and PG setups too.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: ApplianceId.GasStove, icon: Flame, note: 'Stovetop / Induction' },
                { id: ApplianceId.ElectricStove, icon: Zap, note: 'Hot plate / coil' },
                { id: ApplianceId.Microwave, icon: Sparkles, note: 'Mug & bowl meals' },
                { id: ApplianceId.ElectricKettle, icon: Clock, note: 'Hostel-friendly' },
              ].map((app) => {
                const Icon = app.icon;
                const active = draft.appliances.includes(app.id);
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => toggleAppliance(app.id)}
                    className={`relative flex flex-col items-start p-4 rounded-2xl border transition-colors cursor-pointer text-left ${
                      active
                        ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB]'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${
                        active
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {APPLIANCE_LABELS[app.id]}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{app.note}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 7 && (
          <>
            <div>
              <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
                Preferred prep time
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Filter meals by how much time you have to cook.
              </p>
            </div>
            <div className="space-y-3">
              {[
                { id: PrepTimeFilter.Quick, label: '5–10 min (Quick Prep)', desc: 'Ideal for busy mornings & late nights' },
                { id: PrepTimeFilter.Medium, label: '15–30 min', desc: 'Balanced everyday home cooking' },
                { id: PrepTimeFilter.Relaxed, label: '30+ min', desc: 'Includes slow curries & rajma/chana' },
              ].map((opt) => {
                const active = draft.prepTime === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, prepTime: opt.id })}
                    className={`w-full text-left flex items-center justify-between px-4 py-4 rounded-2xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB]'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{opt.label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</p>
                    </div>
                    {active && <Check className="w-5 h-5 text-[#2563EB] shrink-0" strokeWidth={2.5} />}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 8 && (
          <>
            <div>
              <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
                What&rsquo;s your weekly budget?
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                We&rsquo;ll optimize recipes and stores around this target in ₹ INR.
              </p>
            </div>
            <div className="rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-6">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Weekly grocery budget</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-[44px] font-bold tracking-[-0.03em] text-[#2563EB] dark:text-blue-400 tabular-nums">
                    {formatINR(draft.weeklyBudget)}
                  </span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">per week</span>
                </div>
              </div>
              <input
                type="range"
                min={500}
                max={15000}
                step={100}
                value={draft.weeklyBudget}
                onChange={(e) => setDraft({ ...draft, weeklyBudget: Number(e.target.value) })}
                aria-label="Weekly budget slider"
                className="baskit-slider w-full"
              />
              <div className="flex justify-between text-xs text-slate-400 tabular-nums">
                <span>₹500</span>
                <span>₹5,000</span>
                <span>₹15,000</span>
              </div>
            </div>
          </>
        )}

        {step === 9 && (
          <>
            <div>
              <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
                Where do you shop?
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Select at least one store you shop at.
              </p>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={storeQuery}
                onChange={(e) => setStoreQuery(e.target.value)}
                placeholder="Search stores"
                aria-label="Search stores"
                className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {filteredStores.map((store) => {
                const selected = draft.preferredStores.includes(store.id);
                return (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => toggleStore(store.id)}
                    className={`relative flex flex-col items-center justify-center p-4 rounded-2xl border text-center transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB]'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {selected && (
                      <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-[#2563EB] text-white flex items-center justify-center">
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                    )}
                    <StoreBadge storeId={store.id} size="md" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-2.5">
                      {store.name}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {store.channel}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Sticky bottom Continue CTA */}
      <div className="sticky bottom-0 pt-3 pb-4 bg-[#F8FAFC]/95 dark:bg-[#0B1120]/95 backdrop-blur-sm">
        <button
          type="button"
          onClick={goNext}
          className="w-full flex items-center justify-center gap-2 py-4 px-6 rounded-2xl bg-[#2563EB] hover:bg-blue-700 active:scale-[0.99] text-white text-sm font-semibold transition-all cursor-pointer"
        >
          {step === 9 ? 'Build Meal Plan' : 'Continue'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
