import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const PasswordInput = ({
  label = 'Password',
  name = 'password',
  value,
  onChange,
  placeholder = '••••••••',
  error,
  helperText,
  required = false,
  disabled = false,
  className = '',
  labelClassName = '',
  inputSize = 'md',
  id,
  rightAction,
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const inputId = id || name;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;
  const ariaDescribedBy = error ? errorId : helperText ? helperId : undefined;
  const heightClass = inputSize === 'sm' ? 'h-9' : 'h-11';

  return (
    <div className="w-full flex flex-col text-left">
      <div className="mb-1 flex items-center justify-between">
        {label && (
          <label htmlFor={inputId} className={`block select-none text-xs font-medium text-neutral-700 ${labelClassName}`}>
            {label}
            {required && <span className="text-[#d94343] ml-0.5" aria-hidden="true">*</span>}
          </label>
        )}
        {rightAction}
      </div>

      <div className="relative">
        <input
          id={inputId}
          name={name}
          type={showPassword ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={ariaDescribedBy}
          className={`${heightClass} w-full rounded-lg border bg-white px-3 pr-10 text-sm text-neutral-900 placeholder:text-neutral-400 transition-[border-color,box-shadow] duration-200 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/10'
              : 'border-neutral-200 hover:border-neutral-300 focus:border-[#1d5335] focus:ring-2 focus:ring-[#1d5335]/10'
          } ${className}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShowPassword(p => !p)}
          disabled={disabled}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-neutral-400 transition-colors hover:text-neutral-700 focus:outline-none"
        >
          {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      {error ? (
        <p id={errorId} className="mt-1 text-xs text-red-600" role="alert">{error}</p>
      ) : helperText ? (
        <p id={helperId} className="mt-1 text-xs text-neutral-500">{helperText}</p>
      ) : null}
    </div>
  );
};

export default PasswordInput;
