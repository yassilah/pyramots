import type { Ref } from 'vue'

/**
 * Notes of each cue, as frequencies in hertz played one after another.
 */
const CUES = {
   drop: [330],
   word: [523, 659],
   correct: [587, 784, 988],
   win: [523, 659, 784, 1047, 1319],
}

/**
 * Short synthesised cues, created on first use so browsers allow the audio context.
 */
export function useSound(enabled: Ref<boolean>) {
   /**
    * Audio output, created after the first user gesture.
    */
   let context: AudioContext | undefined

   /**
    * Plays a cue when sound is on.
    */
   function play(cue: keyof typeof CUES) {
      if (!enabled.value)
         return
      context ??= new AudioContext()
      const start = context.currentTime
      CUES[cue].forEach((frequency, index) => {
         const oscillator = context!.createOscillator()
         const gain = context!.createGain()
         const at = start + index * 0.08
         oscillator.type = 'triangle'
         oscillator.frequency.value = frequency
         gain.gain.setValueAtTime(0.0001, at)
         gain.gain.exponentialRampToValueAtTime(cue === 'drop' ? 0.05 : 0.09, at + 0.015)
         gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.28)
         oscillator.connect(gain).connect(context!.destination)
         oscillator.start(at)
         oscillator.stop(at + 0.3)
      })
   }

   return { play }
}
