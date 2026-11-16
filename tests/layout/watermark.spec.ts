import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { WaterMark } from '@src/layout/WaterMark'

/** Minimal stand-in for the 2D context — jsdom has none, and that is exactly what we assert on. */
function stubCanvas(context: Partial<CanvasRenderingContext2D> | null, dataUrl = 'data:image/png;base64,TILE') {
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as CanvasRenderingContext2D)
  const toDataURL = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(dataUrl)
  return { getContext, toDataURL }
}

const loggingContext = () => ({
  fillText: vi.fn(),
  scale: vi.fn(),
  translate: vi.fn(),
  rotate: vi.fn(),
  setFont: '',
}) as unknown as CanvasRenderingContext2D

/** Let Vue's queued patch and the MutationObserver microtask both land. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('WaterMark', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('paints a repeating tile when a 2D context exists', () => {
    const ctx = loggingContext()
    const { toDataURL } = stubCanvas(ctx)
    const wrapper = mount(WaterMark, {
      props: { content: '仅限内部使用', gapX: 100, gapY: 100, width: 120, height: 60 },
      slots: { default: () => h('div', { class: 'protected' }, 'secret') },
    })

    expect(toDataURL).toHaveBeenCalledTimes(1)
    expect(ctx.fillText).toHaveBeenCalledWith('仅限内部使用', 0, 0)
    const layer = wrapper.find('.pro-watermark__layer')
    expect(layer.attributes('style')).toContain('background-image: url("data:image/png;base64,TILE")')
    expect(layer.attributes('style')).toContain('background-size: 220px 160px')
    expect(wrapper.find('.protected').text()).toBe('secret')
  })

  it('draws one line per entry of a multi-line content', () => {
    const ctx = loggingContext()
    stubCanvas(ctx)
    mount(WaterMark, { props: { content: ['第一行', '第二行'] } })
    expect(ctx.fillText).toHaveBeenCalledTimes(2)
    // The y coordinate is the third argument; lines are stacked around the tile centre.
    expect((ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map((call) => call[2])).toEqual([-12, 12])
  })

  it('degrades to a plain wrapper when the platform has no canvas', () => {
    stubCanvas(null)
    const wrapper = mount(WaterMark, {
      props: { content: '水印' },
      slots: { default: () => h('div', { class: 'child' }) },
    })
    const layer = wrapper.find('.pro-watermark__layer')
    expect(layer.exists()).toBe(true)
    expect(layer.attributes('data-watermark')).toBe('水印')
    expect(layer.attributes('style') ?? '').not.toContain('background-image')
    expect(wrapper.find('.child').exists()).toBe(true)
  })

  it('survives a getContext that throws, the way some hardened browsers behave', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      throw new Error('canvas blocked')
    })
    const wrapper = mount(WaterMark, { props: { content: '水印' } })
    expect(wrapper.find('.pro-watermark').exists()).toBe(true)
    expect(wrapper.find('.pro-watermark__layer').attributes('style') ?? '').not.toContain('background-image')
  })

  it('renders nothing when there is no content and no image', () => {
    const ctx = loggingContext()
    const { toDataURL } = stubCanvas(ctx)
    mount(WaterMark, {})
    expect(toDataURL).not.toHaveBeenCalled()
    expect(ctx.fillText).not.toHaveBeenCalled()
  })

  it('uses `markUrl` instead of the canvas', () => {
    const { toDataURL } = stubCanvas(loggingContext())
    const wrapper = mount(WaterMark, { props: { content: 'ignored', markUrl: 'https://cdn/logo.png' } })
    expect(toDataURL).not.toHaveBeenCalled()
    expect(wrapper.find('.pro-watermark').classes()).toContain('pro-watermark--image')
    expect(wrapper.find('.pro-watermark__layer').attributes('style')).toContain('https://cdn/logo.png')
  })

  it('repaints when the content changes', async () => {
    const { toDataURL } = stubCanvas(loggingContext())
    const wrapper = mount(WaterMark, { props: { content: '第一版' } })
    expect(toDataURL).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ content: '第二版' })
    expect(toDataURL).toHaveBeenCalledTimes(2)
    expect(wrapper.find('.pro-watermark__layer').attributes('data-watermark')).toBe('第二版')
  })

  it('puts a stripped tile back (anti-tamper)', async () => {
    stubCanvas(loggingContext())
    const wrapper = mount(WaterMark, { props: { content: '水印' } })
    // `paint()` runs in `onMounted` and updates the ref the bound style reads, so the first macrotask
    // belongs to Vue, not to us: settle before tampering.
    await settle()
    const layer = wrapper.find('.pro-watermark__layer').element as HTMLElement
    expect(layer.style.backgroundImage).toContain('TILE')

    layer.removeAttribute('style')
    await settle()
    expect(layer.style.backgroundImage).toContain('TILE')

    const quiet = mount(WaterMark, { props: { content: '水印', monitor: false } })
    await settle()
    const unguarded = quiet.find('.pro-watermark__layer').element as HTMLElement
    expect(unguarded.style.backgroundImage).toContain('TILE')
    unguarded.removeAttribute('style')
    await settle()
    expect(unguarded.style.backgroundImage).toBe('')
  })
})
