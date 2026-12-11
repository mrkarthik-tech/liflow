import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/useAuth';

const loginSchema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = loginSchema.extend({
  full_name: z.string().min(1, 'Full name is required'),
  seed_demo: z.boolean().default(true),
});

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: z.infer<typeof loginSchema>) => {
    setError('');
    try {
      await login(data.email, data.password);
      navigate('/dashboard');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Login failed');
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0D0F] flex items-center justify-center p-4">
      <div className="bento-card w-full max-w-md p-8 space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-[#E5C6F6] text-[#141417] flex items-center justify-center font-bold">✳</div>
          <div>
            <h1 className="text-xl font-bold">Welcome back</h1>
            <p className="text-xs text-zinc-400">Sign in to your LIFLOW workspace</p>
          </div>
        </div>

        {error && <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="text-xs text-zinc-400 mb-1.5 block">Email</label>
            <input
              {...register('email')}
              type="email"
              placeholder="karthik@example.com"
              className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#E5C6F6]"
            />
            {errors.email && <p className="text-xs text-rose-400 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="text-xs text-zinc-400 mb-1.5 block">Password</label>
            <input
              {...register('password')}
              type="password"
              placeholder="••••••••"
              className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#E5C6F6]"
            />
            {errors.password && <p className="text-xs text-rose-400 mt-1">{errors.password.message}</p>}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full pill-btn py-3 bg-[#E5C6F6] text-[#141417] font-semibold text-sm"
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-400">
          Don't have an account?{' '}
          <Link to="/register" className="text-[#E5C6F6] hover:underline font-medium">Create one</Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { seed_demo: true },
  });

  const onSubmit = async (data: z.infer<typeof registerSchema>) => {
    setError('');
    try {
      await registerUser(data.email, data.password, data.full_name, data.seed_demo);
      navigate('/onboarding');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0D0F] flex items-center justify-center p-4">
      <div className="bento-card w-full max-w-md p-8 space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-[#E5C6F6] text-[#141417] flex items-center justify-center font-bold">✳</div>
          <div>
            <h1 className="text-xl font-bold">Create LIFLOW Account</h1>
            <p className="text-xs text-zinc-400">Your Life. Organized by Intelligence.</p>
          </div>
        </div>

        {error && <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="text-xs text-zinc-400 mb-1.5 block">Full Name</label>
            <input
              {...register('full_name')}
              type="text"
              placeholder="Karthik"
              className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#E5C6F6]"
            />
            {errors.full_name && <p className="text-xs text-rose-400 mt-1">{errors.full_name.message}</p>}
          </div>
          <div>
            <label className="text-xs text-zinc-400 mb-1.5 block">Email</label>
            <input
              {...register('email')}
              type="email"
              placeholder="karthik@example.com"
              className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#E5C6F6]"
            />
            {errors.email && <p className="text-xs text-rose-400 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="text-xs text-zinc-400 mb-1.5 block">Password</label>
            <input
              {...register('password')}
              type="password"
              placeholder="Min. 6 characters"
              className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#E5C6F6]"
            />
            {errors.password && <p className="text-xs text-rose-400 mt-1">{errors.password.message}</p>}
          </div>
          <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer">
            <input type="checkbox" {...register('seed_demo')} className="rounded accent-[#E5C6F6]" />
            <span>Include clearly-labeled sample demo data (removable anytime)</span>
          </label>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full pill-btn py-3 bg-[#E5C6F6] text-[#141417] font-semibold text-sm"
          >
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-400">
          Already have an account?{' '}
          <Link to="/login" className="text-[#E5C6F6] hover:underline font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
