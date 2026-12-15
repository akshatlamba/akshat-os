"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Dumbbell, Plus, Scale, Trash2, TrendingUp } from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import {
  formatShortDate,
  getWeekDays,
  getWeekStartIso,
  toIsoDate,
} from "@/app/lib/date-utils";
import type {
  BodyMeasurementLog,
  ExerciseSetEntry,
  WorkoutSession,
} from "@/app/types/os";
import {
  EmptyState,
  ModalDialog,
  PageHero,
  StatTile,
} from "../ui/glass-primitives";

const SPLIT_OPTIONS = [
  "Push (Chest, Shoulders, Triceps)",
  "Pull (Back & Biceps)",
  "Legs & Core",
  "Upper (Back, Shoulders, Arms)",
  "Full Body / Conditioning",
];

export default function FitnessWorkspace() {
  const { state, updateState } = useOsStore();
  const [workoutModal, setWorkoutModal] = useState(false);
  const [measureModal, setMeasureModal] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState("All");

  // Workout modal state
  const [splitDay, setSplitDay] = useState(SPLIT_OPTIONS[1]);
  const [durationMin, setDurationMin] = useState(60);
  const [workoutNotes, setWorkoutNotes] = useState("");
  const [draftExercises, setDraftExercises] = useState<ExerciseSetEntry[]>([]);
  const [exName, setExName] = useState("");
  const [exGroup, setExGroup] = useState("Back");
  const [exSets, setExSets] = useState(3);
  const [exReps, setExReps] = useState(10);
  const [exWeight, setExWeight] = useState(20);

  // Measurement modal state
  const [mWeight, setMWeight] = useState(
    state.measurements[0]?.weightKg
      ? String(state.measurements[0].weightKg)
      : state.fitnessProfile.startWeightKg
        ? String(state.fitnessProfile.startWeightKg)
        : ""
  );
  const [mChest, setMChest] = useState("");
  const [mShoulders, setMShoulders] = useState("");
  const [mWaist, setMWaist] = useState("");
  const [mArms, setMArms] = useState("");

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const weekDays = todayIso
    ? getWeekDays(getWeekStartIso(new Date(`${todayIso}T00:00:00`)))
    : [];
  const workoutsThisWeek = weekDays.length
    ? state.workouts.filter((w) => weekDays.includes(w.date)).length
    : 0;

  const latestMeas = state.measurements[0];
  const currentWeight = latestMeas?.weightKg ?? state.fitnessProfile.startWeightKg;
  const weightDelta = Number(
    (currentWeight - state.fitnessProfile.startWeightKg).toFixed(1)
  );

  // Progressive overload: compute personal best (max weight) per exercise
  const personalBests = useMemo(() => {
    const map = new Map<string, { weightKg: number; reps: number; date: string }>();
    for (const w of state.workouts) {
      for (const ex of w.exercises) {
        const existing = map.get(ex.name);
        if (
          !existing ||
          ex.weightKg > existing.weightKg ||
          (ex.weightKg === existing.weightKg && ex.reps > existing.reps)
        ) {
          map.set(ex.name, {
            weightKg: ex.weightKg,
            reps: ex.reps,
            date: w.date,
          });
        }
      }
    }
    return Array.from(map.entries());
  }, [state.workouts]);

  const weightHistory = useMemo(
    () => [...state.measurements].slice(0, 8).reverse(),
    [state.measurements]
  );

  function addExerciseToDraft() {
    if (!exName.trim()) return;
    setDraftExercises((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: exName.trim(),
        muscleGroup: exGroup,
        sets: Number(exSets) || 3,
        reps: Number(exReps) || 10,
        weightKg: Number(exWeight) || 0,
      },
    ]);
  }

  function saveWorkout(e: React.FormEvent) {
    e.preventDefault();
    const session: WorkoutSession = {
      id: crypto.randomUUID(),
      date: todayIso,
      splitDay,
      durationMin: Number(durationMin) || 45,
      exercises: draftExercises,
      notes: workoutNotes.trim(),
    };
    updateState((prev) => ({
      ...prev,
      workouts: [session, ...prev.workouts],
    }));
    setDraftExercises([]);
    setWorkoutNotes("");
    setWorkoutModal(false);
  }

  function saveMeasurement(e: React.FormEvent) {
    e.preventDefault();
    const w = Number(mWeight);
    if (!w || w <= 0) return;
    const entry: BodyMeasurementLog = {
      id: crypto.randomUUID(),
      date: todayIso,
      weightKg: w,
      chestCm: mChest ? Number(mChest) : undefined,
      shouldersCm: mShoulders ? Number(mShoulders) : undefined,
      waistCm: mWaist ? Number(mWaist) : undefined,
      armsCm: mArms ? Number(mArms) : undefined,
    };
    updateState((prev) => ({
      ...prev,
      measurements: [entry, ...prev.measurements],
    }));
    setMeasureModal(false);
  }

  const libraryGroups = [
    "All",
    "Back & V-Taper",
    "Back",
    "Shoulders",
    "Biceps & Arms",
    "Chest",
    "Legs",
    "Core",
  ];
  const filteredLibrary = state.exerciseLibrary.filter(
    (ex) => libraryFilter === "All" || ex.muscleGroup === libraryFilter
  );

  // SVG chart coordinates for weight progression
  const minW = Math.min(...weightHistory.map((m) => m.weightKg), 55);
  const maxW = Math.max(...weightHistory.map((m) => m.weightKg), 68);
  const rangeW = Math.max(2, maxW - minW);

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Fitness & Physique"
        description="Track workouts, progressive overload, body weight, and measurements toward your physique targets."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMeasureModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#424658]/60 bg-[#25293A] px-4 py-2 text-xs font-semibold text-[#DEE1F8]"
            >
              <Scale size={14} /> Log Weight & Measurements
            </button>
            <button
              type="button"
              onClick={() => setWorkoutModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
            >
              <Plus size={15} /> Log Workout
            </button>
          </div>
        }
      />

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatTile
          label="Current Weight"
          value={currentWeight > 0 ? `${currentWeight} kg` : "--"}
          sublabel={
            state.fitnessProfile.startWeightKg > 0 && currentWeight > 0
              ? `${weightDelta >= 0 ? "+" : ""}${weightDelta} kg from ${state.fitnessProfile.startWeightKg} kg`
              : "Log first weigh-in"
          }
        />
        <StatTile
          label="Target Weight"
          value={
            state.fitnessProfile.targetWeightKg > 0
              ? `${state.fitnessProfile.targetWeightKg} kg`
              : "--"
          }
          sublabel="Update in Settings"
          tone="primary"
        />
        <StatTile
          label="Height"
          value={
            state.fitnessProfile.heightCm > 0
              ? `${state.fitnessProfile.heightCm} cm`
              : "--"
          }
        />
        <StatTile
          label="This Week"
          value={
            state.fitnessProfile.weeklyTargetSessions > 0
              ? `${workoutsThisWeek} / ${state.fitnessProfile.weeklyTargetSessions}`
              : `${workoutsThisWeek}`
          }
          sublabel="Gym sessions"
          tone="secondary"
        />
        <StatTile
          label="Total Sessions"
          value={state.workouts.length}
          sublabel={`${personalBests.length} lifts tracked`}
          tone="tertiary"
        />
      </section>

      {/* Physique Targets + Weight Progression */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <article className="glass-card flex flex-col justify-between gap-4 p-6 lg:col-span-5">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#DDD4FF]">
              Training Split & Focus
            </p>
            <h2 className="mt-1 font-display text-2xl font-medium text-[#DEE1F8]">
              {state.fitnessProfile.splitName || "No split set yet"}
            </h2>
            {state.fitnessProfile.physiqueGoals.length === 0 ? (
              <p className="mt-3 text-xs leading-5 text-[#C2C5DB]">
                Log your starting weight and first workout session to track progressive overload.
              </p>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {state.fitnessProfile.physiqueGoals.map((goal) => (
                  <li
                    key={goal}
                    className="glass-subcard flex items-center gap-2 px-3 py-2 text-xs text-[#DEE1F8]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#DDD4FF]" />
                    {goal}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2 border-t border-[#424658]/35 pt-3 font-mono text-xs tabular-nums">
            <div>
              <p className="text-[10px] text-[#8C90A4]">Shoulders</p>
              <p className="text-[#DEE1F8]">
                {latestMeas?.shouldersCm ? `${latestMeas.shouldersCm} cm` : "--"}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#8C90A4]">Chest</p>
              <p className="text-[#DEE1F8]">
                {latestMeas?.chestCm ? `${latestMeas.chestCm} cm` : "--"}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#8C90A4]">Waist</p>
              <p className="text-[#DDD4FF]">
                {latestMeas?.waistCm ? `${latestMeas.waistCm} cm` : "--"}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#8C90A4]">Arms</p>
              <p className="text-[#8FCBFF]">
                {latestMeas?.armsCm ? `${latestMeas.armsCm} cm` : "--"}
              </p>
            </div>
          </div>
        </article>

        <article className="glass-card flex flex-col justify-between gap-4 p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#DEE1F8]">
                Weight Progression & Progressive Overload
              </h2>
              <p className="text-xs text-[#C2C5DB]">
                {weightHistory.length} recorded weigh-ins
              </p>
            </div>
            <span className="font-mono text-xs text-[#DDD4FF]">
              {Math.max(0, state.fitnessProfile.targetWeightKg - currentWeight).toFixed(1)} kg to target
            </span>
          </div>

          <svg viewBox="0 0 520 120" className="h-28 w-full overflow-visible">
            <line
              x1="0"
              y1="95"
              x2="520"
              y2="95"
              stroke="#424658"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            {weightHistory.length > 1 && (
              <path
                d={weightHistory
                  .map((m, idx) => {
                    const x =
                      20 + (idx / Math.max(1, weightHistory.length - 1)) * 480;
                    const y = 90 - ((m.weightKg - minW) / rangeW) * 70;
                    return `${idx === 0 ? "M" : "L"} ${x} ${y}`;
                  })
                  .join(" ")}
                fill="none"
                stroke="#C6B8FF"
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}
            {weightHistory.map((m, idx) => {
              const x =
                weightHistory.length === 1
                  ? 260
                  : 20 + (idx / (weightHistory.length - 1)) * 480;
              const y = 90 - ((m.weightKg - minW) / rangeW) * 70;
              return (
                <g key={m.id}>
                  <circle cx={x} cy={y} r="4.5" fill="#DDD4FF" />
                  <text
                    x={x}
                    y="112"
                    textAnchor="middle"
                    fill="#8C90A4"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {m.weightKg}kg
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="border-t border-[#424658]/35 pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#C2C5DB]">
              <TrendingUp size={14} className="text-[#DDD4FF]" />
              Best Logged Lifts (Progressive Overload)
            </p>
            {personalBests.length === 0 ? (
              <p className="text-xs text-[#8C90A4]">
                Log your first workout to track strength PRs automatically.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {personalBests.slice(0, 3).map(([ex, best]) => (
                  <div key={ex} className="glass-subcard p-2.5">
                    <p className="truncate text-xs font-semibold text-[#DEE1F8]">
                      {ex}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-[#DDD4FF]">
                      {best.weightKg} kg × {best.reps}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </article>
      </div>

      {/* Workout History + Exercise Library */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <article className="glass-card p-6 lg:col-span-6">
          <h2 className="mb-4 text-lg font-semibold text-[#DEE1F8]">
            Workout History
          </h2>
          {state.workouts.length === 0 ? (
            <EmptyState
              icon={<Dumbbell size={28} />}
              title="No workouts logged yet"
              description="Hit the college gym, log your lifts, and build week-over-week progressive overload."
              action={
                <button
                  type="button"
                  onClick={() => setWorkoutModal(true)}
                  className="rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D]"
                >
                  + Log First Session
                </button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {state.workouts.map((w) => (
                <li key={w.id} className="glass-subcard space-y-2 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#DEE1F8]">
                        {w.splitDay}
                      </p>
                      <p className="font-mono text-xs text-[#8C90A4]">
                        {formatShortDate(w.date)} · {w.durationMin} min
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          workouts: prev.workouts.filter((x) => x.id !== w.id),
                        }))
                      }
                      aria-label="Delete workout"
                      className="text-[#8C90A4] hover:text-[#FFB4AB]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  {w.exercises.length > 0 && (
                    <div className="space-y-1 border-t border-[#424658]/30 pt-2">
                      {w.exercises.map((ex) => (
                        <div
                          key={ex.id}
                          className="flex justify-between font-mono text-xs"
                        >
                          <span className="text-[#C2C5DB]">{ex.name}</span>
                          <span className="text-[#DDD4FF]">
                            {ex.sets} × {ex.reps} · {ex.weightKg} kg
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="glass-card p-6 lg:col-span-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[#DEE1F8]">
              Exercise Library
            </h2>
          </div>

          <div className="mb-4 flex flex-wrap gap-1.5">
            {libraryGroups.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setLibraryFilter(g)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                  libraryFilter === g
                    ? "bg-[#DEE1F8] text-[#0F1322]"
                    : "border border-[#424658]/50 bg-[#25293A] text-[#C2C5DB]"
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          {filteredLibrary.length === 0 ? (
            <EmptyState
              icon={<Dumbbell size={24} />}
              title="No exercises in library yet"
              description="Log a workout with your exercises to build your personal progressive overload history."
              action={
                <button
                  type="button"
                  onClick={() => setWorkoutModal(true)}
                  className="rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D]"
                >
                  + Log Workout
                </button>
              }
            />
          ) : (
            <ul className="space-y-2">
              {filteredLibrary.map((ex) => (
                <li key={ex.id} className="glass-subcard p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#DEE1F8]">{ex.name}</p>
                    <span className="rounded-full bg-[#003D5E]/70 px-2 py-0.5 text-[10px] text-[#CCE5FF]">
                      {ex.muscleGroup}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#C2C5DB]">
                    {ex.equipment} · {ex.cues}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>

      {/* Log Workout Modal */}
      <ModalDialog
        open={workoutModal}
        onClose={() => setWorkoutModal(false)}
        title="Log Workout Session"
        maxWidth="max-w-lg"
      >
        <form onSubmit={saveWorkout} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Split Day
              </label>
              <select
                value={splitDay}
                onChange={(e) => setSplitDay(e.target.value)}
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 text-xs text-[#DEE1F8]"
              >
                {SPLIT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Duration (min)
              </label>
              <input
                type="number"
                min={10}
                max={240}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#424658]/60 bg-[#25293A]/60 p-3">
            <p className="mb-2 text-xs font-semibold text-[#DDD4FF]">
              Add Exercises to Session
            </p>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={exName}
                onChange={(e) => {
                  const chosen = state.exerciseLibrary.find(
                    (item) => item.name === e.target.value
                  );
                  setExName(e.target.value);
                  if (chosen) setExGroup(chosen.muscleGroup);
                }}
                className="col-span-2 rounded-lg border border-[#424658]/60 bg-[#171B2B] px-2.5 py-1.5 text-xs text-[#DEE1F8]"
              >
                {state.exerciseLibrary.map((item) => (
                  <option key={item.id} value={item.name}>
                    {item.name} ({item.muscleGroup})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={exSets}
                onChange={(e) => setExSets(Number(e.target.value))}
                placeholder="Sets"
                className="rounded-lg border border-[#424658]/60 bg-[#171B2B] px-2.5 py-1.5 font-mono text-xs text-[#DEE1F8]"
              />
              <input
                type="number"
                min={1}
                value={exReps}
                onChange={(e) => setExReps(Number(e.target.value))}
                placeholder="Reps"
                className="rounded-lg border border-[#424658]/60 bg-[#171B2B] px-2.5 py-1.5 font-mono text-xs text-[#DEE1F8]"
              />
              <input
                type="number"
                step="0.5"
                min={0}
                value={exWeight}
                onChange={(e) => setExWeight(Number(e.target.value))}
                placeholder="Weight (kg)"
                className="rounded-lg border border-[#424658]/60 bg-[#171B2B] px-2.5 py-1.5 font-mono text-xs text-[#DEE1F8]"
              />
              <button
                type="button"
                onClick={addExerciseToDraft}
                className="rounded-lg bg-[#003D5E] px-3 py-1.5 text-xs font-semibold text-[#CCE5FF]"
              >
                + Add Lift
              </button>
            </div>

            {draftExercises.length > 0 && (
              <ul className="mt-3 space-y-1">
                {draftExercises.map((ex) => (
                  <li
                    key={ex.id}
                    className="flex justify-between font-mono text-xs text-[#DEE1F8]"
                  >
                    <span>{ex.name}</span>
                    <span className="text-[#DDD4FF]">
                      {ex.sets} × {ex.reps} · {ex.weightKg} kg
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <input
            value={workoutNotes}
            onChange={(e) => setWorkoutNotes(e.target.value)}
            placeholder="Session notes (pump, energy, form cues)..."
            className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-xs text-[#DEE1F8]"
          />

          <button
            type="submit"
            className="rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D]"
          >
            Save Workout
          </button>
        </form>
      </ModalDialog>

      {/* Log Measurement Modal */}
      <ModalDialog
        open={measureModal}
        onClose={() => setMeasureModal(false)}
        title="Log Body Weight & Measurements"
      >
        <form onSubmit={saveMeasurement} className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Bodyweight (kg)
            </label>
            <input
              required
              type="number"
              step="0.1"
              value={mWeight}
              onChange={(e) => setMWeight(e.target.value)}
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 font-mono text-sm text-[#DEE1F8]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.5"
              value={mShoulders}
              onChange={(e) => setMShoulders(e.target.value)}
              placeholder="Shoulders (cm)"
              className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
            />
            <input
              type="number"
              step="0.5"
              value={mChest}
              onChange={(e) => setMChest(e.target.value)}
              placeholder="Chest (cm)"
              className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
            />
            <input
              type="number"
              step="0.5"
              value={mWaist}
              onChange={(e) => setMWaist(e.target.value)}
              placeholder="Waist (cm)"
              className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
            />
            <input
              type="number"
              step="0.5"
              value={mArms}
              onChange={(e) => setMArms(e.target.value)}
              placeholder="Arms / Biceps (cm)"
              className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D]"
          >
            Save Entry
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
