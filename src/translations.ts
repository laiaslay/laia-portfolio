import type { CollectionEntry } from 'astro:content';

export type Locale = 'es' | 'en';
type Profile = CollectionEntry<'profile'>['data'];
export const projectEnglish: Record<string, [string, string]> = {
  '2026-5-coses-sobre-els-cavalls': ['5 Things About Horses', 'A short reel sharing surprising facts about horses.'],
  '2026-artista-favorito': ['Favourite Artist', 'A street interview asking people which artist they would love to see live.'],
  '2026-el-quiz-samantha-hudson': ['The Quiz — Samantha Hudson', 'Samantha Hudson answers a series of playful questions.'],
  '2026-entrevista-bar-metro-l1': ['Bar Metro L1 — Interview', 'The owner of Bar Metro L1 talks about his years in the business.'],
  '2026-entrevista-mariona-robert': ['Mariona Robert — Interview', 'An interview with Mariona Robert, a young breast cancer survivor.'],
  '2026-entrevista-nil-moliner': ['Nil Moliner — Interview', 'An interview getting to know Nil Moliner.'],
  '2026-estilista-vs-influencer': ['Stylist vs. Influencer', 'Berta Aroca and Blanca Pérez compete to put together the best outfit.'],
  '2026-ficha-tecnica-naiara': ['Naiara — Artist Profile', 'A reel introducing Naiara, a former contestant on Operación Triunfo 2023.'],
  '2026-fragmento-retratadas': ['Retratadas — Podcast Clip', 'A social clip from the Retratadas interview with Junior Healy.'],
  '2026-la-manso': ['La Manso', 'Adriana from La Manso shares the stories behind photos of celebrities wearing her designs.'],
  '2026-marina-vilalta-la-pastora-mes-vella-de-catalunya': ['Marina Vilalta — Catalonia’s Oldest Shepherd', 'A short video about Marina Vilalta, Catalonia’s oldest shepherd.'],
  '2026-red-carpet-influencers': ['Red Carpet — Influencers', 'Influencers talk about how they use their phones day to day.'],
  '2026-trailer-si-a-tot': ['Sí a tot — Trailer', 'An episode trailer for the YouTube series Sí a tot.'],
  'codigo-nuevo-rrss': ['ARPÍAS — Brand Video', 'A brand video introducing the services offered by ARPÍAS.'],
  'codigo-nuevo-test-01': ['C. Tangana and Yerai Cortés — Interview', 'C. Tangana and Yerai Cortés reveal their Spotify Wrapped.'],
  'codigo-nuevo-test-04': ['Calavento — FMK', 'Calavento play a musical version of FMK, choosing who to cover, write with or eliminate.'],
  'codigo-nuevo-test-05': ['The MadRoom — Brand Video', 'The MadRoom Madrid takes us through one of its hair treatments.'],
  'crisalide-test-03': ['Podcast Editing Showreel', 'A selection from Retratadas and Mucho Texto, two podcasts I edited for Código Nuevo.'],
  'loft-morreig': ['MORREIG', 'A social clip edited for Loft.'],
  'loft-nina': ['Nina · Gelat i pa', 'A social clip edited for Loft.'],
  'mucho-texto-paulz': ['Mucho Texto · Paulz', 'A vertical social clip from Mucho Texto.'],
  'mucho-texto-sant-jordi': ['Mucho Texto · Sant Jordi', 'A vertical social clip from Mucho Texto.'],
  'retratadas-magdalenita': ['Retratadas · Magdalenita', 'A vertical social clip from Retratadas.'],
  'retratadas-mar': ['Retratadas · Mar', 'A vertical social clip from Retratadas.'],
  'retratadas-mariang': ['Retratadas · Mariang', 'A vertical social clip from Retratadas.'],
  'showreel-3d': ['3D Showreel', 'A selection of personal and coursework projects in 3D and VFX.'],
};

const projectTerms: Record<string, string> = {
  'RRSS': 'Social media', 'Marca': 'Branded content', 'Serie digital': 'Digital series',
  'Entrevistas': 'Interviews', 'Editora': 'Editor', 'Edición': 'Editing',
  'Realización y edición': 'Production and editing', 'Realitzadora y editora': 'Producer and editor',
  'Realizadora y editora': 'Producer and editor', 'Creación 3D': '3D production',
  'Proyectos personales y de formación': 'Personal projects and coursework',
};

