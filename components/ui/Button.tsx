import { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils/helpers';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, children, ...props }, ref) => {
    const variants = {
      primary: 'border-primary bg-primary text-primary-foreground hover:bg-primary/90',
      secondary: 'border-border/40 bg-transparent text-foreground hover:border-foreground hover:bg-secondary',
      danger: 'border-destructive bg-destructive text-destructive-foreground hover:bg-destructive/90',
      success: 'border-foreground bg-foreground text-background hover:bg-foreground/90',
      ghost: 'border-transparent bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground',
    };

    const sizes = {
      sm: 'min-h-[36px] px-3 py-2 text-[10px]',
      md: 'min-h-[44px] px-5 py-3 text-xs',
      lg: 'min-h-[52px] px-7 py-4 text-sm',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none border font-bold uppercase tracking-[0.12em] transition-all duration-200 ease-snappy focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40',
          variants[variant],
          sizes[size],
          className
        )}
        disabled={isLoading || props.disabled}
        {...props}
      >
        {isLoading && (
          <svg
            className="-ml-1 h-4 w-4 animate-spin text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export { Button };
