import { Navbar } from "@/components/layout/navbar"
import { Footer } from "@/components/layout/footer"
import { Hero } from "@/components/home/hero"
import { FeaturedProjects } from "@/components/home/featured-projects"
import { LatestPosts } from "@/components/home/latest-posts"
import { AboutSection } from "@/components/home/about-section"
import { Testimonials } from "@/components/home/testimonials"
import { ContactSection } from "@/components/home/contact-section"
import { getAllPosts } from "@/lib/data/posts"
import { getAllProjects, getFeaturedProjects } from "@/lib/data/projects"
import { getAllTestimonials } from "@/lib/data/testimonials"

export default function HomePage() {
  const allPosts = getAllPosts()
  const featuredProjects = getFeaturedProjects().slice(0, 4)
  const allProjects = getAllProjects()
  const testimonials = getAllTestimonials()

  return (
    <>
      <Navbar />
      <main>
        <Hero latestPost={allPosts[0]} latestProject={featuredProjects[0] ?? allProjects[0]} />
        <FeaturedProjects projects={featuredProjects} />
        <LatestPosts posts={allPosts.slice(0, 4)} />
        <AboutSection />
        <Testimonials testimonials={testimonials} />
        <ContactSection />
      </main>
      <Footer />
    </>
  )
}
