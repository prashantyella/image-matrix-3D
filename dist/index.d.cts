import * as react_jsx_runtime from 'react/jsx-runtime';
import { MotionValue } from 'motion/react';

type ImageMatrix3DProps = {
    imageUrl: string;
    theme?: 'light' | 'dark';
    cols?: number;
    rows?: number;
    gap?: number;
    dotSize?: number;
    depth?: number;
    threshold?: number;
    luminanceFloor?: number;
    markContrast?: number;
    markGamma?: number;
    xDisplacement?: number;
    yDisplacement?: number;
    yNoise?: number;
    hoverRadius?: number;
    hoverStrength?: number;
    scrollProgress?: MotionValue<number>;
};
declare const ImageMatrix3D: ({ imageUrl, theme, cols, rows, gap, dotSize, depth, threshold, luminanceFloor, markContrast, markGamma, xDisplacement, yDisplacement, yNoise, hoverRadius, hoverStrength, scrollProgress, }: ImageMatrix3DProps) => react_jsx_runtime.JSX.Element;

export { ImageMatrix3D };
