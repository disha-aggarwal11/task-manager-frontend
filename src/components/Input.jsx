import { AlertCircle } from 'lucide-react';

const Input = ({
  label,
  type = 'text',
  name,
  value,
  onChange,
  placeholder,
  error,
  helperText,
  required = false,
  disabled = false,
  className = '',
  labelClassName = '',
  inputSize = 'md',
  id,
  ...props
}) => {
  const inputId = id || name || label?.toLowerCase().replace(/\s+/g, '-');
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;
  const ariaDescribedBy = error ? errorId : helperText ? helperId : undefined;
  const heightClass = inputSize === 'sm' ? 'h-9' : 'h-11';

  return (
    <div className="w-full flex flex-col text-left">
      {label && (
        <label
          htmlFor={inputId}
          className={`mb-1 block select-none text-xs font-medium text-neutral-700 ${labelClassName}`}
        >
          {label}
          {required && <span className="text-[#d94343] ml-0.5" aria-hidden="true">*</span>}
        </label>
      )}

      <div className="relative">
        <input
          id={inputId}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={ariaDescribedBy}
          className={`${heightClass} w-full rounded-lg border bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 transition-[border-color,box-shadow] duration-200 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
            error
              ? 'border-red-400 pr-10 focus:border-red-500 focus:ring-2 focus:ring-red-500/10'
              : 'border-neutral-200 hover:border-neutral-300 focus:border-[#1d5335] focus:ring-2 focus:ring-[#1d5335]/10'
          } ${className}`}
          {...props}
        />

        {error && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#d94343]">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>

      {error ? (
        <p id={errorId} className="mt-1 text-xs text-red-600" role="alert">{error}</p>
      ) : helperText ? (
        <p id={helperId} className="mt-1 text-xs text-neutral-500">{helperText}</p>
      ) : null}
    </div>
  );
};

export default Input;
