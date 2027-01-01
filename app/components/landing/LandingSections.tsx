import { HowItWorks } from './HowItWorks'
import { Machines } from './Machines'
import { SampleCarousel } from './SampleCarousel'
import { WhyPRIntelligence } from './WhyPRIntelligence'

/** The landing page below the form, shown until the first analysis starts. */
export function LandingSections() {
  return (
    <>
      <Machines />
      {/* D31: between the machines and the samples; "How it works" stays last. */}
      <WhyPRIntelligence />
      <SampleCarousel />
      <HowItWorks />
    </>
  )
}
