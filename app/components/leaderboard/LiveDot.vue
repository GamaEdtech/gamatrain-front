<template>
  <!-- "The race is on": a small dot with a soft ping, for the leaderboard links. Still for users who reduce motion. -->
  <span
    class="live-dot"
    role="img"
    aria-label="Live this week"
    title="This week's race is live"
  />
</template>

<style scoped>
.live-dot {
  position: relative;
  display: inline-block;
  width: 8px;
  height: 8px;
  flex: none;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
}
.live-dot::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
  animation: live-ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;
}
@keyframes live-ping {
  75%,
  100% {
    transform: scale(2.6);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .live-dot::after {
    animation: none;
  }
}
</style>
