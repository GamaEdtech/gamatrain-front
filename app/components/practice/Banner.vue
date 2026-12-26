<template>
  <!-- Invites a reader to the daily practice game. It looks like the game: its night sky, its robot and its answer blocks. -->
  <v-card
    to="/game/alpha"
    rounded="xl"
    elevation="0"
    class="practice-banner"
  >
    <div class="practice-banner__body">
      <div class="practice-banner__text">
        <p class="practice-banner__kicker">
          Daily practice game
        </p>
        <h2 class="practice-banner__title">
          {{ signedIn ? 'Today\'s mission is ready' : 'Make revision a daily mission' }}
        </h2>
        <p class="practice-banner__lead">
          {{ signedIn
            ? 'Five minutes of exam-style questions. Keep your streak going.'
            : 'Five minutes of exam-style questions a day. Free with an account.' }}
        </p>
        <!-- The card is the link; this only looks like its button. -->
        <span class="practice-banner__button">
          <v-icon
            size="22"
            aria-hidden="true"
          >md:play_arrow</v-icon>
          {{ signedIn ? 'Play today\'s mission' : 'Try today\'s mission' }}
        </span>
      </div>

      <div
        class="practice-banner__scene"
        aria-hidden="true"
      >
        <span
          v-for="letter in ['A', 'B', 'C']"
          :key="letter"
          class="practice-banner__block"
          :class="{ 'practice-banner__block--right': letter === 'B' }"
        >{{ letter }}</span>
        <practice-mascot
          :size="112"
          class="practice-banner__mascot"
        />
      </div>
    </div>
  </v-card>
</template>

<script setup lang="ts">
const { isAuthenticatedUi } = useAuth()

// The server always renders the guest's text, and the banner may hydrate long after sign-in is known (once scrolled
// into view): the first render must match the server's, so the text changes only after that.
const mounted = ref(false)
onMounted(() => (mounted.value = true))
const signedIn = computed(() => mounted.value && isAuthenticatedUi.value)
</script>

<style scoped>
.practice-banner {
  position: relative;
  color: #fff;
  background:
    radial-gradient(1.5px 1.5px at 46% 9%, #fff, transparent),
    radial-gradient(2px 2px at 57% 30%, #ffe082, transparent),
    radial-gradient(1.5px 1.5px at 71% 10%, #fff, transparent),
    radial-gradient(1.5px 1.5px at 93% 30%, #fff, transparent),
    radial-gradient(60% 120% at 85% 100%, rgba(124, 77, 255, 0.55), transparent),
    linear-gradient(120deg, #13204a, #24256b);
}
/* The ground the robot stands on. */
.practice-banner::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 14px;
  background: linear-gradient(#66bb6a 5px, #33691e 5px);
}
.practice-banner__body {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding: 24px 24px 0;
}
.practice-banner__text { padding-bottom: 38px; }
.practice-banner__kicker {
  margin: 0 0 4px;
  color: #ffca28;
  font-size: 0.8125rem;
  font-weight: 700;
}
.practice-banner__title {
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1.2;
}
.practice-banner__lead {
  margin: 8px 0 16px;
  color: rgba(255, 255, 255, 0.85);
}
.practice-banner__button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 20px 0 14px;
  border-radius: 12px;
  background: #ffca28;
  color: #13204a;
  font-weight: 800;
  transition: transform 0.2s;
}
.practice-banner:hover .practice-banner__button { transform: translateY(-2px); }
.practice-banner__scene {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 12px;
  padding-bottom: 14px;
}
.practice-banner__block {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  margin-bottom: 72px;
  border-radius: 12px;
  background: #5c6bc0;
  box-shadow: inset 0 3px 0 #8e99f3, 0 5px 0 #26418f;
  font-size: 1.25rem;
  font-weight: 800;
}
.practice-banner__block--right {
  margin-bottom: 92px;
  background: #43a047;
  box-shadow: inset 0 3px 0 #76d275, 0 5px 0 #00600f, 0 0 24px rgba(118, 210, 117, 0.7);
}
.practice-banner__mascot { margin-left: 8px; }

@media (max-width: 959px) {
  .practice-banner__block { display: none; }
}
@media (max-width: 599px) {
  /* The text takes most of the width here, so the stars keep to the right edge. */
  .practice-banner {
    background:
      radial-gradient(1.5px 1.5px at 88% 10%, #fff, transparent),
      radial-gradient(2px 2px at 95% 24%, #ffe082, transparent),
      radial-gradient(60% 120% at 85% 100%, rgba(124, 77, 255, 0.55), transparent),
      linear-gradient(120deg, #13204a, #24256b);
  }
  .practice-banner__body { padding: 20px 16px 0; gap: 0; }
  .practice-banner__title { font-size: 1.3125rem; }
  .practice-banner__mascot { margin: 0 -8px 0 -20px; }
}
@media (prefers-reduced-motion: reduce) {
  .practice-banner__button { transition: none; }
}
</style>
