interface SafeLensLogoProps {
  size?: number;
  className?: string;
}

export function SafeLensLogo({ size = 36, className = '' }: SafeLensLogoProps) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative overflow-hidden rounded-[22%] bg-[#0D263C] shrink-0 select-none ${className}`}
    >
      <img
        src="/assets/aistudio/IMG-20261113-WA0027_2__ee64d671.jpg"
        alt="SafeLens AI"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-[50%_48.7%] scale-[1.16] pointer-events-none"
      />
    </div>
  );
}
