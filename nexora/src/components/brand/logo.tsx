import { useId } from "react";
import { cn } from "@/lib/utils/cn";

/** Símbolo NEXORA: o “N” liga dois pontos e termina no ponto rosa (fonte: public/brand, scripts/brand). */
export function LogoMark({ className }: { className?: string }) {
  const gid = `nx-flow-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 512 512" className={cn("size-7", className)} aria-hidden>
      <defs><linearGradient id={gid} x1="150" y1="150" x2="362" y2="362" gradientUnits="userSpaceOnUse">
<stop offset="0" stopColor="#7CC4F2"/><stop offset="1" stopColor="#FF168D"/></linearGradient></defs>
<rect width="512" height="512" rx="118" fill="#0F2942"/>
<path d="M150 150 L362 362" stroke={`url(#${gid})`} strokeWidth="58" strokeLinecap="round"/>
<path d="M150 362 V150" stroke="#FFFFFF" strokeWidth="58" strokeLinecap="round"/>
<path d="M362 362 V150" stroke="#FFFFFF" strokeWidth="58" strokeLinecap="round"/>
<circle cx="362" cy="150" r="46" fill="#FF168D"/>
    </svg>
  );
}

/** Logotipo com o “O” em órbita (texto convertido em curvas). */
export function Wordmark({ className, inverted }: { className?: string; inverted?: boolean }) {
  const color = inverted ? "#FFFFFF" : "#0F2942";
  return (
    <svg viewBox="-60 -60 6842 1120" className={cn("h-[15px] w-auto", className)} role="img" aria-label="NEXORA">
      <path d="M114.52 1000V0H472.74L858.22 821.92H904.93L877.53 846.57V0H1083.01V1000H722.05L336.58 178.08H289.86L317.26 153.43V1000Z" fill={color}/><path d="M1406.78 1000V0H1619.66V1000ZM1592.26 1000V818.08H2033.08V1000ZM1592.26 582.74V400.82H2000.21V582.74ZM1592.26 181.92V0H2023.22V181.92Z" fill={color}/><path d="M2213.29 1000 2557.12 467.67 2559.04 490.41 2242.33 0H2483.56L2681.92 317.4H2713.43L2909.18 0H3142.6L2823.97 493.97L2820.69 471.23L3173.84 1000H2932.6L2700.14 642.74H2668.63L2446.71 1000Z" fill={color}/><circle cx="3874.5" cy="500.0" r="418.6" fill="none" stroke={color} strokeWidth="218.6"/><circle cx="4170.5" cy="204.0" r="170.5" fill="#FF168D"/><path d="M4675.34 1000V-7.4H4893.97V1000ZM5282.6 1000 4986.58 569.18H5227.54L5536.71 1000ZM4833.7 676.71V503.84H5082.06Q5132.6 503.84 5169.18 483.56Q5205.75 463.29 5226.1 426.51Q5246.44 389.73 5246.44 341.37Q5246.44 292.06 5226.1 255.27Q5205.75 218.49 5169.18 198.01Q5132.6 177.54 5082.06 177.54H4833.7V-7.4H5064.11Q5188.08 -7.4 5278.91 29.79Q5369.73 66.99 5418.77 140.75Q5467.81 214.52 5467.81 325.62V347.53Q5467.81 458.63 5418.08 531.44Q5368.36 604.25 5278.22 640.48Q5188.08 676.71 5064.11 676.71Z" fill={color}/><path d="M5672.26 1000 6004.73 0H6358.7L6702.12 1000H6476.51L6195.55 150.96L6266.1 180H6091.03L6163.77 150.96L5890.89 1000ZM5919.93 748.36 5987.19 566.44H6382.26L6449.52 748.36Z" fill={color}/>
    </svg>
  );
}

export function Logo({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <Wordmark inverted={inverted} />
    </span>
  );
}
