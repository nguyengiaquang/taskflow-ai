import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  Clock,
  Layers,
  BrainCircuit,
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { api } from '../services/api';
import { User } from '../types';

interface AuthScreenProps {
  onAuthSuccess: (user: User) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setName('');
    setErrorMessage(null);
  };

  const handleSwitchMode = (newMode: 'login' | 'register') => {
    setMode(newMode);
    setErrorMessage(null);
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (mode === 'register') {
      if (!name.trim()) {
        setErrorMessage('Vui lòng nhập họ và tên của bạn');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Mật khẩu phải có ít nhất 6 ký tự');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Mật khẩu xác nhận không khớp');
        return;
      }
    }

    setIsLoading(true);
    try {
      if (mode === 'login') {
        const response = await api.auth.login({
          email: email.trim(),
          password,
        });
        onAuthSuccess(response.user);
      } else {
        const response = await api.auth.register({
          name: name.trim(),
          email: email.trim(),
          password,
        });
        onAuthSuccess(response.user);
      }
      resetForm();
    } catch (err: any) {
      setErrorMessage(err.message || 'Thao tác không thành công');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col lg:flex-row bg-slate-950 text-white relative overflow-y-auto overflow-x-hidden font-sans">
      {/* Background Glow Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-600/20 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-purple-600/20 blur-[150px] pointer-events-none" />
      <div className="absolute top-[40%] right-[30%] w-[350px] h-[350px] rounded-full bg-emerald-600/10 blur-[120px] pointer-events-none" />

      {/* CỘT TRÁI: Hero & Giới thiệu tính năng */}
      <div className="flex-1 flex flex-col justify-between p-8 lg:p-16 z-10">
        {/* Logo & Header */}
        <div>
          <div className="inline-flex items-center space-x-3 bg-white/5 border border-white/10 px-4 py-2 rounded-2xl backdrop-blur-md mb-8">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-md shadow-indigo-500/30">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white">TaskFlow</span>
              <span className="text-xs ml-1.5 px-2 py-0.5 bg-indigo-500/20 text-indigo-300 font-semibold rounded-md border border-indigo-500/30">
                AI Pro
              </span>
            </div>
          </div>

          <h1 className="text-3xl lg:text-5xl font-extrabold tracking-tight leading-tight max-w-xl text-transparent bg-clip-text bg-gradient-to-r from-white via-indigo-100 to-indigo-300">
            Không gian làm việc thông minh & Quản lý tiến độ cá nhân
          </h1>

          <p className="mt-4 text-sm lg:text-base text-slate-300 max-w-lg leading-relaxed">
            Hệ thống quản lý công việc toàn diện kết hợp bảng Kanban, theo dõi thời gian realtime, ghi chú khối Block-Editor và tìm kiếm ngữ nghĩa RAG với AI.
          </p>

          {/* Feature Highlights Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8 max-w-xl">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-indigo-500/40 transition">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-2.5">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Kanban & Calendar</h3>
              <p className="text-[11px] text-slate-400 mt-1">Trực quan hóa quy trình Todo, In Progress, Done</p>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-purple-500/40 transition">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center mb-2.5">
                <Clock className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Time Tracking Realtime</h3>
              <p className="text-[11px] text-slate-400 mt-1">Bộ đếm thời gian chính xác từng giây, tự động lưu log</p>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-emerald-500/40 transition">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-2.5">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Block Notes Editor</h3>
              <p className="text-[11px] text-slate-400 mt-1">Ghi chú dạng checklist, code block, trích dẫn mượt mà</p>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-amber-500/40 transition">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center mb-2.5">
                <BrainCircuit className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">RAG AI Vector Search</h3>
              <p className="text-[11px] text-slate-400 mt-1">Trợ lý AI hỏi đáp ngữ nghĩa từ chính tài liệu của bạn</p>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>PostgreSQL + Prisma ORM + JWT HTTP-Only</span>
          </div>
          <span className="font-mono text-[11px]">Đồ án TTTN v1.0</span>
        </div>
      </div>

      {/* CỘT PHẢI: Khung Đăng nhập / Đăng ký */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 z-10">
        <div className="w-full max-w-md bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-100 overflow-hidden transform transition-all">
          {/* Header Card với Gradient */}
          <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800 p-6 text-white text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-8 -mt-8 w-28 h-28 rounded-full bg-white/10 blur-xl pointer-events-none" />

            <h2 className="text-xl font-bold tracking-tight">
              {mode === 'login' ? 'Đăng nhập vào TaskFlow' : 'Tạo tài khoản mới'}
            </h2>
            <p className="text-xs text-indigo-100 mt-1">
              {mode === 'login'
                ? 'Nhập email và mật khẩu của bạn để mở không gian làm việc'
                : 'Mỗi người dùng có một không gian làm việc và dữ liệu hoàn toàn riêng biệt'}
            </p>

            {/* Tab Chọn Đăng nhập / Đăng ký */}
            <div className="flex bg-indigo-900/40 p-1 rounded-xl mt-5 max-w-xs mx-auto ring-1 ring-white/10">
              <button
                id="btn-tab-login"
                type="button"
                onClick={() => handleSwitchMode('login')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  mode === 'login'
                    ? 'bg-white text-indigo-900 shadow-md'
                    : 'text-indigo-200 hover:text-white'
                }`}
              >
                Đăng nhập
              </button>
              <button
                id="btn-tab-register"
                type="button"
                onClick={() => handleSwitchMode('register')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  mode === 'register'
                    ? 'bg-white text-indigo-900 shadow-md'
                    : 'text-indigo-200 hover:text-white'
                }`}
              >
                Đăng ký
              </button>
            </div>
          </div>

          {/* Form Content */}
          <div className="p-6">
            {/* Lỗi nếu có */}
            {errorMessage && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-2 text-red-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Họ tên (khi Đăng ký) */}
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Họ và tên
                  </label>
                  <div className="relative">
                    <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      id="input-auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    />
                  </div>
                </div>
              )}

              {/* Email */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Địa chỉ Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="input-auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                  />
                </div>
              </div>

              {/* Mật khẩu */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="input-auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Xác nhận mật khẩu (khi Đăng ký) */}
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Xác nhận lại mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      id="input-auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    />
                  </div>
                </div>
              )}

              {/* Nút Submit */}
              <button
                id="btn-auth-submit"
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 flex items-center justify-center space-x-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-md hover:shadow-indigo-500/20 active:scale-[0.99] transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang xử lý...</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Đăng nhập ngay' : 'Đăng ký tài khoản'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>


            {/* Footer bảo mật Cookie & JWT */}
            <div className="mt-4 flex items-center justify-center space-x-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Bảo mật JWT qua HTTP-Only Cookie chống XSS</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
