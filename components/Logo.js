export default function Logo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="40" height="40" rx="10" fill="#1a5c2a"/>
      <path d="M8 28L16 12L24 22L28 16L34 28H8Z" fill="white" fillOpacity="0.9"/>
      <circle cx="28" cy="13" r="3" fill="#4ade80"/>
    </svg>
  );
}
