import React from 'react';

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  maxWidth?: string;
}

export function AuthLayout({
  children,
  title,
  subtitle,
  maxWidth = 'sm:max-w-[420px]',
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12 sm:px-6">
      <div className={`w-full mx-auto ${maxWidth}`}>
        {/* School brand lockup */}
        <div className="flex flex-col items-center text-center mb-8">
          <img
            src="/assets/aistudio/Logo_TH-THCS_NDA_83dbe655.png"
            alt="Logo Trường TH và THCS Nguyễn Đình Anh"
            className="w-20 h-20 object-contain mb-3 drop-shadow-xs select-none"
          />
          <p className="text-xs font-medium text-slate-500 tracking-tight">
            Trường TH và THCS Nguyễn Đình Anh
          </p>
          <h1 className="mt-1 text-xl font-semibold text-slate-900 tracking-tight [text-wrap:balance]">
            Quản lý Tài nguyên số Giáo viên
          </h1>
        </div>

        {/* Single-elevation form surface */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-sm text-slate-500 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          {children}
        </div>

        {/* Minimal footer */}
        <p className="mt-8 text-center text-xs text-slate-400">
          Trường TH và THCS Nguyễn Đình Anh
        </p>
      </div>
    </div>
  );
}
