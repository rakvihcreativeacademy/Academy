export default function DigitalWordmark({ lazy = false }: { lazy?: boolean }) {
  return (
    <span className="rk-digital-wordmark" aria-hidden="true">
      <img src="/brand/rakvih-digital-neon.png" alt="" width={1439} height={360} loading={lazy ? 'lazy' : undefined} />
    </span>
  );
}
