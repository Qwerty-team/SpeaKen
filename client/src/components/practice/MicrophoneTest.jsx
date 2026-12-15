import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SPEECH_LEVEL, audioConstraints, micLevel, saveMicrophone, savedMicrophone } from "@/lib/micLevel";

/* Checks the microphone before the recording: choose a device, speak, watch the level. Nothing is recorded. */
export default function MicrophoneTest() {
  const [state, setState] = useState("idle"); // idle | listening | heard | silent | error
  const [level, setLevel] = useState(0);
  const [devices, setDevices] = useState([]);
  const [deviceId, setDeviceId] = useState(savedMicrophone);
  const stopRef = useRef(() => {});

  useEffect(() => () => stopRef.current(), []);

  const stop = () => {
    stopRef.current();
    setLevel(0);
  };

  const start = async (id = deviceId) => {
    stop();
    let active = true;
    stopRef.current = () => {
      active = false;
    };
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints(id) });
      if (!active) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const startedAt = Date.now();
      let loud = 0;

      setState("listening");
      const timer = setInterval(() => {
        analyser.getByteTimeDomainData(samples);
        const now = micLevel(samples);
        setLevel(now);
        if (now >= SPEECH_LEVEL) loud += 1;
        if (loud >= 3) setState("heard");
        else if (Date.now() - startedAt > 5000) setState("silent");
      }, 100);

      stopRef.current = () => {
        active = false;
        clearInterval(timer);
        stream.getTracks().forEach((t) => t.stop());
        context.close().catch(() => {});
        stopRef.current = () => {};
      };
      const list = await navigator.mediaDevices.enumerateDevices();
      if (active) setDevices(list.filter((d) => d.kind === "audioinput" && d.deviceId));
    } catch {
      if (active) setState("error");
    }
  };

  const running = ["listening", "heard", "silent"].includes(state);

  return (
    <div className="mt-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Mic className="h-4 w-4" /> Microphone test
          </div>
          <p className="mt-0.5 text-sm text-stone-500">Check the sound before you record. Nothing is saved.</p>
        </div>
        {running ? (
          <Button
            variant="outline"
            onClick={() => {
              stop();
              setState("idle");
            }}
          >
            <Square className="h-4 w-4" /> Stop test
          </Button>
        ) : (
          <Button variant="outline" onClick={() => start()}>
            <Mic className="h-4 w-4" /> Test microphone
          </Button>
        )}
      </div>

      {running && (
        <>
          {devices.length > 0 && (
            <label className="mt-4 block text-sm text-stone-500">
              Microphone
              <select
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                value={deviceId}
                onChange={(e) => {
                  setDeviceId(e.target.value);
                  saveMicrophone(e.target.value);
                  start(e.target.value);
                }}
              >
                <option value="">Default microphone</option>
                {devices.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Microphone ${i + 1}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div
            className="mt-4 h-3 w-full overflow-hidden rounded-full bg-muted"
            role="meter"
            aria-label="Microphone level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={level}
          >
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${level}%` }} />
          </div>
        </>
      )}

      <div aria-live="polite">
        {state === "listening" && <p className="mt-3 text-sm text-stone-600">Say a few words, for example "Hello, my name is…"</p>}
        {state === "heard" && (
          <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> We can hear you. Your microphone works.
          </p>
        )}
        {state === "silent" && (
          <p className="mt-3 text-sm font-medium text-amber-700">
            We can't hear you yet. Speak louder, check that the microphone is not muted, or choose another one.
          </p>
        )}
        {state === "error" && (
          <p className="mt-3 text-sm font-medium text-rose-700">
            Couldn't access the microphone. Allow it in the browser settings and test again.
          </p>
        )}
      </div>
    </div>
  );
}
