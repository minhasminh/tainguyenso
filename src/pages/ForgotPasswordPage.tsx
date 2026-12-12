import React, { useState } from 'react';
import { AuthLayout } from '../layouts/AuthLayout';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useToast } from '../hooks/useToast';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const toast = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
    toast.success('Đã gửi yêu cầu đặt lại mật khẩu.');
  };

  return (
    <AuthLayout
      title="Quên mật khẩu"
      subtitle="Nhập email nhà trường để nhận hướng dẫn đặt lại mật khẩu."
    >
      {submitted ? (
        <div className="text-center py-2 space-y-4">
          <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            Nếu email <strong className="font-semibold text-slate-900">{email}</strong> có trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi đến hộp thư của bạn.
          </p>
          <p className="text-xs text-slate-500 leading-relaxed">
            Bạn cũng có thể liên hệ Quản trị viên nhà trường để được hỗ trợ cấp lại mật khẩu.
          </p>
          <div className="pt-2">
            <a
              href="#/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại đăng nhập</span>
            </a>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="forgot-email"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@hue.edu.vn"
                className="w-full h-11 pl-10 pr-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-11 px-4 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl font-medium text-sm transition-colors duration-150 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 whitespace-nowrap"
          >
            Gửi yêu cầu
          </button>

          <div className="text-center pt-2">
            <a
              href="#/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại đăng nhập</span>
            </a>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
