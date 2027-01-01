import type { SampleDotsProps } from '@/types/ui/components'
import { SampleDot } from './SampleDot'
import { SAMPLES } from './samples'

/** One dot per sample, under the row; the current one is marked. */
export function SampleDots({ current, ready, onSelect }: SampleDotsProps) {
  return (
    <div hidden={!ready} className="mt-2 flex justify-center">
      {SAMPLES.map((sample, index) => (
        <SampleDot
          key={sample.title}
          label={`Sample ${index + 1} of ${SAMPLES.length}: ${sample.dotLabel}`}
          current={index === current}
          onSelect={() => onSelect(index)}
        />
      ))}
    </div>
  )
}
