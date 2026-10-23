import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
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
  CheckCircle2,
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
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const emailInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Bộ đếm thời gian thực cho Living Product Showcase
  const [demoSeconds, setDemoSeconds] = useState(2540); // 00:42:20

  useEffect(() => {
    const interval = setInterval(() => {
      setDemoSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTimer = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Tính điểm độ mạnh mật khẩu (chế độ đăng ký)
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { score: 0, text: '', color: 'bg-slate-200' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8 && /[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score === 1) return { score: 1, text: 'Mức yếu (cần tối thiểu 6 ký tự)', color: 'bg-rose-500' };
    if (score === 2) return { score: 2, text: 'Mức khá (thêm chữ hoa & số/ký tự đặc biệt)', color: 'bg-amber-500' };
    return { score: 3, text: 'Mật khẩu mạnh & an toàn', color: 'bg-emerald-500' };
  };

  const passwordStrength = getPasswordStrength(password);

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setName('');
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleSwitchMode = (newMode: 'login' | 'register') => {
    setMode(newMode);
    setErrorMessage(null);
    setInfoMessage(null);
    setTimeout(() => {
      if (newMode === 'login') {
        emailInputRef.current?.focus();
      } else {
        nameInputRef.current?.focus();
      }
    }, 50);
  };

  const handleForgotPassword = (e: React.MouseEvent) => {
    e.preventDefault();
    setInfoMessage('Vui lòng liên hệ quản trị viên để được cấp lại mật khẩu cho tài khoản nội bộ.');
    setErrorMessage(null);
  };



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (mode === 'register') {
      if (!name.trim()) {
        setErrorMessage('Vui lòng nhập họ và tên của bạn');
        nameInputRef.current?.focus();
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Mật khẩu cần tối thiểu 6 ký tự');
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
      setErrorMessage(err.message || 'Thao tác không thành công. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col lg:flex-row bg-slate-50 text-slate-800 relative overflow-y-auto overflow-x-hidden font-sans selection:bg-blue-600 selection:text-white">
      {/* Nền dạng lưới vi mô tinh xảo phong cách ánh sáng trắng - xanh */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.25) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Ánh sáng tản mạn môi trường màu xanh dương thanh lịch */}
      <div className="absolute top-[-10%] left-[-5%] w-[600px] h-[600px] rounded-full bg-blue-100/50 blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[650px] h-[650px] rounded-full bg-blue-50/70 blur-[150px] pointer-events-none" />

      {/* ============================================================== */}
      {/* CỘT TRÁI: Hero Giới thiệu & Trưng bày tính năng tối giản      */}
      {/* ============================================================== */}
      <div className="flex-1 flex flex-col justify-between p-8 sm:p-12 lg:p-16 z-10 max-w-3xl">
        <div>
          {/* Logo & Nhãn thương hiệu */}
          <div className="inline-flex items-center space-x-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-md shadow-blue-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900">TaskFlow</span>
              <span className="ml-2 text-xs font-semibold tracking-wide text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                AI Studio
              </span>
            </div>
          </div>

          {/* Tiêu đề chính */}
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.2] max-w-xl">
            Không gian làm việc cho tư duy sâu và quản trị tiến độ với AI
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-600 max-w-lg leading-relaxed">
            Hợp nhất bảng quản trị Kanban, bộ đếm thời gian tập trung realtime và trợ lý ngữ nghĩa RAG tìm kiếm thông minh từ toàn bộ ghi chú của bạn.
          </p>

          {/* Thẻ Showcase mô phỏng sản phẩm thực tế - Tối giản hiện đại */}
          <div className="mt-8 max-w-xl rounded-2xl bg-white border border-slate-200/90 p-5 shadow-lg shadow-slate-200/50 relative overflow-hidden">
            {/* Thanh trạng thái phiên đang chạy */}
            <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                </span>
                <span className="text-xs font-semibold text-emerald-700">Phiên tập trung đang chạy</span>
              </div>
              <div className="flex items-center space-x-1.5 font-mono text-xs bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 font-medium">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                <span className="tabular-nums">{formatTimer(demoSeconds)}</span>
              </div>
            </div>

            {/* Thẻ công việc chi tiết */}
            <div className="space-y-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-600 rounded border border-rose-200">
                    Ưu tiên cao
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-blue-50 text-blue-700 rounded border border-blue-200">
                    Đồ án TTTN
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-800 mt-2">
                  Tối ưu hóa pipeline RAG vector search & semantic chunking
                </h3>
              </div>

              {/* Thanh tiến độ */}
              <div>
                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                  <span>Tiến độ hoàn thành</span>
                  <span className="font-semibold text-slate-700">3 / 4 mục (75%)</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full w-3/4 transition-all duration-500" />
                </div>
              </div>

              {/* RAG Context Snippet */}
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs flex items-start space-x-2.5">
                <BrainCircuit className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-slate-700 leading-relaxed text-[12px]">
                  <span className="font-semibold text-blue-800">Trợ lý RAG Copilot:</span> Tìm thấy 3 ghi chú kiến trúc hệ thống liên quan trực tiếp đến tác vụ này trong kho tri thức cá nhân.
                </div>
              </div>
            </div>
          </div>

          {/* 3 tính năng cốt lõi tinh tế */}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 max-w-xl">
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span className="font-medium">Bảng Kanban & Lịch biểu</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span className="font-medium">Theo dõi thời gian Pomodoro</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span className="font-medium">Hỏi đáp AI RAG tri thức</span>
            </div>
          </div>
        </div>

        {/* Chân trang thông tin */}
        <div className="mt-8 pt-5 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center space-x-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Môi trường làm việc bảo mật cao</span>
          </div>
          <span className="text-[11px] font-medium text-slate-400">TaskFlow Personal Edition</span>
        </div>
      </div>

      {/* ============================================================== */}
      {/* CỘT PHẢI: Khung Đăng nhập & Đăng ký - Trắng & Xanh Dương      */}
      {/* ============================================================== */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16 z-10">
        <div className="w-full max-w-md bg-white text-slate-900 rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-200 p-8 sm:p-10 relative overflow-hidden">
          {/* Thanh viền điểm nhấn màu xanh dương ở đỉnh thẻ */}
          <div className="absolute inset-x-0 top-0 h-1 bg-blue-600" />

          {/* Header & Tab Selector */}
          <div className="mb-6">
            {/* Bộ chọn Tab tối giản */}
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/80 mb-6">
              <button
                id="btn-tab-login"
                type="button"
                onClick={() => handleSwitchMode('login')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                  mode === 'login'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Đăng nhập
              </button>
              <button
                id="btn-tab-register"
                type="button"
                onClick={() => handleSwitchMode('register')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                  mode === 'register'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tạo tài khoản
              </button>
            </div>

            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              {mode === 'login' ? 'Chào mừng bạn quay lại' : 'Tạo không gian cá nhân'}
            </h2>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              {mode === 'login'
                ? 'Nhập thông tin tài khoản để tiếp tục công việc của bạn.'
                : 'Mỗi tài khoản sở hữu một workspace độc lập, an toàn và riêng tư.'}
            </p>
          </div>

          {/* Hộp thông báo gợi ý nếu có */}
          {infoMessage && (
            <div className="mb-5 p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-start space-x-2.5 text-blue-800 text-xs">
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
              <span className="leading-snug">{infoMessage}</span>
            </div>
          )}

          {/* Hộp thông báo lỗi nếu có */}
          {errorMessage && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start space-x-2.5 text-rose-700 text-xs"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <span className="leading-snug">{errorMessage}</span>
            </div>
          )}

          {/* Biểu mẫu Form - KHÔNG PLACEHOLDER Ở EMAIL VÀ HỌ TÊN */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Họ và tên (khi Đăng ký) - Không dùng placeholder */}
            {mode === 'register' && (
              <div>
                <label htmlFor="input-auth-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Họ và tên
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    ref={nameInputRef}
                    id="input-auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-none transition"
                  />
                </div>
              </div>
            )}

            {/* Email - Không dùng placeholder */}
            <div>
              <label htmlFor="input-auth-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Địa chỉ email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  ref={emailInputRef}
                  id="input-auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-none transition"
                />
              </div>
            </div>

            {/* Mật khẩu */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="input-auth-password" className="text-xs font-semibold text-slate-700">
                  Mật khẩu
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[11px] text-blue-600 hover:text-blue-700 font-medium transition cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  id="input-auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition p-1 cursor-pointer"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Thước đo độ an toàn mật khẩu khi tạo tài khoản */}
              {mode === 'register' && password.length > 0 && (
                <div className="mt-2 space-y-1.5" aria-live="polite">
                  <div className="flex gap-1.5 h-1.5">
                    <div
                      className={`flex-1 rounded-full transition-colors ${
                        passwordStrength.score >= 1 ? passwordStrength.color : 'bg-slate-200'
                      }`}
                    />
                    <div
                      className={`flex-1 rounded-full transition-colors ${
                        passwordStrength.score >= 2 ? passwordStrength.color : 'bg-slate-200'
                      }`}
                    />
                    <div
                      className={`flex-1 rounded-full transition-colors ${
                        passwordStrength.score >= 3 ? passwordStrength.color : 'bg-slate-200'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium block">{passwordStrength.text}</span>
                </div>
              )}
            </div>

            {/* Xác nhận mật khẩu (khi Đăng ký) */}
            {mode === 'register' && (
              <div>
                <label htmlFor="input-auth-confirm-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Xác nhận lại mật khẩu
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    id="input-auth-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition p-1 cursor-pointer"
                    aria-label={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {/* Tùy chọn Ghi nhớ đăng nhập (chế độ Login) */}
            {mode === 'login' && (
              <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5">
                <label className="flex items-center space-x-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>Duy trì đăng nhập trên thiết bị này</span>
                </label>
              </div>
            )}

            {/* Nút Submit chính màu xanh dương */}
            <button
              id="btn-auth-submit"
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 flex items-center justify-center space-x-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-500/20 active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Đăng nhập vào không gian' : 'Tạo tài khoản mới'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>



          {/* Chuyển đổi nhanh cuối Form */}
          <div className="mt-4 text-center text-xs text-slate-500">
            {mode === 'login' ? (
              <span>
                Chưa có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => handleSwitchMode('register')}
                  className="text-blue-600 hover:text-blue-700 font-semibold transition cursor-pointer"
                >
                  Tạo tài khoản mới
                </button>
              </span>
            ) : (
              <span>
                Đã có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => handleSwitchMode('login')}
                  className="text-blue-600 hover:text-blue-700 font-semibold transition cursor-pointer"
                >
                  Đăng nhập ngay
                </button>
              </span>
            )}
          </div>

          {/* Cam kết bảo mật */}
          <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-center space-x-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>Phiên làm việc bảo mật độc lập qua mã hóa đầu cuối</span>
          </div>
        </div>
      </div>
    </div>
  );
};