function projectContribution(project: CollectionEntry<'projects'>, locale: Locale) {
  const en = locale === 'en';
  const edit = en
    ? 'Selected the best moments from the raw footage, edited the clip and added subtitles.'
    : 'Seleccioné los mejores momentos del material bruto, edité el vídeo y añadí los subtítulos.';

  if (project.slug === 'crisalide-test-03') {
    return en
      ? 'I edited full episodes of Retratadas and Mucho Texto. For the social clips, I selected the best moments, edited them and added subtitles.'
      : 'Edité episodios completos de Retratadas y Mucho Texto. Para los cortes de redes, seleccioné los mejores momentos, los edité y añadí los subtítulos.';
  }

  if (project.slug === '2026-entrevista-nil-moliner') {
    return en
      ? 'I handled the video production on TriCaster, then selected the best moments, edited the clip and added subtitles.'
      : 'Realicé el vídeo con TriCaster. Después seleccioné los mejores momentos, edité el corte y añadí los subtítulos.';
  }

  if (project.slug === 'loft-nina') {
    return en
      ? 'I worked from the recording I was given. I selected the best moments, edited the clip and added subtitles.'
      : 'Me pasaron el vídeo ya realizado. Seleccioné los mejores momentos, edité el corte y añadí los subtítulos.';
  }

  const { workSection, category } = project.data;
  if (category === 'Podcast' || project.slug === '2026-fragmento-retratadas') {
    return en
      ? 'I edited the full episode. For this clip, I selected the best moments, edited them and added subtitles.'
      : 'Edité el episodio completo. Para este corte, seleccioné los mejores momentos, los edité y añadí los subtítulos.';
  }

  if (workSection === 'codigo-nuevo') return edit;
  if (workSection === 'Sí a tot' || workSection === 'Loft' || workSection === 'Catalunya Radio') {
    return en
      ? 'I filmed the material, selected the best moments, edited the clip and added subtitles.'
      : 'Grabé el material, seleccioné los mejores momentos, edité el vídeo y añadí los subtítulos.';
  }
  return undefined;
}

export function localizeProject(project: CollectionEntry<'projects'>, locale: Locale) {
  const data = { ...project.data, contribution: projectContribution(project, locale) };
  if (locale === 'es') return data;
  const [title, summary] = projectEnglish[project.slug] ?? [data.title, data.summary];
  return { ...data, title, summary, category: projectTerms[data.category] ?? data.category,
    role: projectTerms[data.role] ?? data.role, client: projectTerms[data.client] ?? data.client };
}

export function localizeProfile(profile: Profile, locale: Locale): Profile {
  if (locale === 'es') return profile;
  return {
    ...profile,
    role: 'Video editor',
    tagline: 'I turn ideas and footage into videos I’d watch even if I hadn’t edited them myself.',
    shortBio: 'I’ve spent over three years editing videos for social media. These days I also develop ideas, plan shoots and film, so I can contribute from the first conversation to the final cut. My background in marketing helps me understand who I’m making a piece for. Video is the part I love most.',
    availability: 'Have a project in mind?',
    navWorkLabel: 'Work', navProfileLabel: 'Profile', navContactLabel: 'Contact',
    headerStatusLabel: 'REC · Available',
    heroStats: [
      { value: '3+ years', label: 'editing for social media' },
      { value: 'Formats', label: 'vertical video and podcasts' },
      { value: 'End to end', label: 'concept, edit and delivery' },
    ],
    primaryCtaLabel: 'View work', secondaryCtaLabel: 'Let’s talk',
    marqueeItems: profile.marqueeItems.map((item) => ({ 'Edición de vídeo': 'Video editing', 'Postproducción': 'Post-production' })[item] ?? item),
    workEyebrow: 'Selected work', workTitle: 'The work speaks for itself.',
    workBlockLabel: 'Work category', workVerticalLabel: 'Vertical videos', workHorizontalLabel: 'Podcast showreel',
    aboutEyebrow: 'Profile',
    aboutBio: 'I trained in digital filmmaking and screenwriting. I make <em>videos worth watching</em>, from interviews and podcasts to branded content for social platforms.',
    aboutCards: [
      { number: '01', title: 'Editing', text: 'I shape the story and find the pace that suits each piece.' },
      { number: '02', title: 'Strategy', text: 'I adapt content to the platform and the audience it’s meant for.' },
      { number: '03', title: 'Ongoing training', text: 'I keep learning new editing, VFX and creative tools.' },
    ],
    timelineEyebrow: 'Career', timelineTitle: 'Recent experience.',
    timelineItems: [
      { date: '2025 — present', title: 'Crisàlide', text: 'Producing and editing video for social media.' },
      { date: '2023 - 2026', title: 'Código Nuevo', text: 'Editing videos for social media and podcasts.' },
      { date: 'Training', title: 'Digital filmmaking, screenwriting and VFX', text: 'SAE Institute Barcelona, Showrunners, Blackmagic Design certifications and completed VFX training.' },
    ],
    contactEyebrow: 'Contact', emailCtaLabel: 'Email me ↗', footerNote: 'Video editing',
    projectBackLabel: 'Back to work', projectClientLabel: 'Client', projectRoleLabel: 'Role',
    projectFormatLabel: 'Format', projectNoMediaLabel: 'No media published',
    projectGalleryEyebrow: 'Project videos', projectGalleryTitle: 'More from this project.',
    projectServicesLabel: 'Services', projectCreditsLabel: 'Credits',
    tools: profile.tools.map((tool) => tool === 'Illustrator y Photoshop' ? 'Illustrator and Photoshop' : tool),
  };
}
