import { useEffect } from 'react'
import { BenefitsSection } from './BenefitsSection'
import { FaqSection } from './FaqSection'
import { FeaturesSection } from './FeaturesSection'
import { HeroSection } from './HeroSection'
import { HowItWorksSection } from './HowItWorksSection'
import { TemplateGallerySection } from './TemplateGallerySection'

export function LandingPage() {
  useEffect(() => {
    document.title = 'Billora — Professional Invoices. Made Simple.'
  }, [])

  return (
    <>
      <HeroSection />
      <BenefitsSection />
      <FeaturesSection />
      <HowItWorksSection />
      <TemplateGallerySection />
      <FaqSection />
    </>
  )
}
