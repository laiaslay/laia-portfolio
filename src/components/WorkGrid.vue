<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

type WorkPlacement = 'vertical' | 'horizontal';

type Project = {
  title: string;
  client: string;
  year: number;
  role: string;
  contribution?: string;
  category: string;
  format: string;
  summary: string;
  workSection?: string;
  workSectionOrder?: number;
  workSectionSummary?: string;
  thumbnail?: string;
  videoUrl?: string;
  featured: boolean;
  workPlacement?: WorkPlacement;
  url: string;
};

type WorkSectionConfig = {
  id: string;
  title: string;
  order: number;
  summary?: string;
};

type WorkSection = {
  id: string;
  title: string;
  order: number;
  summary?: string;
  projects: Project[];
  verticalProjects: Project[];
  horizontalProjects: Project[];
};

type WorkCopy = {
  eyebrow: string;
  title: string;
  blockLabel: string;
  verticalLabel: string;
  horizontalLabel: string;
};

const props = defineProps<{
  locale?: 'es' | 'en';
  projects: Project[];
  workSections: WorkSectionConfig[];
  copy: WorkCopy;
}>();

const en = props.locale === "en";
const featuredProjects = [
  {
    slug: '2026-marina-vilalta-la-pastora-mes-vella-de-catalunya',
    title: 'Berta Aroca · Marina Vilalta',
    credit: en ? 'Production and editing for Sí a tot' : 'Realización y edición para Sí a tot',
  },
  {
    slug: 'codigo-nuevo-rrss',
    title: 'ARPÍAS',
    credit: en ? 'Editing a vertical brand video' : 'Edición de una pieza de marca en vertical',
  },
  {
    slug: 'retratadas-mariang',
    poster: '/uploads/retratadas-mariang-portada.jpg',
    title: 'Retratadas · Mariang',
    credit: en ? 'Editing a vertical podcast clip' : 'Edición de un corte vertical de podcast',
  },
].flatMap((item) => {
  const project = props.projects.find((entry) => entry.url.endsWith('/' + item.slug + '/'));
  if (!project) return [];
  const preview = item.poster ?? (project.videoUrl?.includes('res.cloudinary.com/')
    ? project.videoUrl.replace(/\.mp4$/, '.jpg')
    : project.thumbnail);
  return [{ ...item, project, preview }];
});

const carousel = ref<HTMLElement | null>(null);
const player = ref<HTMLDialogElement | null>(null);
const selectedProject = ref<Project | null>(null);
let returnFocus: HTMLElement | null = null;
function openProject(href: string) {
 const project = props.projects.find(p => new URL(p.url, window.location.origin).href === new URL(href, window.location.origin).href);
 if (!project || !isDirectVideo(project.videoUrl) || !player.value) { window.location.assign(href); return; }
 returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
 selectedProject.value = project;
 player.value.showModal();
}
function closePlayer() { player.value?.close(); }
function resetPlayer() { selectedProject.value = null; returnFocus?.focus(); returnFocus = null; }
function cardClick(event: MouseEvent) {
 if (shouldCancelCarouselClick.value) { handleProjectClick(event); return; }
 if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
 const a = event.currentTarget as HTMLAnchorElement;
 event.preventDefault(); openProject(a.href);
}
const activeSectionId = ref('');
const showFullCatalog = ref(false);
const isDraggingCarousel = ref(false);
const shouldCancelCarouselClick = ref(false);

const normalized = (s?: string) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const isCodigoNuevo = (project: Project) =>
  /codigo\s*nuevo/.test(normalized([project.client, project.workSection].join(' ')));

