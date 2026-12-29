// Formas curvas naranja y amarillo que decoran la bienvenida y los banners.
export function Swoosh({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d="M0 210C90 150 190 250 400 120V300H0Z" fill="#FFC21A" />
      <path d="M0 250C110 190 220 290 400 170V300H0Z" fill="#FF8A00" />
    </svg>
  );
}
