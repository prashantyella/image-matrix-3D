# ImageMatrix3D

`ImageMatrix3D` renders an image as a Three.js instanced particle matrix. The source image is sampled into a low-resolution luminance grid, then each visible pixel becomes one square plane instance.

## Usage

```tsx
import { ImageMatrix3D } from 'image-matrix-3d';

<div className="h-[360px] w-full md:h-[600px]">
  <ImageMatrix3D imageUrl="/image-matrix-source.png" theme="light" />
</div>
```

## Props

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `imageUrl` | `string` | Required | Browser-loadable image path used only as sampling data. |
| `theme` | `'light' \| 'dark'` | `'dark'` | Light mode uses a pale background with dark particles; dark mode uses a dark background with light particles. |
| `cols` | `number` | `150` | Horizontal sample count. Higher values create more particles. |
| `rows` | `number` | `190` | Vertical sample count. Higher values create more particles. |
| `gap` | `number` | `0.12` | Spacing between sampled particles in matrix space. |
| `dotSize` | `number` | `0.08` | Base square size before luminance scaling. |
| `depth` | `number` | `7` | Z-depth multiplier for bright pixels. |
| `threshold` | `number` | `0.06` | Minimum strength used for tiny background particle scale. |
| `luminanceFloor` | `number` | `0` | Source luminance value treated as the low end before contrast/gamma. |
| `markContrast` | `number` | `1.15` | Multiplier applied to normalized luminance before clamping. Increase to make strong marks reach full color. |
| `markGamma` | `number` | `0.2` | Curve applied to normalized luminance. Lower values lift midtones; higher values preserve only stronger marks. |
| `xDisplacement` | `number` | `0.1` | Initial x-axis scatter as a fraction of matrix width. |
| `yDisplacement` | `number` | `0.34` | Initial y-axis scatter as a fraction of matrix height. |
| `yNoise` | `number` | `0.55` | Extra unevenness in the y-axis scatter. |
| `hoverRadius` | `number` | `1.45` | Matrix-space radius for local pointer displacement. |
| `hoverStrength` | `number` | `0.12` | Strength of local pointer displacement. |
| `scrollProgress` | `MotionValue<number>` | `undefined` | Optional `0..1` progress value used to assemble displaced particles. |

## Behavior

- The image is drawn into an offscreen canvas at `cols x rows`.
- Pixel luminance controls particle color, scale, and z-depth.
- In `dark` mode, bright source pixels become light particles on a dark background.
- In `light` mode, bright source pixels become dark particles on a light background.
- Background samples remain in the grid and blend toward the theme background color instead of becoming visible marks.
- Particles are rendered with `THREE.InstancedMesh`, not DOM nodes.
- If `scrollProgress` is provided, particles start displaced on x/y and resolve to their sampled positions at `1`.
- Y displacement is dominant; x displacement is intentionally smaller.
- Hover does not move the camera. Nearby particles are subtly displaced around the pointer.

## Layout Notes

The component fills its parent. Put it inside a stable frame with explicit height and width:

```tsx
<div className="mx-auto w-full max-w-[1152px] overflow-hidden bg-[#f8f8f2]">
  <div className="h-[360px] md:h-[600px]">
    <ImageMatrix3D imageUrl="/image-matrix-source.png" theme="light" />
  </div>
</div>
```

For section-style layouts, a practical frame is `max-w-[1152px]`, `w-full`, `h-[360px] md:h-[600px]`, centered inside the section.

## Tuning

A local test screen can expose these values with sliders so you can tune density, spacing, scale, depth, displacement, hover response, and scroll height.

Current tuned defaults:

```ts
{
  cols: 170,
  rows: 85,
  gap: 0.12,
  dotSize: 0.08,
  depth: 7,
  threshold: 0.06,
  luminanceFloor: 0,
  markContrast: 1.15,
  markGamma: 0.2,
  xDisplacement: 0.1,
  yDisplacement: 0.34,
  yNoise: 0.55,
  hoverRadius: 1.45,
  hoverStrength: 0.12,
  scrollVh: 320,
}
```
