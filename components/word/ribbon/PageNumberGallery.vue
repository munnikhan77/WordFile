<script setup>
import { PAGE_NUMBER_GALLERY } from '~/constants/pageNumbers'

const props = defineProps({
  position: { type: String, default: 'bottom' },
  title: { type: String, default: '' }
})

const emit = defineEmits(['pick'])

const heading = computed(() => {
  if (props.title) return props.title
  if (props.position === 'top') return 'Top of Page'
  if (props.position === 'margin') return 'Page Margins'
  return 'Bottom of Page'
})
</script>

<template>
  <div class="gallery" @click.stop>
    <p class="heading">{{ heading }}</p>
    <button
      v-for="item in PAGE_NUMBER_GALLERY"
      :key="item.id"
      type="button"
      class="block"
      :title="item.label"
      @click="emit('pick', { style: item.style, align: item.align, position })"
    >
      <span class="thumb" :class="[position, item.align, item.style]">
        <span class="paper">
          <span v-if="item.accent" class="accent" />
          <span
            class="num"
            :class="{
              bold: item.bold,
              circle: item.circle,
              xofy: item.format === 'xofy'
            }"
          >
            <template v-if="item.format === 'brackets'">[1]</template>
            <template v-else-if="item.format === 'xofy'">Page 1 of 1</template>
            <template v-else>1</template>
          </span>
        </span>
      </span>
      <span class="caption">{{ item.label }}</span>
    </button>
  </div>
</template>

<style scoped>
.gallery {
  width: 220px;
  max-height: min(460px, calc(100vh - 100px));
  overflow: auto;
  padding: 4px 0 8px;
  background: #fff;
}

.heading {
  margin: 2px 12px 8px;
  font: 600 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #242424;
}

.block {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: calc(100% - 16px);
  margin: 0 8px 8px;
  padding: 4px;
  border: 1px solid transparent;
  background: transparent;
  cursor: pointer;
  text-align: left;
}

.block:hover {
  border-color: #2b579a;
  background: #deecf9;
}

.thumb {
  display: block;
  height: 72px;
  padding: 6px 8px;
  background: #f3f2f1;
  border: 1px solid #c8c6c4;
}

.paper {
  position: relative;
  display: block;
  height: 100%;
  background: #fff;
  box-shadow: 0 0 0 1px #a19f9d;
}

/* Content area guide line (header/footer boundary) */
.thumb.top .paper {
  background:
    linear-gradient(#c8c6c4, #c8c6c4) left 10px bottom 22px / calc(100% - 20px) 1px no-repeat,
    #fff;
}

.thumb.bottom .paper {
  background:
    linear-gradient(#c8c6c4, #c8c6c4) left 10px top 22px / calc(100% - 20px) 1px no-repeat,
    #fff;
}

.num {
  position: absolute;
  left: 8px;
  right: 8px;
  font: 11px Calibri, Carlito, 'Segoe UI', sans-serif;
  color: #000;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.num.xofy {
  font-size: 8px;
}

.thumb.top .num {
  top: 6px;
}

.thumb.bottom .num {
  bottom: 6px;
}

.thumb.left .num {
  text-align: left;
}

.thumb.center .num {
  text-align: center;
}

.thumb.right .num {
  text-align: right;
}

.num.bold {
  font-weight: 700;
  font-size: 13px;
}

.num.circle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  left: auto;
  right: auto;
  border: 1.25px solid #000;
  border-radius: 50%;
  font-size: 9px;
  font-weight: 600;
}

.thumb.left .num.circle {
  left: 8px;
}

.thumb.center .num.circle {
  left: 50%;
  transform: translateX(-50%);
}

.thumb.right .num.circle {
  right: 8px;
}

.accent {
  position: absolute;
  left: 8px;
  right: 8px;
  height: 3px;
  background: #2b579a;
}

.thumb.top .accent {
  top: 20px;
}

.thumb.bottom .accent {
  bottom: 20px;
}

.caption {
  margin-top: 4px;
  padding: 0 2px;
  font: 11px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #242424;
}
</style>
