<template>
  <div
    class="w-100 d-flex flex-wrap flex-column pa-2"
  >
    <div class="w-100 d-flex align-center justify-end ga-1">
      <span
        v-if="hasSearch"
        class="text-body-1 text-grey400 mt-1"
      >result</span>
      <span
        v-if="hasSearch"
        class="text-h6 text-green font-weight-bold"
      >{{
        filteredItems.length
      }}</span>
    </div>
    <div
      v-if="hasSearch"
      class="w-100 pl-2 pr-2 mt-6"
    >
      <v-text-field
        v-model="searchText"
        :label="`Search ${title}`"
        prepend-inner-icon="md:search"
        glow
        variant="outlined"
        color="primary"
        icon-color="primary"
        density="compact"
        rounded="xl"
      >
        <template #append-inner>
          <v-btn
            class="mr-n3"
            color="primary"
            width="70"
            height="30"
            rounded="xl"
          >
            Search
          </v-btn>
        </template>
      </v-text-field>
    </div>
    <v-list
      v-if="!loadingItems && !loadingValue"
      max-height="320"
      class="overflow-y-auto"
      @scroll="handleScroll"
    >
      <v-list-item
        v-for="item in filteredItems"
        :key="item.title"
        :value="item.title"
        :active="item.id == selectedItem?.id"
        color="primary"
        @click="changeSelectedItem(item)"
      >
        <template #prepend>
          <v-avatar
            v-if="boardLogoSrc(item)"
            size="34"
          >
            <v-img :src="boardLogoSrc(item)" />
          </v-avatar>
          <span
            v-else-if="item.contentIcon"
            :class="`${item.contentIcon} size-icon`"
            :style="{ color: item.color }"
          />
        </template>
        <v-list-item-title class="text-body-1">
          <HighlightedText
            :text="item.shortTitle || item.title"
            :search-text="searchText"
          />
        </v-list-item-title>
        <!-- A long board name shows its short name (BISE Barishal) as the title and the full name under it. -->
        <v-list-item-subtitle
          v-if="item.shortTitle"
          class="modal-select-full-name"
        >
          <HighlightedText
            :text="item.title"
            :search-text="searchText"
          />
        </v-list-item-subtitle>
      </v-list-item>

      <div
        v-if="infiniteLoading && hasMoreItems"
        class="w-100 d-flex align-center ga-3 px-4 py-4"
      >
        <v-skeleton-loader
          width="24"
          height="24"
          class="rounded-circle"
        />
        <v-skeleton-loader
          width="160"
          height="12"
          class="rounded-lg"
        />
      </div>
    </v-list>

    <div
      v-if="loadingItems || loadingValue"
      class="text-center pt-8"
    >
      <v-progress-circular
        indeterminate
        :width="3"
        color="primary"
      />
    </div>

    <v-alert
      v-if="searchText && filteredItems.length === 0 && !loadingItems && !loadingValue"
      type="info"
      color="primary"
      density="compact"
      class="mb-4"
      variant="tonal"
    >
      No {{ title }} found matching "{{ searchText }}". Try a different
      search term.
    </v-alert>
    <v-alert
      v-if="
        searchText.length == 0 && filteredItems.length === 0 && !loadingItems && !loadingValue
      "
      type="info"
      color="primary"
      density="compact"
      class="mb-4"
      variant="tonal"
    >
      No {{ title }} found.
    </v-alert>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, defineComponent, h } from 'vue'

interface IItemModalSelect {
  id: string | number
  title: string
  shortTitle?: string
  icon?: string
  logoUrl?: string
  contentIcon?: string
  color?: string
}

interface IModalSelect {
  title: string
  items: IItemModalSelect[]
  selectedItem: IItemModalSelect | null | undefined
  loadingItems: boolean
  loadingValue: boolean
  hasSearch: boolean
  infiniteLoading?: boolean
  loadingMore?: boolean
  hasMoreItems?: boolean
}

// HighlightedText component for safe text highlighting
const HighlightedText = defineComponent({
  props: {
    text: {
      type: String,
      required: true,
    },
    searchText: {
      type: String,
      required: true,
    },
  },
  setup(props) {
    const parts = computed(() => {
      if (!props.searchText) return [{ text: props.text, highlight: false }]

      const regex = new RegExp(`(${props.searchText})`, 'gi')
      const segments = props.text.split(regex)

      return segments.map(segment => ({
        text: segment,
        highlight: segment.toLowerCase() === props.searchText.toLowerCase(),
      }))
    })

    return () =>
      h(
        'span',
        parts.value.map(part =>
          h(
            'span',
            {
              style: part.highlight
                ? 'background-color: #FFB600; color: white;'
                : '',
            },
            part.text,
          ),
        ),
      )
  },
})

const props = withDefaults(defineProps<IModalSelect>(), {
  infiniteLoading: false,
  loadingMore: false,
  hasMoreItems: true,
})

const emit = defineEmits(['changeSelectedItem', 'loadMore'])

// Start Section Search Item In List
const searchText = ref('')
const filteredItems = computed(() => {
  if (!searchText.value) return props.items
  const search = searchText.value.toLowerCase()
  return props.items.filter(item =>
    item.title.toLowerCase().includes(search) || item.shortTitle?.toLowerCase().includes(search),
  )
})
const _highlightSearchText = (text: string) => {
  if (!searchText.value) return text
  const regex = new RegExp(`(${searchText.value})`, 'gi')
  return text.replace(regex, '<mark>$1</mark>')
}
// End Section Search Item In List

const changeSelectedItem = (item: IItemModalSelect) => {
  emit('changeSelectedItem', item)
}

const handleScroll = (event: Event) => {
  const target = event.target as HTMLElement
  const isBottomReached
    = target.scrollTop + target.clientHeight
      >= target.scrollHeight - 20

  if (
    !props.infiniteLoading
    || !props.hasMoreItems
    || props.loadingMore
    || !isBottomReached
  ) {
    return
  }

  emit('loadMore')
}
</script>

<style scoped>
.size-icon {
  font-size: 24px;
  margin-right: 12px;
}

/* A long name wraps instead of being cut, so it can still be told apart on a phone */
.v-list-item-title {
  white-space: normal;
}

.modal-select-full-name {
  white-space: normal;
  -webkit-line-clamp: 2;
}
</style>