const crisalideProgramOrder = (project: Project) => {
  const section = normalized(project.workSection);
  if (section === 'si a tot') return 0;
  if (section === 'loft') return 1;
  if (section === 'catalunya radio' || section === 'la tarda') return 2;
  return 3;
};
const workSections = computed<WorkSection[]>(() => {
 const groups: WorkSectionConfig[] = [
  {id:'social',title:'Social',order:1,summary:en ? 'Video production and editing for social media.' : 'Edición y realización de contenido digital para redes sociales.'},
  {id:'podcast',title:'Podcast',order:2,summary:en ? 'Podcast editing and vertical cutdowns.' : 'Edición de podcast y adaptación a piezas verticales.'},
  {id:'3d',title:'3D',order:3,summary:en ? 'Personal projects' : 'Proyectos personales'}
 ];
 return groups.map(group=>{
  const projects = props.projects.filter(p=>{
   const section = props.workSections.find(s=>s.id===p.workSection);
   const tags=normalized([p.workSection,section?.title,p.category,p.title].join(' '));
   const kind=/\b3d\b|blender|houdini/.test(tags)?'3d':/podcast|retratadas|mucho texto/.test(tags)?'podcast':'social';
   return kind===group.id;
  });
  const verticalProjects=projects.filter(p=>p.workPlacement!=='horizontal' && !/16\s*:\s*9/.test(p.format));
  const horizontalProjects=projects.filter(p=>!verticalProjects.includes(p));
  return {...group,projects,verticalProjects,horizontalProjects};
 });
});
const socialGroups = computed(() => {
  const projects = activeSection.value?.verticalProjects ?? [];
  const codigoNuevo = projects.filter(isCodigoNuevo);
  const crisalide = projects
    .filter((project) => !isCodigoNuevo(project))
    .sort((a, b) => crisalideProgramOrder(a) - crisalideProgramOrder(b));

  return [
    { title: 'Código Nuevo', projects: codigoNuevo },
    { title: 'Crisàlide', projects: crisalide },
  ].filter((group) => group.projects.length);
});
const activeSection = computed(() => {
  return workSections.value.find((section) => section.id === activeSectionId.value) ?? workSections.value[0];
});

const previewTimers = new WeakMap<HTMLVideoElement, number>();
let dragStartX = 0;
let dragStartScrollLeft = 0;
let dragMoved = false;
let activeCarouselPointerId: number | null = null;
let activeCarouselHref: string | null = null;
let activeCarouselNewTab = false;

function isEmbeddableProvider(url: string) {
  return /(?:youtube\.com|youtu\.be|vimeo\.com)/i.test(url);
}

function isDirectVideo(url?: string) {
  if (!url || isEmbeddableProvider(url)) {
    return false;
  }

  return /res\.cloudinary\.com\/[^/]+\/video\/upload\//i.test(url) || /\.(mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(url) || url.startsWith('/uploads/');
}

function hasThumbnail(project: Project) {
  return Boolean(project.thumbnail?.trim());
}

function preparePreview(event: Event) {
  const video = event.currentTarget as HTMLVideoElement;

  if (video.dataset.previewStart || !Number.isFinite(video.duration)) {
    return;
  }

  const duration = video.duration;
  const previewLength = Math.min(duration, 4);
  const maxStart = Math.max(0, duration - previewLength - 0.25);
  const lower = Math.min(maxStart, duration * 0.25);
  const previewStart = lower;

  video.dataset.previewStart = previewStart.toFixed(2);
  video.dataset.previewLength = previewLength.toFixed(2);
  video.currentTime = previewStart;
}

function getCardVideo(event: Event) {
  return (event.currentTarget as HTMLElement).querySelector<HTMLVideoElement>('video[data-preview-video]');
}

async function playPreview(event: Event) {
  const video = getCardVideo(event);

  if (!video) {
    return;
  }

  if (!video.dataset.previewStart && Number.isFinite(video.duration)) {
    preparePreview({ currentTarget: video } as unknown as Event);
  }

  const previewStart = Number(video.dataset.previewStart ?? 0);
  const previewLength = Number(video.dataset.previewLength ?? 4);

  window.clearTimeout(previewTimers.get(video));
  video.currentTime = previewStart;
  video.muted = true;
  video.playsInline = true;

  try {
    await video.play();
  } catch {
    return;
  }

  if (video.loop) return;

  const timer = window.setTimeout(() => {
    video.pause();
    video.currentTime = previewStart;
  }, previewLength * 1000);

  previewTimers.set(video, timer);
}

