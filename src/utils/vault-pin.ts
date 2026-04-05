const SHARED_SECRET = 987654321n;
const PIN_WINDOW_SECONDS = 60n;
const INT32_MASK = 0xffffffffn;
const INT32_SIGN_BIT = 0x80000000n;
const INT32_BASE = 0x100000000n;

function toInt32(value: bigint): bigint {
  const wrapped = value & INT32_MASK;
  return wrapped >= INT32_SIGN_BIT ? wrapped - INT32_BASE : wrapped;
}

export function getVaultDynamicPin(epochSeconds: number): string {
  const timeWindow = toInt32(BigInt(Math.floor(epochSeconds)) / PIN_WINDOW_SECONDS);
  const hash = toInt32(toInt32(SHARED_SECRET * timeWindow) + 12345n) % 10000n;
  const absHash = hash < 0n ? -hash : hash;
  return absHash.toString().padStart(4, '0');
}

export function getVaultPinCountdown(epochSeconds: number): number {
  const elapsedInWindow = Math.floor(epochSeconds) % Number(PIN_WINDOW_SECONDS);
  return Number(PIN_WINDOW_SECONDS) - elapsedInWindow;
}
