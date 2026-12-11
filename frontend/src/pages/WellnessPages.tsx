import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Dumbbell, Droplets, Flame, Utensils, Plus, Check, Trophy } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { Habit, Workout } from '@/types';

export function WellnessDashboardPage() {
  const { data } = useQuery<{
    water_ml: number;
    water_goal_ml: number;
    water_pct: number;
    protein_g: number;
    protein_goal_g: number;
    calories_kcal: number;
    workouts_this_week: number;
    workout_minutes_week: number;
    habits_completed_today: number;
    habits_total: number;
    habit_completion_rate: number;
  }>({
    queryKey: ['wellness-dashboard'],
    queryFn: () => apiRequest('/wellness/dashboard'),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Wellness & Fitness</h1>
          <p className="text-xs text-zinc-400">Informational tracking for workouts, hydration, protein, and daily habits.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/wellness/gym" className="pill-btn px-4 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold">Gym Tracker</Link>
          <Link to="/habits" className="pill-btn px-4 py-2 bg-[#C6D8F6] text-[#141417] text-xs font-semibold">Habits</Link>
          <Link to="/wellness/nutrition" className="pill-btn px-4 py-2 bg-[#18181C] border border-white/[0.08] text-xs">Nutrition & Water</Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bento-card p-6 space-y-2">
          <Droplets className="w-5 h-5 text-[#C6D8F6]" />
          <p className="text-2xl font-bold">{data?.water_ml ?? 0} ml</p>
          <p className="text-xs text-zinc-400">Water today ({data?.water_pct ?? 0}% of {(data?.water_goal_ml ?? 3500) / 1000}L)</p>
        </div>
        <div className="bento-card p-6 space-y-2">
          <Utensils className="w-5 h-5 text-[#E5C6F6]" />
          <p className="text-2xl font-bold">{data?.protein_g ?? 0} g</p>
          <p className="text-xs text-zinc-400">Protein today (target {data?.protein_goal_g ?? 120}g)</p>
        </div>
        <div className="pastel-lilac p-6 space-y-2">
          <Dumbbell className="w-5 h-5" />
          <p className="text-2xl font-bold">{data?.workouts_this_week ?? 0} sessions</p>
          <p className="text-xs opacity-80">{data?.workout_minutes_week ?? 0} mins trained this week</p>
        </div>
        <div className="pastel-periwinkle p-6 space-y-2">
          <Flame className="w-5 h-5" />
          <p className="text-2xl font-bold">{data?.habit_completion_rate ?? 0}%</p>
          <p className="text-xs opacity-80">{data?.habits_completed_today ?? 0}/{data?.habits_total ?? 0} habits today</p>
        </div>
      </div>
    </div>
  );
}

export function GymTrackerPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Strength');
  const [duration, setDuration] = useState(45);
  const [exName, setExName] = useState('');
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState(10);
  const [weight, setWeight] = useState(40);
  const [isPr, setIsPr] = useState(false);

  const { data: workouts = [] } = useQuery<Workout[]>({
    queryKey: ['workouts'],
    queryFn: () => apiRequest('/wellness/workouts'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/wellness/workouts', {
        method: 'POST',
        body: JSON.stringify({
          title,
          workout_type: type,
          duration_min: duration,
          exercises: exName.trim() ? [{ name: exName, sets, reps, weight_kg: weight, is_pr: isPr }] : [],
        }),
      }),
    onSuccess: () => {
      setTitle('');
      setExName('');
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Gym & Workout Tracker</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) createMutation.mutate();
        }}
        className="bento-card p-6 space-y-4"
      >
        <h2 className="text-sm font-semibold text-[#E5C6F6]">Log Workout Session</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Workout title (e.g. Push Day)" className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm" />
          <select value={type} onChange={(e) => setType(e.target.value)} className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm">
            <option>Strength</option>
            <option>Cardio</option>
            <option>HIIT</option>
            <option>Mobility</option>
            <option>Yoga</option>
          </select>
          <input type="number" value={duration} onChange={(e) => setDuration(Number(e.target.value))} placeholder="Minutes" className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm" />
        </div>
        <div className="grid sm:grid-cols-5 gap-3 items-center">
          <input value={exName} onChange={(e) => setExName(e.target.value)} placeholder="Key exercise (optional)" className="sm:col-span-2 bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2 text-xs" />
          <input type="number" value={sets} onChange={(e) => setSets(Number(e.target.value))} placeholder="Sets" className="bg-[#111114] border border-white/[0.08] rounded-2xl px-3 py-2 text-xs" />
          <input type="number" value={reps} onChange={(e) => setReps(Number(e.target.value))} placeholder="Reps" className="bg-[#111114] border border-white/[0.08] rounded-2xl px-3 py-2 text-xs" />
          <input type="number" value={weight} onChange={(e) => setWeight(Number(e.target.value))} placeholder="kg" className="bg-[#111114] border border-white/[0.08] rounded-2xl px-3 py-2 text-xs" />
        </div>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs text-zinc-300">
            <input type="checkbox" checked={isPr} onChange={(e) => setIsPr(e.target.checked)} className="accent-[#E5C6F6]" />
            Mark as Personal Record (PR)
          </label>
          <button type="submit" className="pill-btn px-5 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold">Log Workout</button>
        </div>
      </form>

      <div className="grid md:grid-cols-2 gap-4">
        {workouts.map((w) => (
          <div key={w.id} className="bento-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">{w.title}</h3>
                <p className="text-xs text-zinc-400">{w.workout_type} • {w.duration_min} min • {new Date(w.workout_date).toLocaleDateString()}</p>
              </div>
              <Dumbbell className="w-4 h-4 text-[#C6D8F6]" />
            </div>
            {w.exercises.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                {w.exercises.map((ex) => (
                  <div key={ex.id} className="flex items-center justify-between text-xs text-zinc-300">
                    <span>{ex.name} ({ex.sets}×{ex.reps} @ {ex.weight_kg}kg)</span>
                    {ex.is_pr && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E5C6F6] text-[#141417] text-[10px] font-bold"><Trophy className="w-3 h-3" /> PR</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function HabitsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState('daily');

  const { data: habits = [] } = useQuery<Habit[]>({
    queryKey: ['habits'],
    queryFn: () => apiRequest('/wellness/habits'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/wellness/habits', {
        method: 'POST',
        body: JSON.stringify({ name, frequency }),
      }),
    onSuccess: () => {
      setName('');
      queryClient.invalidateQueries({ queryKey: ['habits'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/wellness/habits/${id}/toggle`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Habit Tracker</h1>
        <p className="text-xs text-zinc-400">Build steady daily and weekly consistency—every check-in counts.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) createMutation.mutate();
        }}
        className="bento-card p-4 flex flex-wrap gap-3"
      >
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="New habit (e.g. Wake up early, Read 20 mins)" className="flex-1 min-w-[200px] bg-[#111114] border border-white/[0.08] rounded-full px-4 py-2 text-sm" />
        <select value={frequency} onChange={(e) => setFrequency(e.target.value)} className="bg-[#111114] border border-white/[0.08] rounded-full px-4 py-2 text-xs">
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
        </select>
        <button type="submit" className="pill-btn px-5 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold">
          <Plus className="w-4 h-4" /> Add Habit
        </button>
      </form>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {habits.map((h) => (
          <div key={h.id} className="bento-card p-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">{h.name}</h3>
              <p className="text-xs text-zinc-400">
                Streak: <span className="text-[#E5C6F6] font-semibold">{h.current_streak}d</span> • Best: {h.best_streak}d
              </p>
            </div>
            <button
              onClick={() => toggleMutation.mutate(h.id)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                h.completed_today ? 'bg-[#E5C6F6] text-[#141417]' : 'bg-white/[0.06] text-zinc-400 hover:text-white'
              }`}
            >
              <Check className="w-5 h-5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NutritionWaterPage() {
  const queryClient = useQueryClient();
  const [meal, setMeal] = useState('');
  const [protein, setProtein] = useState(30);
  const [calories, setCalories] = useState(450);

  const { data: nutrition = [] } = useQuery<{ id: number; meal_name: string; protein_g: number; calories_kcal: number; logged_at: string }[]>({
    queryKey: ['nutrition'],
    queryFn: () => apiRequest('/wellness/nutrition'),
  });

  const waterMutation = useMutation({
    mutationFn: (amount_ml: number) =>
      apiRequest('/wellness/water', { method: 'POST', body: JSON.stringify({ amount_ml }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
  });

  const nutritionMutation = useMutation({
    mutationFn: () =>
      apiRequest('/wellness/nutrition', {
        method: 'POST',
        body: JSON.stringify({ meal_name: meal, protein_g: protein, calories_kcal: calories }),
      }),
    onSuccess: () => {
      setMeal('');
      queryClient.invalidateQueries({ queryKey: ['nutrition'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Nutrition & Water Tracking</h1>
        <p className="text-xs text-zinc-400">Informational personal logging for hydration, protein, and daily meals.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="bento-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#C6D8F6]">Quick Water Log</h2>
          <div className="flex flex-wrap gap-3">
            {[250, 500, 750, 1000].map((amt) => (
              <button key={amt} onClick={() => waterMutation.mutate(amt)} className="pill-btn px-5 py-2.5 bg-[#C6D8F6] text-[#141417] text-xs font-bold">
                +{amt} ml
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (meal.trim()) nutritionMutation.mutate();
          }}
          className="bento-card p-6 space-y-3"
        >
          <h2 className="text-sm font-semibold text-[#E5C6F6]">Log Meal & Protein</h2>
          <input required value={meal} onChange={(e) => setMeal(e.target.value)} placeholder="Meal name (e.g. Paneer & Rice)" className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" value={protein} onChange={(e) => setProtein(Number(e.target.value))} placeholder="Protein (g)" className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2 text-sm" />
            <input type="number" value={calories} onChange={(e) => setCalories(Number(e.target.value))} placeholder="Calories" className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2 text-sm" />
          </div>
          <button type="submit" className="pill-btn px-5 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold">Log Meal</button>
        </form>
      </div>

      <div className="bento-card p-6 space-y-3">
        <h2 className="text-sm font-semibold">Recent Meals</h2>
        {nutrition.map((n) => (
          <div key={n.id} className="flex items-center justify-between p-3 rounded-2xl bg-[#111114] text-xs">
            <span className="font-medium text-white">{n.meal_name}</span>
            <span className="text-[#E5C6F6]">{n.protein_g}g protein • {n.calories_kcal} kcal</span>
          </div>
        ))}
      </div>
    </div>
  );
}
