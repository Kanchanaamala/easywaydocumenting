import React from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  className?: string;
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  hideText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  className = '',
  variant = 'dark',
  size = 'md',
  hideText = false,
}) => {
  const isLight = variant === 'light';

  const iconSizes = {
    sm: 'h-7 sm:h-8',
    md: 'h-8 sm:h-10',
    lg: 'h-10 sm:h-12',
  };

  const textSizes = {
    sm: 'text-sm sm:text-lg',
    md: 'text-base sm:text-xl',
    lg: 'text-lg sm:text-2xl',
  };

  return (
    <Link to="/" className={`inline-flex items-center gap-2 sm:gap-3 group focus:outline-none min-w-0 ${className}`}>
      {/* Official Easy Way Documenting (EW) Monogram Logo */}
      <div
        className={`relative flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300 ${
          isLight ? 'bg-white px-2.5 py-1.5 rounded-xl shadow-sm' : ''
        }`}
      >
        <img
          src="/logo.png"
          alt="Easy Way Documenting Logo"
          className={`${iconSizes[size]} w-auto object-contain drop-shadow-sm`}
        />
      </div>

      {/* Brand Name & Tagline */}
      {!hideText && (
        <div className="flex flex-col min-w-0">
          <span
            className={`font-['Poppins',sans-serif] font-bold tracking-tight leading-tight transition-colors duration-200 whitespace-nowrap ${textSizes[size]} ${
              isLight ? 'text-white' : 'text-[#17283C]'
            }`}
          >
            Easy Way <span className="text-[#20B6A3]">Documenting</span>
          </span>
          <span
            className={`text-[9px] sm:text-[10px] font-medium tracking-wider uppercase transition-colors duration-200 truncate ${
              isLight ? 'text-gray-300' : 'text-[#5C6E82]'
            }`}
          >
            Your Ideas. Our Expertise.
          </span>
        </div>
      )}
    </Link>
  );
};

export default Logo;
