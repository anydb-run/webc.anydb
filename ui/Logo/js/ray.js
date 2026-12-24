// The shadow radius is smallest when the mouse is away.
export const SHADOW = 11.6,
  OUTER = 45,
  IMPACT = (1.5 * Math.sqrt(3) * OUTER) / SHADOW,
  WIDTH = 64,
  HEIGHT = 256

const STEP = Math.PI / (WIDTH - 1),
  STEP_SQUARED = STEP * STEP,
  STRIDE = WIDTH * 4,
  LINEAR = 'linear'

// Each contiguous row is one ray. RG stores u(phi), BA stores u(phi + pi).
// The two half orbits share the sample at pi. Escaped rays stay zero.
export const rayTable = () => {
    const data = new Uint8Array(HEIGHT * STRIDE)
    for (let row = 0; row < HEIGHT; ++row) {
      let u = 0,
        delta = (STEP * (HEIGHT - 1)) / (IMPACT * Math.max(1, row))
      for (let channel = 0; channel <= 2; channel += 2) {
        const start = row * STRIDE + channel
        for (let i = start; i < start + STRIDE; i += 4) {
          if (i !== start) {
            // Leapfrog integration of u'' = 1.5 u² - u in Schwarzschild units.
            u += delta
            if (u <= 0) break
            if (u >= 1) {
              u = 1
              delta = 0
            } else delta += STEP_SQUARED * u * (1.5 * u - 1)
          }
          const packed = Math.round(u * 65535)
          data[i] = packed >> 8
          data[i + 1] = packed & 255
        }
        if (u <= 0) break
      }
    }
    return data
  },
  rayBind = (device) => {
    const size = [WIDTH, HEIGHT],
      texture = device.createTexture({
        size,
        format: 'rgba8unorm',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST
      })
    device.queue.writeTexture(
      { texture },
      rayTable(),
      { bytesPerRow: STRIDE },
      size
    )
    return [
      texture.createView(),
      device.createSampler({ minFilter: LINEAR, magFilter: LINEAR }),
      () => texture.destroy()
    ]
  }
