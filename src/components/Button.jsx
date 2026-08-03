import React from 'react';

const Button = ({
  children,
  type = 'button',
  variant = 'primary',
  fullWidth = false,
  isLoading = false,
  loadingText = 'Authenticating...',
  icon: Icon,
  onClick,
  disabled = false,
  className = '',
  ...props
}) => {
  const baseStyles =
    'inline-flex h-12 items-center justify-center rounded-[10px] px-4 text-sm font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50';

  const variants = {
    primary:
      'bg-[#1d5335] text-white shadow-sm shadow-[#1d5335]/20 hover:bg-[#17462d] hover:shadow-md hover:shadow-[#1d5335]/25 active:scale-[0.99] focus:ring-[#1d5335]/20',
    secondary:
      'bg-[#f2f0ea] hover:bg-[#e8e4da] text-[#1a1a1a] border border-[#e2ded6] focus:ring-[#1d5335]/30',
    outline:
      'bg-white hover:bg-stone-50 text-[#1a1a1a] border border-[#e2ded6] focus:ring-[#1d5335]/30',
    ghost:
      'bg-transparent hover:bg-[#f2f0ea] text-stone-600 hover:text-[#1a1a1a] focus:ring-[#1d5335]/30',
    social:
      'border border-neutral-200 bg-white text-neutral-700 shadow-sm hover:border-neutral-300 hover:bg-neutral-50 hover:shadow active:scale-[0.99] focus:ring-neutral-200/80',
  };

  const widthStyle = fullWidth ? 'w-full' : '';

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || isLoading}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${widthStyle} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center justify-center gap-2.5">
          <svg
            className="h-[18px] w-[18px] animate-spin text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-20"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className="opacity-90"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span className="font-medium">{loadingText}</span>
        </span>
      ) : (
        <span className="flex items-center justify-center gap-2.5">
          {Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
          <span>{children}</span>
        </span>
      )}
    </button>
  );
};

export default Button;
