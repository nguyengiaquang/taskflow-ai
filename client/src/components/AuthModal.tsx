import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { api } from '../services/api';
import { User } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: User) => void;
  initialMode?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  initialMode = 'login',
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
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

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMessage(null);
      setInfoMessage(null);
      setTimeout(() => {
        if (initialMode === 'login') {
          emailInputRef.current?.focus();
        } else {
          nameInputRef.current?.focus();
        }
      }, 50);
    }
  }, [isOpen, initialMode]);

  // Đóng modal khi nhấn Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Tính điểm độ mạnh mật khẩu (dành cho chế độ đăng ký)
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { score: 0, text: '', color: 'bg-slate-200' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8 && /[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score === 1) return { score: 1, text: 'Mức yếu (tối thiểu 6 ký tự)', color: 'bg-rose-500' };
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
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Thao tác không thành công. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 p-7 sm:p-8 overflow-hidden transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Viền trên màu xanh dương */}
        <div className="absolute inset-x-0 top-0 h-1 bg-blue-600" />

        {/* Nút đóng */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
          aria-label="Đóng cửa sổ"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Modal */}
        <div className="mb-6">
          <div className="flex items-center space-x-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm shadow-blue-500/20">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold tracking-tight text-slate-900">TaskFlow Studio</span>
          </div>

          {/* Tab chọn Đăng nhập / Đăng ký */}
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/80 mb-5">
            <button
              type="button"
              onClick={() => handleSwitchMode('login')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                mode === 'login'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('register')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                mode === 'register'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tạo tài khoản
            </button>
          </div>

          <h3 className="text-xl font-bold text-slate-900 tracking-tight">
            {mode === 'login' ? 'Chào mừng bạn quay lại' : 'Tạo không gian làm việc mới'}
          </h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            {mode === 'login'
              ? 'Đăng nhập để đồng bộ ghi chú, bảng Kanban và kho tri thức AI.'
              : 'Trải nghiệm hệ thống quản trị năng suất thế hệ mới với bảo mật cao.'}
          </p>
        </div>

        {/* Hộp gợi ý nếu có */}
        {infoMessage && (
          <div className="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-start space-x-2.5 text-blue-800 text-xs">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
            <span className="leading-snug">{infoMessage}</span>
          </div>
        )}

        {/* Hộp lỗi nếu có */}
        {errorMessage && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start space-x-2.5 text-rose-700 text-xs"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
            <span className="leading-snug">{errorMessage}</span>
          </div>
        )}

        {/* Form - KHÔNG PLACEHOLDER Ở EMAIL VÀ HỌ TÊN */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tên người dùng (chỉ hiện khi Đăng ký) - Không placeholder */}
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Họ và tên
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  ref={nameInputRef}
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-none transition"
                />
              </div>
            </div>
          )}

          {/* Email - Không placeholder */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Địa chỉ email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                ref={emailInputRef}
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
              <label className="text-xs font-semibold text-slate-700">Mật khẩu</label>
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

            {/* Độ an toàn mật khẩu khi đăng ký */}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Xác nhận lại mật khẩu
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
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

          {/* Ghi nhớ đăng nhập trên modal */}
          {mode === 'login' && (
            <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5">
              <label className="flex items-center space-x-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span>Duy trì đăng nhập</span>
              </label>
            </div>
          )}

          {/* Nút hành động Submit */}
          <button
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



        {/* Chuyển đổi nhanh cuối Modal */}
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

        {/* Cam kết an toàn */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-center space-x-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <span>Phiên làm việc bảo mật độc lập qua mã hóa đầu cuối</span>
        </div>
      </div>
    </div>
  );
};
