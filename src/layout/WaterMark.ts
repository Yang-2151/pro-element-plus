import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue'
import { classNames } from '../utils'
import type { WaterMarkProps } from './types'

/**
 * Canvas watermark — the Vue counterpart of ProComponents' `<WaterMark>`.
 *
 * jsdom (and every SSR renderer) has no 2D context, so the whole effect degrades to a plain
 * wrapper: the content still renders, only the tiles are missing. The inline style is re-applied
 * when something strips it, which is the anti-tamper behaviour the React version has; the
 * comparison against a snapshot is what keeps that re-application from feeding itself.
 */
export const WaterMark = defineComponent({
  name: 'WaterMark',
  props: {
    content: { type: [String, Array] as PropType<string | string[]>, default: undefined },
    gapX: { type: Number, default: 120 },
    gapY: { type: Number, default: 120 },
    /** Tile box the text is centred in — the repeat pitch is `width + gapX`. */
    width: { type: Number, default: 120 },
    height: { type: Number, default: 64 },
    rotate: { type: Number, default: -22 },
    fontSize: { type: Number, default: 16 },
    fontFamily: { type: String, default: 'PingFang SC, Microsoft YaHei, sans-serif' },
    fontColor: { type: String, default: 'rgba(0, 0, 0, 0.15)' },
    /** Stacking level of the wrapper; the tile layer sits one above its content. */
    zIndex: { type: Number, default: 9 },
    /** Image watermark; takes precedence over `content`. */
    markUrl: { type: String, default: undefined },
    /** Set `false` to skip the MutationObserver re-application. */
    monitor: { type: Boolean, default: true },
  },
  setup(props, { slots }) {
    const dataUrl = ref('')
    const layerEl = ref<HTMLElement | null>(null)
    let observer: MutationObserver | undefined
    /** Style we just wrote; a difference from the live attribute means somebody tampered. */
    let snapshot = ''

    /** Empty string whenever the platform cannot rasterise — the guard the tests rely on. */
    function draw(): string {
      if (typeof document === 'undefined' || typeof document.createElement !== 'function') return ''
      const lines = (Array.isArray(props.content) ? props.content : [props.content]).filter(
        (line): line is string => typeof line === 'string' && line.length > 0,
      )
      if (!lines.length) return ''
      try {
        const canvas = document.createElement('canvas')
        if (!canvas || typeof canvas.getContext !== 'function') return ''
        const ratio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
        canvas.width = Math.floor((props.width + props.gapX) * ratio)
        canvas.height = Math.floor((props.height + props.gapY) * ratio)
        const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null
        // jsdom hands back `null` here unless the native `canvas` package is installed.
        if (!ctx || typeof ctx.fillText !== 'function' || typeof canvas.toDataURL !== 'function') return ''
        ctx.scale(ratio, ratio)
        ctx.font = `${props.fontSize}px ${props.fontFamily}`
        ctx.fillStyle = props.fontColor
        ctx.textBaseline = 'middle'
        const tileCenterX = (props.width + props.gapX) / 2
        const tileCenterY = (props.height + props.gapY) / 2
        ctx.translate(tileCenterX, tileCenterY)
        ctx.rotate((props.rotate * Math.PI) / 180)
        const lineHeight = props.fontSize * 1.5
        const start = -((lines.length - 1) * lineHeight) / 2
        ctx.textAlign = 'center'
        lines.forEach((line, index) => ctx.fillText(line, 0, start + index * lineHeight))
        return canvas.toDataURL()
      } catch {
        // No 2D context, a blocked canvas, a sandboxed document — never break the page.
        return ''
      }
    }

    function paint() {
      dataUrl.value = props.markUrl ? '' : draw()
      const el = layerEl.value
      if (!el) return
      const url = props.markUrl || dataUrl.value
      if (!url) {
        el.style.removeProperty('background-image')
      } else {
        el.style.backgroundImage = `url("${url}")`
        el.style.backgroundSize = `${props.width + props.gapX}px ${props.height + props.gapY}px`
        el.style.backgroundRepeat = 'repeat'
      }
      snapshot = el.getAttribute('style') ?? ''
    }

    const layerStyle = computed(() => ({
      backgroundImage: props.markUrl || dataUrl.value ? `url("${props.markUrl || dataUrl.value}")` : undefined,
      backgroundSize: `${props.width + props.gapX}px ${props.height + props.gapY}px`,
      backgroundRepeat: 'repeat',
      zIndex: (props.zIndex ?? 9) + 1,
    }))

    onMounted(() => {
      paint()
      if (!props.monitor || typeof MutationObserver === 'undefined') return
      try {
        observer = new MutationObserver(() => {
          const el = layerEl.value
          if (!el) return
          // The node was yanked out of the tree, or the tiles were cleared: put them back.
          const parent = el.parentNode
          if (parent && !parent.contains(el)) parent.appendChild(el)
          if ((el.getAttribute('style') ?? '') !== snapshot) paint()
        })
        if (layerEl.value?.parentNode) observer.observe(layerEl.value.parentNode, { childList: true })
        if (layerEl.value) observer.observe(layerEl.value, { attributes: true, attributeFilter: ['style'] })
      } catch {
        observer = undefined
      }
    })

    onBeforeUnmount(() => {
      observer?.disconnect()
      observer = undefined
    })

    watch(
      () => [
        props.content,
        props.gapX,
        props.gapY,
        props.width,
        props.height,
        props.rotate,
        props.fontSize,
        props.fontColor,
        props.fontFamily,
        props.markUrl,
      ],
      () => paint(),
    )

    return () =>
      h(
        'div',
        {
          class: classNames('pro-watermark', `pro-watermark--${props.markUrl ? 'image' : 'text'}`),
          style: { zIndex: props.zIndex },
        },
        [
          h('div', { class: 'pro-watermark__content' }, slots.default?.()),
          h('div', {
            class: 'pro-watermark__layer',
            ref: layerEl,
            style: layerStyle.value,
            'aria-hidden': 'true',
            'data-watermark': Array.isArray(props.content) ? props.content.join(',') : (props.content ?? ''),
          }),
        ],
      )
  },
})

export type WaterMarkInstance = InstanceType<typeof WaterMark>
export type { WaterMarkProps }
