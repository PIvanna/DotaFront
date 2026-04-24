'use client';

import ReactCountryFlag from 'react-country-flag';

interface CountryFlagProps {
  countryCode?: string;
  className?: string;
}

export function CountryFlag({ countryCode, className }: CountryFlagProps) {
  const normalized = (countryCode ?? '').slice(0, 2).toUpperCase();

  if (normalized === 'RU') {
    return <span className={className}>агресор</span>;
  }

  if (!/^[A-Z]{2}$/.test(normalized)) {
    return <span className={className}>N/A</span>;
  }

  return (
    <ReactCountryFlag
      countryCode={normalized}
      svg
      aria-label={normalized}
      title={normalized}
      className={className}
      style={{ width: '1.25em', height: '1.25em', lineHeight: '1.25em' }}
    />
  );
}

