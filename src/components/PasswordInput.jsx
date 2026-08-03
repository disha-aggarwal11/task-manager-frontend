import React, { useState } from 'react';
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
  id,
  rightAction,
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const inputId = id || name;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;
  const ariaDescribedBy = error ? errorId : helperText ? helperId : undefined;

  return (
    <div className="w-full flex flex-col text-left">
      <div className="mb-2 flex items-center justify-between">
        {label && (
          <label
            htmlFor={inputId}
            className={`block select-none text-sm font-medium text-neutral-700 ${labelClassName}`}
          >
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
          className={`h-12 w-full rounded-[10px] border bg-white px-3.5 pr-11 text-sm text-neutral-900 placeholder:text-neutral-400 transition-[border-color,box-shadow] duration-200 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-500/10'
              : 'border-neutral-200 hover:border-neutral-300 focus:border-[#1d5335] focus:ring-4 focus:ring-[#1d5335]/10'
          } ${className}`}
          {...props}
        />

        <button
          type="button"
          onClick={togglePasswordVisibility}
          disabled={disabled}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-400 transition-colors hover:text-neutral-700 focus:outline-none"
        >
          {showPassword ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {error ? (
        <p id={errorId} className="mt-1.5 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="mt-1.5 text-xs text-neutral-500">
          {helperText}
        </p>
      ) : null}
    </div>
  );
};

export default PasswordInput;
