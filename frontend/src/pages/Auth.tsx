import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { loginUser, registerUser, type RegisterPayload } from '../api/client';
import toast from 'react-hot-toast';
import { useMutation } from '@tanstack/react-query';
import {
  ArrowRight,
  Building2,
  Camera,
  CreditCard,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  Zap,
} from 'lucide-react';
import './Auth.css';

type RegisterStep = 1 | 2 | 3;

const REGISTER_STEPS: { num: RegisterStep; label: string }[] = [
  { num: 1, label: 'Basic Info' },
  { num: 2, label: 'Business Details' },
  { num: 3, label: 'Password' },
];

export default function AuthPage() {
  const { login } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState<RegisterStep>(1);

  // Common fields
  const [pan, setPan] = useState('');

  // Login fields
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Register fields
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [address, setAddress] = useState('');
  const [isNewBusiness] = useState(true);

  const loginMutation = useMutation({
    mutationFn: loginUser,
    onSuccess: (res) => {
      toast.success('Logged in successfully');
      login(res.token, res.user);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Login failed');
    },
  });

  const registerMutation = useMutation({
    mutationFn: registerUser,
    onSuccess: (res) => {
      toast.success('Registered successfully');
      login(res.token, res.user);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Registration failed');
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact || !password) {
      toast.error('Contact and Password are required');
      return;
    }

    const isEmail = contact.includes('@');
    const loginEmail = isEmail ? contact : undefined;
    const loginPhone = !isEmail ? contact : undefined;

    loginMutation.mutate({ email: loginEmail, phone: loginPhone, password });
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();

    if (step === 1) {
      if (!ownerName.trim() || !email.trim() || !phone.trim()) {
        toast.error('Both Email and Phone are required for registration');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!businessName.trim() || !pan.trim()) {
        toast.error('Business Name and PAN are required');
        return;
      }
      if (!/^\d{9}$/.test(pan.trim())) {
        toast.error('PAN must be exactly 9 digits');
        return;
      }
      setStep(3);
      return;
    }

    if (!password || password !== confirmPassword) {
      toast.error('Passwords do not match or are empty');
      return;
    }

    const payload: RegisterPayload = {
      businessName,
      ownerName,
      pan,
      address,
      email,
      phone,
      password,
      isNewBusiness,
    };

    registerMutation.mutate(payload);
  };

  const cardTitle = isLogin
    ? 'Welcome Back'
    : step === 1
      ? 'Create your account'
      : step === 2
        ? 'Your Business'
        : 'Secure your account';

  const cardSubtitle = isLogin
    ? 'Sign in to manage your receipts & VAT.'
    : step === 1
      ? 'Start with your contact information.'
      : step === 2
        ? 'Tell us a little about your business.'
        : 'Choose a password to finish.';

  const progressWidth = step === 1 ? '0%' : step === 2 ? '50%' : '100%';

  return (
    <div className="kaji-auth-shell">
      {/* Kathmandu skyline silhouette blended softly behind the waves */}
      <div className="kaji-auth-bg-skyline" aria-hidden="true" />

      {/* Layered sweeping blue SVG waves */}
      <svg
        className="kaji-auth-bg-waves"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="kajiOuterWave" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f5be0" />
            <stop offset="55%" stopColor="#0a4bc7" />
            <stop offset="100%" stopColor="#053294" />
          </linearGradient>
          <linearGradient id="kajiInnerWave" x1="0%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#073191" />
            <stop offset="60%" stopColor="#04246d" />
            <stop offset="100%" stopColor="#021952" />
          </linearGradient>
          <linearGradient id="kajiBottomBackWave" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#689cf2" />
            <stop offset="100%" stopColor="#9ec2f8" />
          </linearGradient>
          <linearGradient id="kajiBottomFrontWave" x1="0%" y1="0%" x2="100%" y2="80%">
            <stop offset="0%" stopColor="#eef4fc" />
            <stop offset="100%" stopColor="#c9ddfb" />
          </linearGradient>
        </defs>

        {/* Outer royal-blue sweeping left curve */}
        <path
          d="M0,0 L710,0 C515,125 405,295 450,535 C485,710 565,820 665,900 L0,900 Z"
          fill="url(#kajiOuterWave)"
        />
        {/* Deep navy primary left curve */}
        <path
          d="M0,0 L560,0 C455,140 390,340 420,565 C445,730 495,835 550,900 L0,900 Z"
          fill="url(#kajiInnerWave)"
        />

        {/* Soft bottom-center blue wave */}
        <path
          d="M270,900 C430,720 675,650 935,730 C1110,785 1230,850 1320,900 Z"
          fill="url(#kajiBottomBackWave)"
          opacity="0.82"
        />
        {/* Soft highlight inner wave crest */}
        <path
          d="M365,900 C515,745 735,690 965,775 C1095,825 1175,865 1245,900 Z"
          fill="url(#kajiBottomFrontWave)"
          opacity="0.65"
        />
      </svg>

      {/* Bottom-right soft blue orb accent */}
      <div className="kaji-auth-bg-orb" aria-hidden="true" />

      <div className="kaji-auth-container">
        {/* Left Branding & Features Panel */}
        <aside className="kaji-auth-brand">
          <img
            src="/kaji-logo-full.png"
            alt="Kaji.ai"
            className="kaji-auth-brand__logo"
          />

          <h1 className="kaji-auth-brand__title">
            VAT Filing,
            <span className="kaji-auth-brand__title-accent">Made Simple</span>
          </h1>

          <p className="kaji-auth-brand__subtitle">
            AI-Powered receipt extraction, automation, registers &amp; easy IRD filing
          </p>

          <div className="kaji-auth-features">
            <div className="kaji-auth-feature">
              <div className="kaji-auth-feature__icon">
                <Camera size={22} />
              </div>
              <div>
                <div className="kaji-auth-feature__title">AI Receipt Extraction</div>
                <div className="kaji-auth-feature__desc">Upload a receipt, get clean data</div>
              </div>
            </div>

            <div className="kaji-auth-feature">
              <div className="kaji-auth-feature__icon">
                <ShieldCheck size={22} />
              </div>
              <div>
                <div className="kaji-auth-feature__title">VAT Compliance</div>
                <div className="kaji-auth-feature__desc">Generate Annex 10 &amp; 13 registers</div>
              </div>
            </div>

            <div className="kaji-auth-feature">
              <div className="kaji-auth-feature__icon">
                <Zap size={22} />
              </div>
              <div>
                <div className="kaji-auth-feature__title">Auto File to IRD</div>
                <div className="kaji-auth-feature__desc">Let us fill your VAT return</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Auth Card */}
        <section className="kaji-auth-card-wrapper">
          <div className="kaji-auth-card">
            <div className="kaji-auth-card__logo">
              <img src="/kaji-logo-icon.png" alt="Kaji.ai icon" />
            </div>

            <h2 className="kaji-auth-card__title">{cardTitle}</h2>
            <p className="kaji-auth-card__subtitle">{cardSubtitle}</p>

            {/* Login / Register Toggle */}
            <div className="kaji-auth-toggle" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={isLogin}
                className={`kaji-auth-toggle__btn ${isLogin ? 'kaji-auth-toggle__btn--active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  setIsLogin(true);
                }}
              >
                Login
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!isLogin}
                className={`kaji-auth-toggle__btn ${!isLogin ? 'kaji-auth-toggle__btn--active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  setIsLogin(false);
                  setStep(1);
                }}
              >
                Register
              </button>
            </div>

            {isLogin ? (
              <form onSubmit={handleLogin} className="kaji-auth-form">
                <div className="kaji-auth-field">
                  <label className="kaji-auth-label" htmlFor="login-contact">
                    Email or Phone
                  </label>
                  <div className="kaji-auth-input-wrap">
                    <span className="kaji-auth-input-icon">
                      <Mail size={18} />
                    </span>
                    <input
                      id="login-contact"
                      type="text"
                      className="kaji-auth-input"
                      required
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="you@example.com or 98XXXXXXXX"
                    />
                  </div>
                </div>

                <div className="kaji-auth-field">
                  <label className="kaji-auth-label" htmlFor="login-password">
                    Password
                  </label>
                  <div className="kaji-auth-input-wrap">
                    <span className="kaji-auth-input-icon">
                      <Lock size={18} />
                    </span>
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      className="kaji-auth-input kaji-auth-input--with-toggle"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      className="kaji-auth-eye-btn"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                    </button>
                  </div>
                </div>

                <div className="kaji-auth-options">
                  <label className="kaji-auth-remember">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    className="kaji-auth-forgot"
                    onClick={() =>
                      toast('Password reset is not configured yet. Please contact your admin.')
                    }
                  >
                    Forgot Password?
                  </button>
                </div>

                <button
                  type="submit"
                  className="kaji-auth-submit"
                  disabled={loginMutation.isPending}
                >
                  <span>{loginMutation.isPending ? 'Loading...' : 'Sign in'}</span>
                  {!loginMutation.isPending && <ArrowRight size={18} />}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="kaji-auth-form">
                <div className="kaji-auth-stepper" aria-label="Registration steps">
                  <div className="kaji-auth-stepper__line">
                    <div
                      className="kaji-auth-stepper__line-fill"
                      style={{ width: progressWidth }}
                    />
                  </div>
                  {REGISTER_STEPS.map(({ num, label }) => {
                    const isActive = step === num;
                    const isDone = step > num;
                    return (
                      <button
                        key={num}
                        type="button"
                        className={`kaji-auth-step ${isActive ? 'kaji-auth-step--active' : ''} ${
                          isDone ? 'kaji-auth-step--done' : ''
                        }`}
                        disabled={num > step}
                        onClick={() => {
                          if (num < step) setStep(num);
                        }}
                      >
                        <span className="kaji-auth-step__circle">{num}</span>
                        <span className="kaji-auth-step__label">{label}</span>
                      </button>
                    );
                  })}
                </div>

                {step === 1 && (
                  <>
                    <div className="kaji-auth-field">
                      <label className="kaji-auth-label" htmlFor="reg-owner">
                        Owner name
                      </label>
                      <div className="kaji-auth-input-wrap">
                        <span className="kaji-auth-input-icon">
                          <User size={18} />
                        </span>
                        <input
                          id="reg-owner"
                          type="text"
                          className="kaji-auth-input"
                          required
                          value={ownerName}
                          onChange={(e) => setOwnerName(e.target.value)}
                          placeholder="Business owner’s full name"
                        />
                      </div>
                    </div>

                    <div className="kaji-auth-field">
                      <label className="kaji-auth-label" htmlFor="reg-email">
                        Email address
                      </label>
                      <div className="kaji-auth-input-wrap">
                        <span className="kaji-auth-input-icon">
                          <Mail size={18} />
                        </span>
                        <input
                          id="reg-email"
                          type="email"
                          className="kaji-auth-input"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                        />
                      </div>
                    </div>

                    <div className="kaji-auth-field">
                      <label className="kaji-auth-label" htmlFor="reg-phone">
                        Phone number
                      </label>
                      <div className="kaji-auth-input-wrap">
                        <span className="kaji-auth-input-icon">
                          <Phone size={18} />
                        </span>
                        <input
                          id="reg-phone"
                          type="tel"
                          className="kaji-auth-input"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="98XXXXXXXX"
                        />
                      </div>
                    </div>

                    <button type="submit" className="kaji-auth-submit">
                      <span>Continue</span>
                      <ArrowRight size={18} />
                    </button>
                  </>
                )}

                {step === 2 && (
                  <>
                    <div className="kaji-auth-field">
                      <label className="kaji-auth-label" htmlFor="reg-business">
                        Business name
                      </label>
                      <div className="kaji-auth-input-wrap">
                        <span className="kaji-auth-input-icon">
                          <Building2 size={18} />
                        </span>
                        <input
                          id="reg-business"
                          type="text"
                          className="kaji-auth-input"
                          required
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          placeholder="e.g. Acme Corporation"
                        />
                      </div>
                    </div>

                    <div className="kaji-auth-field">
                      <label className="kaji-auth-label" htmlFor="reg-pan">
                        PAN number
                      </label>
                      <div className="kaji-auth-input-wrap">
                        <span className="kaji-auth-input-icon">
                          <CreditCard size={18} />
                        </span>
                        <input
                          id="reg-pan"
                          type="text"
                          className="kaji-auth-input"
                          required
                          pattern="\d{9}"
                          maxLength={9}
                          value={pan}
                          onChange={(e) => setPan(e.target.value.replace(/\D/g, '').slice(0, 9))}
                          placeholder="e.g. 123456789"
                        />
                      </div>
                    </div>

                    <div className="kaji-auth-field">
                      <label className="kaji-auth-label" htmlFor="reg-address">
                        Address
                      </label>
                      <div className="kaji-auth-input-wrap">
                        <span className="kaji-auth-input-icon">
                          <MapPin size={18} />
                        </span>
                        <input
                          id="reg-address"
                          type="text"
                          className="kaji-auth-input"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="e.g. Thamel, Kathmandu"
                        />
                      </div>
                    </div>

                    <button type="submit" className="kaji-auth-submit">
                      <span>Continue</span>
                      <ArrowRight size={18} />
                    </button>

                    <button
                      type="button"
                      className="kaji-auth-back-link"
                      onClick={() => setStep(1)}
                    >
                      ← Back to Basic Info
                    </button>
                  </>
                )}

                {step === 3 && (
                  <>
                    <div className="kaji-auth-field">
                      <label className="kaji-auth-label" htmlFor="reg-password">
                        Password
                      </label>
                      <div className="kaji-auth-input-wrap">
                        <span className="kaji-auth-input-icon">
                          <Lock size={18} />
                        </span>
                        <input
                          id="reg-password"
                          type={showPassword ? 'text' : 'password'}
                          className="kaji-auth-input kaji-auth-input--with-toggle"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="At least 8 characters"
                        />
                        <button
                          type="button"
                          className="kaji-auth-eye-btn"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                        </button>
                      </div>
                    </div>

                    <div className="kaji-auth-field">
                      <label className="kaji-auth-label" htmlFor="reg-confirm-password">
                        Confirm password
                      </label>
                      <div className="kaji-auth-input-wrap">
                        <span className="kaji-auth-input-icon">
                          <Lock size={18} />
                        </span>
                        <input
                          id="reg-confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          className="kaji-auth-input kaji-auth-input--with-toggle"
                          required
                          minLength={6}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter your password"
                        />
                        <button
                          type="button"
                          className="kaji-auth-eye-btn"
                          onClick={() => setShowConfirmPassword((s) => !s)}
                          aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                        >
                          {showConfirmPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="kaji-auth-submit"
                      disabled={registerMutation.isPending}
                    >
                      <span>{registerMutation.isPending ? 'Loading...' : 'Register'}</span>
                      {!registerMutation.isPending && <ArrowRight size={18} />}
                    </button>

                    <button
                      type="button"
                      className="kaji-auth-back-link"
                      onClick={() => setStep(2)}
                    >
                      ← Back to Business Details
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
