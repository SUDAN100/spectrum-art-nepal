import { Artwork } from "@/types";

export const artworksData: Artwork[] = [
  // Paintings
  {
    id: "art-1",
    title: "Whispers of the Valley",
    artistName: "Indra Shrestha",
    category: "Paintings",
    medium: "Oil & Himalayan Pigment on Canvas",
    year: "2024",
    dimensions: "120 × 90 cm",
    image: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=80",
    description: "An evocative study of early morning mist shrouding ancient Newari rooftops and mountain silhouettes.",
    featured: true,
  },
  {
    id: "art-2",
    title: "Morning Lights of Patan",
    artistName: "Kishor Kanaujiya",
    category: "Paintings",
    medium: "Acrylic on Belgian Linen",
    year: "2024",
    dimensions: "100 × 75 cm",
    image: "https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?auto=format&fit=crop&w=1200&q=80",
    description: "Golden sunlight filtering into a Patan courtyard, illuminating centuries of devotional stone sculptures.",
    featured: true,
  },
  {
    id: "art-3",
    title: "Mist over Ilam Hills",
    artistName: "Dal Bahadur Rai",
    category: "Paintings",
    medium: "Watercolor on 300gsm Arches Paper",
    year: "2023",
    dimensions: "76 × 56 cm",
    image: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=80",
    description: "Fluid watercolor washes capturing tea gardens immersed in monsoon clouds in eastern Nepal.",
    featured: false,
  },

  // Drawings
  {
    id: "art-4",
    title: "Temple Sentinel Study",
    artistName: "Binita Buddhacharya",
    category: "Drawings",
    medium: "Charcoal & Sepia Ink on Handmade Lokta Paper",
    year: "2023",
    dimensions: "60 × 45 cm",
    image: "https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=1200&q=80",
    description: "Intricate architectural drawing of stone lions guarding the portals of Nyatapola Temple.",
    featured: true,
  },
  {
    id: "art-5",
    title: "Contours of Himalayan Solitude",
    artistName: "Dal Bahadur Rai",
    category: "Drawings",
    medium: "Graphite & Silverpoint on Toned Cotton Paper",
    year: "2024",
    dimensions: "50 × 40 cm",
    image: "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1200&q=80",
    description: "Detailed topological study of the jagged ridges of Ganesh Himal under direct alpine sunlight.",
    featured: false,
  },

  // Sculptures
  {
    id: "art-6",
    title: "Eternal Resonance",
    artistName: "Deepak Maharjan",
    category: "Sculptures",
    medium: "Cast Bronze with Verdigris Patina",
    year: "2024",
    dimensions: "85 × 40 × 35 cm",
    image: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1200&q=80",
    description: "A contemporary fluid form evoking both traditional ritual conch shells and sacred acoustic waves.",
    featured: true,
  },
  {
    id: "art-7",
    title: "Vessels of Memory",
    artistName: "Hari Nepali",
    category: "Sculptures",
    medium: "Wood-Fired Terra Cotta & Ash Glaze",
    year: "2023",
    dimensions: "65 × 38 × 38 cm",
    image: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80",
    description: "Sculptural ceramic vessel blending traditional Bhaktapur clay wheel turning with organic fissures.",
    featured: false,
  },

  // Contemporary Art
  {
    id: "art-8",
    title: "Convergence in Vermilion",
    artistName: "Indra Shrestha",
    category: "Contemporary Art",
    medium: "Mixed Media, Found Copper Wire & Pigment on Wood",
    year: "2024",
    dimensions: "150 × 110 cm",
    image: "https://images.unsplash.com/photo-1549490349-8643362247b5?auto=format&fit=crop&w=1200&q=80",
    description: "A monumental abstract composition exploring the tension between rapid urbanization and spiritual rituals.",
    featured: true,
  },
  {
    id: "art-9",
    title: "Monsoon Symphony",
    artistName: "Binita Buddhacharya",
    category: "Contemporary Art",
    medium: "Hand-Pulled Relief Woodcut with Gold Dust",
    year: "2024",
    dimensions: "90 × 60 cm",
    image: "https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=1200&q=80",
    description: "Layered woodcut print incorporating rhythmic rain motifs, frog deities, and emerald paddy terraces.",
    featured: false,
  },

  // Cultural Art
  {
    id: "art-10",
    title: "Green Tara in Mineral Pigment",
    artistName: "Nisha Maharjan",
    category: "Cultural Art",
    medium: "Natural Stone Minerals & 24K Gold on Treated Cotton",
    year: "2024",
    dimensions: "80 × 60 cm",
    image: "https://images.unsplash.com/photo-1578925518470-4def7a0f08bb?auto=format&fit=crop&w=1200&q=80",
    description: "Masterful classical Paubha following strict Newar iconometric proportions with hand-ground lapis and malachite.",
    featured: true,
  },
  {
    id: "art-11",
    title: "Terai Harvest Chronicle",
    artistName: "Bishnu Chaudhari",
    category: "Cultural Art",
    medium: "Earth Clay, Natural Straw & Rice Pigments",
    year: "2023",
    dimensions: "130 × 90 cm",
    image: "https://images.unsplash.com/photo-1580136579312-94651dfd596d?auto=format&fit=crop&w=1200&q=80",
    description: "Traditional Tharu indigenous mural iconography celebrating the harvest moon and river spirits.",
    featured: false,
  },

  // Exhibition Photographs
  {
    id: "art-12",
    title: "Annual National Art Retrospective 2024",
    artistName: "Spectrum Photography Archive",
    category: "Exhibition Photographs",
    medium: "Documentary Archival C-Type Print",
    year: "2024",
    dimensions: "Nepal Art Council Gallery",
    image: "https://images.unsplash.com/photo-1531243269054-5ebf6f34081e?auto=format&fit=crop&w=1200&q=80",
    description: "Visitors and curators engaging with contemporary sculptures during the Spectrum Annual Retrospective.",
    featured: true,
  },
  {
    id: "art-13",
    title: "Dialogues in Space: Sculpture Pavilion",
    artistName: "Spectrum Photography Archive",
    category: "Exhibition Photographs",
    medium: "Documentary Archival Print",
    year: "2023",
    dimensions: "Kathmandu Valley",
    image: "https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1200&q=80",
    description: "Curated display of traditional Newar bronze casting alongside contemporary minimalist stone forms.",
    featured: false,
  },

  // Workshop Photographs
  {
    id: "art-14",
    title: "Youth Plein-Air Workshop in Bhaktapur",
    artistName: "Spectrum Outreach Archive",
    category: "Workshop Photographs",
    medium: "Field Documentation",
    year: "2024",
    dimensions: "Bhaktapur Durbar Square",
    image: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1200&q=80",
    description: "Senior masters mentoring aspiring school students in plein-air watercolor techniques amidst historical monuments.",
    featured: true,
  },
  {
    id: "art-15",
    title: "Mineral Pigment Preparation Symposium",
    artistName: "Spectrum Outreach Archive",
    category: "Workshop Photographs",
    medium: "Field Documentation",
    year: "2023",
    dimensions: "Patan Art Studio",
    image: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1200&q=80",
    description: "Hands-on masterclass grinding natural stone pigments, ochres, and cinnabar according to ancient Himalayan recipes.",
    featured: false,
  },
];

export const getFeaturedArtworks = () =>
  artworksData
    .filter((a) => a.featured && a.published !== false)
    .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER));
export const getArtworksByCategory = (category: string) => {
  if (category === "All") return artworksData;
  return artworksData.filter((a) => a.category === category);
};