function stopPreview(event: Event) {
  const video = getCardVideo(event);

  if (!video) {
    return;
  }

  window.clearTimeout(previewTimers.get(video));
  video.pause();
  video.currentTime = Number(video.dataset.previewStart ?? 0);
}

function startCarouselDrag(event: PointerEvent) {
  if (!carousel.value || (event.pointerType === 'mouse' && event.button !== 0)) {
    return;
  }

  activeCarouselPointerId = event.pointerId;
  isDraggingCarousel.value = true;
  shouldCancelCarouselClick.value = false;
  dragMoved = false;
  dragStartX = event.clientX;
  dragStartScrollLeft = carousel.value.scrollLeft;

  try {
    carousel.value.setPointerCapture(event.pointerId);
  } catch {
    activeCarouselPointerId = null;
  }

  const target = event.target;
  const activeCard = target instanceof Element ? target.closest<HTMLAnchorElement>('a.project-card-vertical') : null;
  activeCarouselHref = activeCard?.href ?? null;
  activeCarouselNewTab = event.metaKey || event.ctrlKey;
}

function moveCarouselDrag(event: PointerEvent) {
  if (!carousel.value || !isDraggingCarousel.value) {
    return;
  }

  if (event.pointerType === 'mouse' && (event.buttons & 1) === 0) {
    cancelCarouselDrag();
    return;
  }

  if (activeCarouselPointerId !== null && event.pointerId !== activeCarouselPointerId) {
    return;
  }

  const deltaX = event.clientX - dragStartX;

  if (Math.abs(deltaX) > 8) {
    dragMoved = true;
    carousel.value.scrollLeft = dragStartScrollLeft - deltaX;
  }
}

function stopCarouselDrag(event: PointerEvent) {
  if (!carousel.value || !isDraggingCarousel.value) {
    return;
  }

  if (activeCarouselPointerId !== null && event.pointerId !== activeCarouselPointerId) {
    return;
  }

  isDraggingCarousel.value = false;
  releaseCarouselPointer();

  if (!dragMoved && activeCarouselHref) {
    shouldCancelCarouselClick.value = true;

    if (activeCarouselNewTab || event.metaKey || event.ctrlKey) {
      window.open(activeCarouselHref, '_blank', 'noopener');
    } else {
      openProject(activeCarouselHref);
    }

    window.setTimeout(() => {
      shouldCancelCarouselClick.value = false;
    }, 120);
    activeCarouselHref = null;
    return;
  }

  if (dragMoved) {
    shouldCancelCarouselClick.value = true;
    window.setTimeout(() => {
      shouldCancelCarouselClick.value = false;
    }, 120);
  }

  activeCarouselHref = null;
}

function releaseCarouselPointer() {
  if (carousel.value && activeCarouselPointerId !== null && carousel.value.hasPointerCapture(activeCarouselPointerId)) {
    try {
      carousel.value.releasePointerCapture(activeCarouselPointerId);
    } catch {
      // The browser may have already released capture.
    }
  }

  activeCarouselPointerId = null;
}

function cancelCarouselDrag() {
  if (!isDraggingCarousel.value) {
    return;
  }

  isDraggingCarousel.value = false;
  dragMoved = false;
  activeCarouselHref = null;
  releaseCarouselPointer();
}

function cancelCarouselDragIfMouseReleased(event: PointerEvent) {
  if (!isDraggingCarousel.value || event.pointerType !== 'mouse') {
    return;
  }

  if ((event.buttons & 1) === 0) {
    cancelCarouselDrag();
  }
}

function cancelCarouselDragOnMouseUp() {
  cancelCarouselDrag();
}

function handleProjectClick(event: MouseEvent) {
  if (!shouldCancelCarouselClick.value) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  shouldCancelCarouselClick.value = false;
}

