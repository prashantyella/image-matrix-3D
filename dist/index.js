// src/ImageMatrix3D.tsx
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { jsx, jsxs } from "react/jsx-runtime";
var tempObject = new THREE.Object3D();
var tempColor = new THREE.Color();
var MATRIX_THEME_COLORS = {
  light: {
    background: new THREE.Color("#f8f8f2"),
    particle: new THREE.Color("#111111")
  },
  dark: {
    background: new THREE.Color("#171717"),
    particle: new THREE.Color("#f5f5f5")
  }
};
var sampleImage = (imageUrl, cols, rows, gap, dotSize, depth, threshold, luminanceFloor, markContrast, markGamma, xDisplacement, yDisplacement, yNoise, theme) => new Promise((resolve, reject) => {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = cols;
    canvas.height = rows;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      reject(new Error("Could not create image sampling canvas."));
      return;
    }
    context.fillStyle = "#000";
    context.fillRect(0, 0, cols, rows);
    const imageAspect = image.naturalWidth / image.naturalHeight;
    const sampleAspect = cols / rows;
    let drawWidth = cols;
    let drawHeight = rows;
    let drawX = 0;
    let drawY = 0;
    if (imageAspect > sampleAspect) {
      drawHeight = rows;
      drawWidth = rows * imageAspect;
      drawX = (cols - drawWidth) / 2;
    } else {
      drawWidth = cols;
      drawHeight = cols / imageAspect;
      drawY = (rows - drawHeight) / 2;
    }
    context.drawImage(image, drawX, drawY, drawWidth, drawHeight);
    const pixels = context.getImageData(0, 0, cols, rows).data;
    const samples = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const pixelIndex = (row * cols + col) * 4;
        const r = pixels[pixelIndex];
        const g = pixels[pixelIndex + 1];
        const b = pixels[pixelIndex + 2];
        const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        const normalizedLuminance = THREE.MathUtils.clamp(
          (luminance - luminanceFloor) / Math.max(1 - luminanceFloor, 1e-3),
          0,
          1
        );
        const markStrength = THREE.MathUtils.clamp(
          Math.pow(normalizedLuminance, markGamma) * markContrast,
          0,
          1
        );
        const x = (col - cols / 2) * gap;
        const y = -(row - rows / 2) * gap;
        const z = markStrength * depth;
        const scale = dotSize * THREE.MathUtils.lerp(0.25, 1.4, Math.max(markStrength, threshold));
        const spread = rows * gap * yDisplacement;
        const alternatingDirection = row % 2 === 0 ? 1 : -1;
        const wave = Math.sin(col * 12.9898 + row * 78.233) * 43758.5453;
        const normalizedWave = (wave - Math.floor(wave)) * 2 - 1;
        const xWave = Math.sin(col * 41.133 + row * 17.719) * 24634.6345;
        const normalizedXWave = (xWave - Math.floor(xWave)) * 2 - 1;
        const xSpread = cols * gap * xDisplacement;
        samples.push({
          markStrength,
          x,
          y,
          z,
          scale,
          displacedX: x + normalizedXWave * xSpread,
          displacedY: y + alternatingDirection * spread + normalizedWave * spread * yNoise
        });
      }
    }
    resolve(samples);
  };
  image.onerror = () => reject(new Error(`Could not load matrix source image: ${imageUrl}`));
  image.src = imageUrl;
});
var MatrixDots = ({
  imageUrl,
  cols,
  rows,
  gap,
  dotSize,
  depth,
  threshold,
  luminanceFloor,
  markContrast,
  markGamma,
  xDisplacement,
  yDisplacement,
  yNoise,
  hoverRadius,
  hoverStrength,
  theme,
  scrollProgress
}) => {
  const meshRef = useRef(null);
  const hoverTarget = useRef({ active: false, x: 0, y: 0 });
  const assemblyProgress = useRef(scrollProgress?.get() ?? 1);
  const [samples, setSamples] = useState([]);
  const viewport = useThree((state) => state.viewport);
  const gl = useThree((state) => state.gl);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 1,
      depthWrite: false
    }),
    []
  );
  useEffect(() => {
    let active = true;
    sampleImage(
      imageUrl,
      cols,
      rows,
      gap,
      dotSize,
      depth,
      threshold,
      luminanceFloor,
      markContrast,
      markGamma,
      xDisplacement,
      yDisplacement,
      yNoise,
      theme
    ).then((nextSamples) => {
      if (active) setSamples(nextSamples);
    }).catch(() => {
      if (active) setSamples([]);
    });
    return () => {
      active = false;
    };
  }, [
    cols,
    depth,
    dotSize,
    gap,
    imageUrl,
    rows,
    threshold,
    theme,
    luminanceFloor,
    markContrast,
    markGamma,
    xDisplacement,
    yDisplacement,
    yNoise
  ]);
  const writeMatrices = useCallback((progress, hover = hoverTarget.current) => {
    const mesh = meshRef.current;
    if (!mesh || samples.length === 0) return;
    const easedProgress = THREE.MathUtils.smoothstep(
      THREE.MathUtils.clamp(progress, 0, 1),
      0,
      1
    );
    const themeColors = MATRIX_THEME_COLORS[theme];
    samples.forEach((sample, index) => {
      const x = THREE.MathUtils.lerp(sample.displacedX, sample.x, easedProgress);
      const y = THREE.MathUtils.lerp(sample.displacedY, sample.y, easedProgress);
      let hoverX = 0;
      let hoverY = 0;
      if (hover.active) {
        const dx = x - hover.x;
        const dy = y - hover.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const radius = hoverRadius;
        const force = Math.max(0, 1 - distance / radius);
        if (force > 0) {
          const angle = Math.atan2(dy, dx);
          const strength = force * force * hoverStrength;
          hoverX = Math.cos(angle) * strength;
          hoverY = Math.sin(angle) * strength;
        }
      }
      tempObject.position.set(x + hoverX, y + hoverY, sample.z);
      tempObject.scale.set(sample.scale, sample.scale, sample.scale);
      tempObject.rotation.set(0, 0, 0);
      tempObject.updateMatrix();
      mesh.setMatrixAt(index, tempObject.matrix);
      tempColor.copy(themeColors.background).lerp(themeColors.particle, sample.markStrength);
      mesh.setColorAt(index, tempColor);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [hoverRadius, hoverStrength, samples, theme]);
  useEffect(() => {
    writeMatrices(scrollProgress?.get() ?? 1);
  }, [scrollProgress, writeMatrices]);
  useEffect(() => {
    if (!scrollProgress) {
      assemblyProgress.current = 1;
      return;
    }
    assemblyProgress.current = scrollProgress.get();
    const unsubscribe = scrollProgress.on("change", (latest) => {
      assemblyProgress.current = latest;
    });
    return unsubscribe;
  }, [scrollProgress]);
  useEffect(() => {
    const canvas = gl.domElement;
    const handlePointerMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      const normalizedX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const normalizedY = -((event.clientY - rect.top) / rect.height - 0.5) * 2;
      const matrixWidth2 = cols * gap;
      const matrixHeight2 = rows * gap;
      const fitScale2 = Math.min(viewport.width * 0.9 / matrixWidth2, viewport.height * 0.86 / matrixHeight2);
      hoverTarget.current.active = true;
      hoverTarget.current.x = normalizedX * viewport.width / 2 / fitScale2;
      hoverTarget.current.y = normalizedY * viewport.height / 2 / fitScale2;
    };
    const handlePointerLeave = () => {
      hoverTarget.current.active = false;
    };
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      geometry.dispose();
      material.dispose();
    };
  }, [cols, gap, geometry, gl, material, rows, viewport.height, viewport.width]);
  useFrame(() => {
    writeMatrices(assemblyProgress.current);
  });
  const matrixWidth = cols * gap;
  const matrixHeight = rows * gap;
  const fitScale = Math.min(viewport.width * 0.9 / matrixWidth, viewport.height * 0.86 / matrixHeight);
  return /* @__PURE__ */ jsx("group", { scale: fitScale, children: /* @__PURE__ */ jsx("instancedMesh", { ref: meshRef, args: [geometry, material, Math.max(samples.length, 1)], frustumCulled: false }) });
};
var ImageMatrix3D = ({
  imageUrl,
  theme = "dark",
  cols = 150,
  rows = 190,
  gap = 0.12,
  dotSize = 0.08,
  depth = 7,
  threshold = 0.06,
  luminanceFloor = 0,
  markContrast = 1.15,
  markGamma = 0.2,
  xDisplacement = 0.1,
  yDisplacement = 0.34,
  yNoise = 0.55,
  hoverRadius = 1.45,
  hoverStrength = 0.12,
  scrollProgress
}) => /* @__PURE__ */ jsxs(
  Canvas,
  {
    orthographic: true,
    camera: { position: [0, 0, 80], zoom: 35, near: 0.1, far: 200 },
    gl: { antialias: true, alpha: false, powerPreference: "high-performance" },
    dpr: [1, 2],
    children: [
      /* @__PURE__ */ jsx("color", { attach: "background", args: [theme === "light" ? "#f8f8f2" : "#171717"] }),
      /* @__PURE__ */ jsx(
        MatrixDots,
        {
          imageUrl,
          theme,
          cols,
          rows,
          gap,
          dotSize,
          depth,
          threshold,
          luminanceFloor,
          markContrast,
          markGamma,
          xDisplacement,
          yDisplacement,
          yNoise,
          hoverRadius,
          hoverStrength,
          scrollProgress
        }
      )
    ]
  }
);
var ImageMatrix3D_default = ImageMatrix3D;
export {
  ImageMatrix3D_default as ImageMatrix3D
};
