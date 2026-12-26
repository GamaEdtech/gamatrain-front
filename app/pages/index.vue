<template>
  <v-container
    fluid
    class="px-0 py-0 mt-md-0"
  >
    <home-hero />

    <home-grade-explorer />

    <home-exam-cards />

    <v-container>
      <lazy-practice-banner hydrate-on-visible />
    </v-container>

    <!-- School finder -->
    <v-container class="py-10 py-md-16">
      <div class="home-school">
        <div class="home-school__text">
          <h2 class="home-title">
            Compare schools near you
          </h2>
          <p class="home-lead mb-6">
            Filter by location, ratings, reviews and facilities.
          </p>
          <v-btn
            class="home-cta"
            to="/school"
            color="primary"
            size="x-large"
            rounded="pill"
            flat
          >
            Find a school
          </v-btn>
        </div>
        <img
          :src="themedImage('/images/school-finder-map.webp')"
          width="440"
          height="612"
          alt="A phone showing schools on a map under a magnifying glass"
          loading="lazy"
        >
      </div>
    </v-container>

    <home-post-container />

    <!-- Teachers -->
    <div class="home-teachers">
      <v-container class="d-flex flex-column flex-sm-row align-sm-center justify-space-between ga-4">
        <div>
          <h2 class="home-title text-white">
            Are you a teacher?
          </h2>
          <p class="home-lead text-onInverseSurfaceSubtle">
            Share your lessons and earn from every sale.
          </p>
        </div>
        <v-btn
          class="home-cta"
          to="/earn-money"
          color="primary"
          size="x-large"
          rounded="pill"
          flat
        >
          Earn money
        </v-btn>
      </v-container>
    </div>
  </v-container>
</template>

<script setup>
const { themedImage } = useThemeMode()

const title = 'GamaTrain: Online Exams & Past Papers for Checkpoint, IGCSE, A Level'
const description = 'Take online exams with instant results. Find solved past papers and mark schemes for Cambridge, Edexcel, AQA and OCR, from Checkpoint to IGCSE and A Level.'

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogImage: 'https://gamatrain.com/images/og-home.jpg',
  twitterCard: 'summary_large_image',
})

// WebSite gives Google the site name it shows in results, and every page's WebPage node already points
// at "#website" and "#organization" - this is where both are defined.
const { organizationSchema } = useSeoSchema()
useHead({
  titleTemplate: '%s',
  link: [{ rel: 'canonical', href: 'https://gamatrain.com/' }],
  script: [{
    key: 'json-ld-schema',
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': 'https://gamatrain.com/#website',
          'name': 'GamaTrain',
          'url': 'https://gamatrain.com',
          'publisher': { '@id': 'https://gamatrain.com/#organization' },
          'inLanguage': 'en',
        },
        { ...organizationSchema, sameAs: ['https://x.com/GamaEdtech'] },
      ],
    }),
  }],
})
</script>

<style lang="scss">
@use 'sass:map';
@use 'vuetify/settings' as vuetify;

.home-title {
  color: rgb(var(--v-theme-grey900));
  font-size: 1.6875rem;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.home-lead {
  margin-top: 0.5rem;
  color: rgb(var(--v-theme-grey600));
  font-size: 0.9375rem;
}

.v-btn.home-cta {
  width: 100%;
  color: rgb(var(--v-theme-on-primary));

  .v-btn__content {
    font-size: 1rem;
    font-weight: 800;
    text-transform: none;
    letter-spacing: 0;
  }
}

.home-school {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.375rem;
  padding: 1.5rem 1.375rem;
  border-radius: 1.5rem;
  background: rgb(var(--v-theme-primary50));

  img {
    display: block;
    width: 9.375rem;
    height: auto;
    margin: 0 auto;
  }
}

.home-teachers {
  padding: 2.25rem 0;
  background: rgb(var(--v-theme-secondary));
}

.v-theme--dark .home-teachers {
  background: rgb(var(--v-theme-surface));
}

@media #{map.get(vuetify.$display-breakpoints, 'sm-and-up')} {
  .v-btn.home-cta {
    align-self: flex-start;
    width: auto;
  }
}

@media #{map.get(vuetify.$display-breakpoints, 'md-and-up')} {
  .home-title {
    font-size: 2.25rem;
  }

  .home-lead {
    font-size: 1.0625rem;
  }

  .home-school {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 2.75rem 3.125rem;

    img {
      width: 13.75rem;
      margin: -5.625rem 2.5rem -3.75rem 0;
    }
  }
}
</style>
