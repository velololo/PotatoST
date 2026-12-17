// Short, locally synthesized sounds. Only initialize after a user gesture.
export function makeAudio() {
    let ctx, noise, last = -Infinity;
    function unlock() {
        try {
            ctx ??= new AudioContext();
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            if (!noise) {
                noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.12), ctx.sampleRate);
                const data = noise.getChannelData(0);
                for (let i=0; i<data.length; ++i) data[i] = Math.random() * 2 - 1;
            }
        } catch { /* Audio is optional. */ }
    }
    function play(settings, type) {
        if (!settings.sound || !settings.volume || ctx?.state !== 'running') return;
        const now = ctx.currentTime;
        if (type === 'scrape' && now - last < .09) return;
        last = now;
        const envelope = (start, max, duration) => {
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(max * settings.volume / 100, start + .008);
            gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
            gain.connect(ctx.destination);
            return gain;
        };
        if (type === 'scrape') {
            const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
            source.buffer = noise;
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(3200 + Math.random()*850, now);
            filter.frequency.exponentialRampToValueAtTime(700, now + .11);
            source.connect(filter).connect(envelope(now, .29, .145));
            source.start();
        } else {
            const notes = type === 'buy' ? [523, 784] : type === 'critical' ? [659, 988, 1319] : [587, 880];
            notes.forEach((hz,i) => {
                const osc = ctx.createOscillator(), at = now + .067 * i;
                osc.frequency.setValueAtTime(hz*.9, at);
                osc.frequency.exponentialRampToValueAtTime(hz, at+.018);
                osc.connect(envelope(at, .135, .23));
                osc.start(at);
                osc.stop(at+.24);
            });
        }
    }
    return {unlock, play, destroy: () => ctx?.close().catch(() => {})};
}