function selectSection(sectionId: string) {
  if (activeSection.value?.id !== sectionId) showFullCatalog.value = false;
  activeSectionId.value = sectionId;
  carousel.value?.scrollTo({ left: 0, behavior: 'smooth' });
}

onMounted(() => {
  window.addEventListener('pointerup', stopCarouselDrag);
  window.addEventListener('pointercancel', cancelCarouselDrag);
  window.addEventListener('pointermove', cancelCarouselDragIfMouseReleased);
  window.addEventListener('mouseup', cancelCarouselDragOnMouseUp);
  window.addEventListener('blur', cancelCarouselDrag);
});

onBeforeUnmount(() => {
  window.removeEventListener('pointerup', stopCarouselDrag);
  window.removeEventListener('pointercancel', cancelCarouselDrag);
  window.removeEventListener('pointermove', cancelCarouselDragIfMouseReleased);
  window.removeEventListener('mouseup', cancelCarouselDragOnMouseUp);
  window.removeEventListener('blur', cancelCarouselDrag);
});
</script>

<template>
  <section class="work-section" aria-labelledby="work-heading">
    <span id="work" class="scroll-anchor" aria-hidden="true"></span>
    <div class="section-heading">
      <p class="eyebrow">{{ props.copy.eyebrow }}</p>
      <h2 id="work-heading">{{ props.copy.title }}</h2>
    </div>

    <section v-if="featuredProjects.length" class="featured-work" aria-labelledby="featured-work-heading">
      <h3 id="featured-work-heading">{{ en ? 'Featured work' : 'Destacados' }}</h3>
      <div class="featured-work-grid">
        <a v-for="item in featuredProjects" :key="item.slug" class="featured-work-card" :class="{ 'featured-work-card-horizontal': item.project.format === '16:9' }" :href="item.project.url" @click="cardClick" @mouseenter="playPreview" @mouseleave="stopPreview" @focusin="playPreview" @focusout="stopPreview">
          <div class="featured-work-image">
            <video v-if="isDirectVideo(item.project.videoUrl)" data-preview-video :src="item.project.videoUrl" :poster="item.preview" muted playsinline loop preload="none" />
            <img v-else-if="item.preview" :src="item.preview" alt="" loading="lazy" decoding="async" />
            <span class="featured-work-play" aria-hidden="true">▶</span>
          </div>
          <div class="featured-work-copy">
            <strong>{{ item.title }}</strong>
            <span>{{ item.credit }}</span>
          </div>
        </a>
      </div>
    </section>

    <div v-if="workSections.length > 1" class="work-section-tabs" :aria-label="en ? 'Work categories' : 'Bloques de trabajo'">
      <button
        v-for="section in workSections"
        :key="section.id"
        class="work-section-tab"
        :class="{ active: section.id === activeSection?.id }"
        type="button"
        :aria-pressed="section.id === activeSection?.id"
        @click="selectSection(section.id)"
      >
        <span>{{ section.title }}</span>
      </button>
    </div>

    <div v-if="activeSection" id="work-catalog" class="work-section-panel" :class="{ 'mobile-catalog-preview': !showFullCatalog, 'catalog-has-horizontal': activeSection.horizontalProjects.length }" :key="activeSection.id">
      <div class="work-section-intro">
        <div>
          <p class="work-label">{{ props.copy.blockLabel }}</p>
          <h3>{{ activeSection.title }}</h3>
        </div>
        <p v-if="activeSection.summary">{{ activeSection.summary }}</p>
      </div>

      <button
        v-if="activeSection.projects.length > 1"
        type="button"
        class="button button-secondary mobile-catalog-toggle"
        aria-controls="work-catalog"
        :aria-expanded="showFullCatalog"
        @click="showFullCatalog = !showFullCatalog"
      >
        {{ showFullCatalog ? (en ? 'Show fewer' : 'Ver menos') : (en ? 'View all' : 'Ver todos') }}
      </button>

      <p v-if="!activeSection.projects.length" class="work-empty">{{ en ? 'New work coming soon.' : 'Próximamente: nuevas piezas de este apartado.' }}</p>
      <div v-if="activeSection.horizontalProjects.length" class="work-block work-block-horizontal">
        <p class="work-label">{{ activeSection.id === '3d' ? (en ? '3D Showreel' : 'Showreel 3D') : activeSection.id === 'podcast' ? (en ? 'Horizontal video' : 'Vídeo horizontal') : (en ? 'Horizontal projects' : 'Proyectos horizontales') }}</p>
        <div class="horizontal-projects">
          <a
            v-for="(project, index) in activeSection.horizontalProjects"
            :key="project.url"
            class="project-card project-card-horizontal"
            :href="project.url"
            @click="cardClick"
            @mouseenter="playPreview"
            @mouseleave="stopPreview"
            @focusin="playPreview"
            @focusout="stopPreview"
          >
            <span class="project-media project-media-horizontal">
              <template v-if="isDirectVideo(project.videoUrl)">
                <video
                  data-preview-video
                  :src="project.videoUrl"
                  muted
                  playsinline
                  preload="metadata"
                  @loadedmetadata="preparePreview"
                />
              </template>
              <img v-else-if="hasThumbnail(project)" :src="project.thumbnail" alt="" loading="lazy" />
              <span v-else class="project-media-fallback">{{ en ? 'No media' : 'Sin medio' }}</span>

              <span class="project-scrim" aria-hidden="true"></span>

              <span class="project-topline">
                <span v-if="project.featured" class="project-badge">{{ en ? 'Featured' : 'Destacado' }}</span>
                <span v-else class="project-kicker">{{ project.category }}</span>
                <span class="project-number">0{{ index + 1 }} / {{ project.year }}</span>
              </span>

              <span class="project-content">
                <span class="project-kicker">{{ project.category }} · {{ project.format }}</span>
                <strong>{{ project.title }}</strong>
                <span class="project-client">{{ project.client }}</span>
                <span class="project-cta">{{ isDirectVideo(project.videoUrl) ? (en ? 'Watch' : 'Ver pieza') : (en ? 'Open project' : 'Abrir proyecto') }}</span>
              </span>
            </span>
          </a>
        </div>
      </div>
      <div v-if="activeSection.id === 'social'" class="social-groups">
        <div v-for="group in socialGroups" :key="group.title" class="work-block">
          <h4 class="social-client">{{ group.title }}</h4>
          <div class="social-reels">
          <a
            v-for="(project, index) in group.projects"
            :key="project.url"
            class="project-card project-card-vertical"
            :href="project.url"
            draggable="false"
            @click="cardClick"
            @dragstart.prevent
            @mouseenter="playPreview"
            @mouseleave="stopPreview"
            @focusin="playPreview"
            @focusout="stopPreview"
          >
            <span class="project-media project-media-vertical">
              <template v-if="isDirectVideo(project.videoUrl)">
                <video
                  data-preview-video
                  :src="project.videoUrl"
                  muted
                  playsinline
                  preload="metadata"
                  @loadedmetadata="preparePreview"
                />
              </template>
              <img v-else-if="hasThumbnail(project)" :src="project.thumbnail" alt="" loading="lazy" />
              <span v-else class="project-media-fallback">{{ en ? 'No media' : 'Sin medio' }}</span>

              <span class="project-scrim" aria-hidden="true"></span>

              <span class="project-topline">
                <span v-if="project.featured" class="project-badge">{{ en ? 'Featured' : 'Destacado' }}</span>
                <span v-else class="project-kicker">{{ project.category }}</span>
                <span class="project-number">0{{ index + 1 }} / {{ project.year }}</span>
              </span>

              <span class="project-content">
                <span class="project-kicker">{{ project.category }} · {{ project.format }}</span>
                <strong>{{ project.title }}</strong>
                <span class="project-client">{{ project.client }}</span>
                <span class="project-cta">{{ isDirectVideo(project.videoUrl) ? (en ? 'Watch' : 'Ver pieza') : (en ? 'Open project' : 'Abrir proyecto') }}</span>
              </span>
            </span>
          </a>

          </div>
        </div>
      </div>
      <div v-if="activeSection.id !== 'social' && activeSection.verticalProjects.length" class="work-block">
        <p class="work-label">{{ props.copy.verticalLabel }}</p>

        <div
          ref="carousel"
          class="project-carousel"
          :class="{ dragging: isDraggingCarousel }"
          :aria-label="en ? 'Reels and vertical videos' : 'Reels y videos verticales'"
          @pointerdown="startCarouselDrag"
        @pointermove="moveCarouselDrag"
        @pointerup="stopCarouselDrag"
        @pointercancel="cancelCarouselDrag"
        @lostpointercapture="cancelCarouselDrag"
      >
          <a
            v-for="(project, index) in activeSection.verticalProjects"
            :key="project.url"
            class="project-card project-card-vertical"
            :href="project.url"
            draggable="false"
            @click="cardClick"
            @dragstart.prevent
            @mouseenter="playPreview"
            @mouseleave="stopPreview"
            @focusin="playPreview"
            @focusout="stopPreview"
          >
            <span class="project-media project-media-vertical">
              <template v-if="isDirectVideo(project.videoUrl)">
                <video
                  data-preview-video
                  :src="project.videoUrl"
                  muted
                  playsinline
                  preload="metadata"
                  @loadedmetadata="preparePreview"
                />
              </template>
              <img v-else-if="hasThumbnail(project)" :src="project.thumbnail" alt="" loading="lazy" />
              <span v-else class="project-media-fallback">{{ en ? 'No media' : 'Sin medio' }}</span>

              <span class="project-scrim" aria-hidden="true"></span>

              <span class="project-topline">
                <span v-if="project.featured" class="project-badge">{{ en ? 'Featured' : 'Destacado' }}</span>
                <span v-else class="project-kicker">{{ project.category }}</span>
                <span class="project-number">0{{ index + 1 }} / {{ project.year }}</span>
              </span>

              <span class="project-content">
                <span class="project-kicker">{{ project.category }} · {{ project.format }}</span>
                <strong>{{ project.title }}</strong>
                <span class="project-client">{{ project.client }}</span>
                <span class="project-cta">{{ isDirectVideo(project.videoUrl) ? (en ? 'Watch' : 'Ver pieza') : (en ? 'Open project' : 'Abrir proyecto') }}</span>
              </span>
            </span>
          </a>
        </div>
      </div>

    </div>
    <dialog ref="player" class="retro-player" aria-labelledby="retro-player-title" @close="resetPlayer" @click.self="closePlayer">
      <div v-if="selectedProject" class="player-window">
        <div class="player-bar"><span id="retro-player-title">▶ LAIA STUDIO MEDIA PLAYER</span><button type="button" :aria-label="en ? 'Close player' : 'Cerrar reproductor'" @click="closePlayer">×</button></div>
        <div class="player-inner">
          <video :src="selectedProject.videoUrl" :poster="selectedProject.thumbnail" controls playsinline preload="metadata" />
          <div class="player-info"><div><strong>{{ selectedProject.title }}</strong><p>{{ selectedProject.client }} · {{ selectedProject.format }}</p><p v-if="selectedProject.contribution">{{ en ? "My contribution" : "Mi trabajo" }} · {{ selectedProject.contribution }}</p></div><a :href="selectedProject.url">{{ en ? 'View full project ↗' : 'Ver proyecto completo ↗' }}</a></div>
        </div>
      </div>
    </dialog>
  </section>
