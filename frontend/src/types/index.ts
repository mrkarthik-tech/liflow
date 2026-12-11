export interface UserPreference {
  timezone: string;
  working_hours_start: string;
  working_hours_end: string;
  daily_reminder_time: string;
  eod_summary_time: string;
  quiet_hours_start: string;
  quiet_hours_end: string;
  water_goal_ml: number;
  protein_goal_g: number;
  calorie_goal_kcal: number;
  productivity_goals: string[];
  fitness_goals: string[];
  notification_channels: Record<string, boolean>;
  theme: string;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  avatar_url?: string;
  is_active: boolean;
  is_onboarded: boolean;
  created_at: string;
  preferences?: UserPreference;
}

export interface TaskTag {
  id: number;
  name: string;
  color: string;
}

export interface Task {
  id: number;
  user_id: number;
  project_id?: number;
  title: string;
  description?: string;
  category: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Inbox' | 'Pending' | 'In Progress' | 'Completed' | 'Overdue' | 'Deferred' | 'Cancelled';
  start_date?: string;
  due_date?: string;
  due_time?: string;
  estimated_duration_min?: number;
  actual_duration_min?: number;
  source: string;
  recurrence_rule?: string;
  priority_explanation?: string;
  missed_count: number;
  completed_at?: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  tags: TaskTag[];
}

export interface PriorityFocusItem {
  task: Task;
  score: number;
  explanation: string;
}

export interface CalendarEvent {
  id: number;
  title: string;
  description?: string;
  event_type: string;
  start_time: string;
  end_time: string;
  location?: string;
  attendees: string[];
  color: string;
  source: string;
  is_all_day: boolean;
  is_demo: boolean;
}

export interface ExtractedItem {
  id: number;
  transcript_id: number;
  title: string;
  description?: string;
  item_type: string;
  category: string;
  priority: string;
  due_date?: string;
  due_time?: string;
  estimated_duration_min?: number;
  location?: string;
  related_person?: string;
  confidence_score: number;
  ambiguity_notes?: string;
  suggested_reminders: string[];
  recurrence_rule?: string;
  approval_status: string;
  is_demo: boolean;
  created_at: string;
}

export interface VoiceTranscript {
  id: number;
  raw_text: string;
  source: string;
  status: string;
  is_demo: boolean;
  created_at: string;
  extracted_items: ExtractedItem[];
}

export interface Habit {
  id: number;
  name: string;
  description?: string;
  frequency: string;
  target_per_week: number;
  category: string;
  current_streak: number;
  best_streak: number;
  color: string;
  completed_today: boolean;
  is_demo: boolean;
  recent_logs: { id: number; log_date: string; completed: boolean }[];
}

export interface Workout {
  id: number;
  title: string;
  workout_type: string;
  duration_min: number;
  calories_burned?: number;
  workout_date: string;
  notes?: string;
  is_demo: boolean;
  exercises: {
    id: number;
    name: string;
    sets: number;
    reps: number;
    weight_kg: number;
    is_pr: boolean;
  }[];
}

export interface DashboardData {
  greeting: string;
  subtitle: string;
  local_date: string;
  timezone: string;
  overview: {
    total_tasks: number;
    completed_tasks: number;
    pending_tasks: number;
    overdue_tasks: number;
    upcoming_meetings: number;
    high_priority_tasks: number;
  };
  priority_focus: PriorityFocusItem[];
  todays_schedule: CalendarEvent[];
  overdue_list: Task[];
  wellness: {
    water_ml: number;
    water_goal_ml: number;
    protein_g: number;
    protein_goal_g: number;
    calories_kcal: number;
    calorie_goal_kcal: number;
    workouts_this_week: number;
    habits_completed_today: number;
    habits_total: number;
  };
  ai_daily_insight: string;
}
