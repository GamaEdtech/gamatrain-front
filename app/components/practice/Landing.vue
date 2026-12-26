<template>
  <!-- What a signed-out visitor (and a search engine) sees at /game/alpha: what the game is and one question to try. -->
  <div>
    <v-card
      class="practice-landing__hero pa-6 pa-sm-10"
      rounded="xl"
      elevation="0"
    >
      <practice-theme-preview
        theme="meadow"
        class="practice-landing__backdrop"
        animated
      />
      <div class="practice-landing__hero-body">
        <div>
          <h1 class="practice-landing__title">
            Your daily exam question mission
          </h1>
          <p class="practice-landing__lead">
            A quiz game with exam-style questions. Play five minutes a day, build a streak and climb the weekly leaderboard.
          </p>
          <v-btn
            color="amber"
            size="x-large"
            variant="flat"
            rounded="lg"
            class="font-weight-black text-none"
            prepend-icon="md:play_arrow"
            @click="emit('play')"
          >
            Play today's mission
          </v-btn>
          <p class="practice-landing__note">
            Free with a Gamatrain account. High school level for now.
          </p>
        </div>
        <practice-mascot
          :size="144"
          eager
          class="d-none d-sm-block"
        />
      </div>
    </v-card>

    <section
      class="mt-10"
      aria-labelledby="practice-landing-try"
    >
      <h2
        id="practice-landing-try"
        class="gama-text-h4 text-brandNavy mb-4"
      >
        Try a question
      </h2>
      <v-card
        rounded="xl"
        border
        elevation="0"
        class="pa-5 pa-sm-6"
      >
        <p class="text-h6 font-weight-bold mb-4">
          {{ SAMPLE.question }}
        </p>
        <v-row dense>
          <v-col
            v-for="option in SAMPLE.options"
            :key="option"
            cols="6"
            sm="3"
          >
            <v-btn
              block
              size="x-large"
              rounded="lg"
              :variant="optionColor(option) ? 'flat' : 'outlined'"
              class="text-none font-weight-bold"
              :color="optionColor(option)"
              :readonly="!!picked"
              @click="picked ||= option"
            >
              {{ option }}
            </v-btn>
          </v-col>
        </v-row>
        <div
          class="practice-landing__answer mt-4"
          role="status"
        >
          <template v-if="picked">
            <b>{{ picked === SAMPLE.answer ? 'Correct!' : `Not quite: it's ${SAMPLE.answer}.` }}</b>
            {{ SAMPLE.why }}
          </template>
        </div>
      </v-card>
    </section>

    <section
      class="mt-10"
      aria-labelledby="practice-landing-how"
    >
      <h2
        id="practice-landing-how"
        class="gama-text-h4 text-brandNavy mb-4"
      >
        How it works
      </h2>
      <v-row>
        <v-col
          v-for="step in STEPS"
          :key="step.title"
          cols="12"
          sm="4"
        >
          <v-icon
            size="32"
            color="primary"
            aria-hidden="true"
          >
            {{ step.icon }}
          </v-icon>
          <h3 class="text-h6 font-weight-bold mt-2">
            {{ step.title }}
          </h3>
          <p class="text-body-1 text-grey600">
            {{ step.text }}
          </p>
        </v-col>
      </v-row>
    </section>
  </div>
</template>

<script setup lang="ts">
const emit = defineEmits<{ play: [] }>()

const SAMPLE = {
  question: 'A cyclist rides 150 m in 10 s at a steady speed. What is the speed?',
  options: ['1.5 m/s', '15 m/s', '160 m/s', '1500 m/s'],
  answer: '15 m/s',
  why: 'Speed is distance divided by time: 150 ÷ 10 = 15.',
}
const STEPS = [
  { icon: 'md:tune', title: 'Pick a subject', text: 'Choose what you are revising. Change it whenever you like.' },
  { icon: 'md:sports_esports', title: 'Play a round', text: 'Ten short questions, with the right answer shown after each one.' },
  { icon: 'md:local_fire_department', title: 'Come back tomorrow', text: 'Five minutes a day keeps your streak alive and earns XP.' },
]

const picked = ref('')
const optionColor = (option: string) => {
  if (!picked.value) return undefined
  if (option === SAMPLE.answer) return 'success'
  return option === picked.value ? 'error' : undefined
}
</script>

<style scoped>
.practice-landing__hero {
  position: relative;
  overflow: hidden;
  color: #fff;
  background: #13204a;
}
.practice-landing__backdrop {
  position: absolute;
  inset: 0;
  height: 100%;
  object-position: center 85%;
}
.practice-landing__hero::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(8, 14, 40, 0.88) 35%, rgba(8, 14, 40, 0.3));
  pointer-events: none;
}
.practice-landing__hero-body {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
}
.practice-landing__title {
  max-width: 14em;
  font-size: clamp(1.75rem, 5vw, 2.75rem);
  font-weight: 800;
  line-height: 1.15;
}
.practice-landing__lead {
  max-width: 34em;
  margin: 12px 0 24px;
  font-size: 1.0625rem;
}
.practice-landing__note {
  margin: 12px 0 0;
  color: rgba(255, 255, 255, 0.85);
  font-size: 0.875rem;
}
/* Kept free, so the answer doesn't push the page. */
.practice-landing__answer { min-height: 3em; }
</style>