</template>
<style scoped>
.featured-work{margin-bottom:28px}
.featured-work h3{margin:0 0 12px;font:700 1.221875rem var(--font-mono);text-transform:uppercase;letter-spacing:.1em}
.featured-work-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;justify-items:center;gap:16px}
.featured-work-card{display:block;width:88%;min-width:0;overflow:hidden;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--text);text-decoration:none}
.featured-work-card:is(:hover,:focus-visible){border-color:var(--accent-secondary)}
.featured-work-image{position:relative;aspect-ratio:9/16;background:var(--bg-soft)}
.featured-work-card-horizontal .featured-work-image{aspect-ratio:16/9}
.featured-work-image img,.featured-work-image video{display:block;width:100%;height:100%;object-fit:cover;object-position:center 42%}
.featured-work-play{position:absolute;inset:auto 10px 10px auto;display:grid;place-items:center;width:34px;height:34px;border-radius:4px;background:#1a1025;color:white}
.featured-work-copy{display:grid;gap:4px;padding:12px}
.featured-work-copy span{color:var(--muted);font-size:.85rem}
@media (min-width: 621px) and (max-width: 650px) {
  .featured-work-grid { gap: 8px; }
  .featured-work-card { width: 96%; }
  .featured-work-copy { padding: 8px; overflow-wrap: anywhere; }
  .featured-work-copy strong { font-size: .85rem; }
  .featured-work-copy span { font-size: .75rem; }
}

.mobile-catalog-toggle { display: none; }

@media (max-width: 620px) {
  .work-section { padding-block: 36px; }
  .work-section .section-heading { margin-bottom: 20px; }
  .featured-work-grid {
    display: flex;
    gap: 12px;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    padding: 5px 5px 12px;
  }
  .featured-work-card {
    flex: 0 0 min(68%, 250px);
    scroll-snap-align: start;
  }
  .featured-work-card-horizontal { flex-basis: min(80%, 320px); }
  .featured-work-copy { padding: 10px; }
  .work-section-intro { display: none; }
  .mobile-catalog-toggle { display: inline-flex; margin-bottom: 12px; }
  .mobile-catalog-preview .social-groups > .work-block:not(:first-child),
  .mobile-catalog-preview .social-reels > .project-card:not(:first-child),
  .mobile-catalog-preview .horizontal-projects > .project-card:not(:first-child),
  .mobile-catalog-preview .project-carousel > .project-card:not(:first-child),
  .mobile-catalog-preview.catalog-has-horizontal .work-block:not(.work-block-horizontal) { display: none; }
  .mobile-catalog-preview .social-client { font-size: 1.35rem; }
  .mobile-catalog-preview :is(.social-reels, .project-carousel) .project-card { flex-basis: min(48vw, 190px); }
}


.retro-player{padding:0;border:1px solid #c9b6ff;border-radius:8px;width:min(760px,94vw);max-height:92dvh;background:var(--surface);color:var(--text);box-shadow:0 24px 100px #0009;overflow:auto}
.retro-player::backdrop{background:#100b18d9;backdrop-filter:blur(8px)}
.player-bar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 12px;background:linear-gradient(#ead8ff,#b69add 46%,#8963b6 52%,#6e478f);color:#281537;font:600 11px var(--font-mono)}
.player-bar button{background:linear-gradient(#fff0fb,#c6a9e5);border:1px solid #66478a;border-radius:3px;color:#2d203c;font-size:20px;line-height:1;cursor:pointer}
.player-inner{padding:12px}.player-inner video{width:100%;max-height:65dvh;object-fit:contain;background:#000}.player-info{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:16px 4px 4px}.player-info strong{font:700 1.6rem var(--font-display)}.player-info p{margin:4px 0;color:var(--muted);font-size:.8rem}.player-info a{color:var(--accent-secondary);text-decoration:underline;font-size:.85rem}
.social-groups{display:grid;gap:40px}.social-client{font:800 clamp(1.7rem,4vw,2.8rem)/1 var(--font-display);margin:0 0 8px}.social-reels{display:flex;gap:18px;overflow-x:auto;padding:8px 0 16px;scroll-snap-type:x proximity}.social-reels .project-card{scroll-snap-align:start;flex:0 0 clamp(175px,23vw,300px)}.work-empty{border:1px dashed var(--line-strong);padding:24px;color:var(--muted);border-radius:8px}</style>
