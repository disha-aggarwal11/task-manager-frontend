import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, Layers, CheckCircle2 } from 'lucide-react';
import Input from '../components/Input';
import Button from '../components/Button';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Email address is required');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen w-full bg-[#07090e] text-slate-100 flex items-center justify-center p-4 md:p-6 lg:p-8 font-sans">
      <div className="w-full max-w-md bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 p-0.5 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Layers className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <span className="font-bold text-xl text-white">Stitch Task OS</span>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white">Reset password</h1>
          <p className="text-slate-400 text-sm mt-1">Enter your email to receive password reset instructions.</p>
        </div>

        {submitted ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 space-y-3">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span className="font-semibold">Reset Link Sent</span>
            </div>
            <p className="text-xs text-slate-300">
              We have sent password reset instructions to <strong className="text-white">{email}</strong>.
            </p>
            <Button
              variant="outline"
              fullWidth
              onClick={() => setSubmitted(false)}
              className="py-2 text-xs mt-2"
            >
              Send again
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Email Address"
              type="email"
              name="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="name@company.com"
              icon={Mail}
              error={error}
              required
            />

            <Button type="submit" variant="primary" fullWidth icon={ArrowRight} className="py-3 mt-2">
              Send Reset Link
            </Button>
          </form>
        )}

        <div className="text-center pt-4 border-t border-slate-800">
          <p className="text-xs text-slate-400">
            Remembered your password?{' '}
            <Link to="/login" className="font-semibold text-indigo-400 hover:text-indigo-300">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
