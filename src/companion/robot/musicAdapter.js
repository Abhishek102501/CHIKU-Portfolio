// The only link between music and the robot. Any source that emits these events can drive any robot
// whose controller has `hear(sound | null)`, so either side can be replaced on its own.
export function connectMusic(music, controller) {
  const off = () => controller.hear(null);
  const tempo = () => controller.resetTempo(music.track?.bpm);
  const on = () => controller.hear({ energy: 0.2, beat: false, time: performance.now() });
  const energy = (e) => controller.hear(e.detail);
  const map = { MUSIC_PLAY: on, MUSIC_PAUSE: off, MUSIC_STOP: off, TRACK_CHANGE: tempo, AUDIO_ENERGY_UPDATE: energy };
  Object.entries(map).forEach(([type, fn]) => music.addEventListener(type, fn));
  tempo();
  if (music.snapshot().status === 'playing') on();
  return () => { Object.entries(map).forEach(([type, fn]) => music.removeEventListener(type, fn)); off(); };
}
