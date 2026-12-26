import { publicTestimonials } from "@/lib/server/content";
import { TestimonialSlider } from "./testimonial-slider";

// The pictures are managed in the admin panel. Before the database is set up, every image in
// /public/testimonials is shown, sorted by file name.
export async function Testimonials() {
  const images = await publicTestimonials();
  if (images.length === 0) return null;
  return <TestimonialSlider key={images.join()} images={images} />;
}
