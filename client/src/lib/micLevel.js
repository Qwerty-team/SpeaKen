// Sound level of the microphone, 0-100, from the samples of an AnalyserNode (bytes, 128 = silence).
export const SPEECH_LEVEL = 12;

export function micLevel(samples) {
  if (!samples?.length) return 0;
  let sum = 0;
  for (const s of samples) sum += ((s - 128) / 128) ** 2;
  return Math.min(100, Math.round(Math.sqrt(sum / samples.length) * 300));
}

const KEY = "speaken_microphone";

export function savedMicrophone() {
  try {
    return localStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
}

export function saveMicrophone(deviceId) {
  try {
    localStorage.setItem(KEY, deviceId);
  } catch {
    // the choice is simply not remembered
  }
}

export function audioConstraints(deviceId = savedMicrophone()) {
  return deviceId ? { deviceId: { ideal: deviceId } } : true;
}
