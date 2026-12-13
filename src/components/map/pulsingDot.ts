import type mapboxgl from "mapbox-gl";

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace("#", "");
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned;
  const parsed = Number.parseInt(full, 16);
  if (Number.isNaN(parsed)) {
    return { r: 0, g: 212, b: 255 };
  }
  return {
    r: (parsed >> 16) & 255,
    g: (parsed >> 8) & 255,
    b: parsed & 255,
  };
}

export function getPulsingDotImageId(color: string): string {
  return `pulsing-dot-${color.replace("#", "").toLowerCase()}`;
}

export function createPulsingDot(
  map: mapboxgl.Map,
  color: string
): mapboxgl.StyleImageInterface {
  const size = 96;
  const { r, g, b } = hexToRgb(color);
  let context: CanvasRenderingContext2D | null = null;

  const pulsingDot: mapboxgl.StyleImageInterface & {
    data: Uint8Array;
  } = {
    width: size,
    height: size,
    data: new Uint8Array(size * size * 4),

    onAdd() {
      const canvas = document.createElement("canvas");
      canvas.width = this.width;
      canvas.height = this.height;
      context = canvas.getContext("2d", { willReadFrequently: true });
    },

    render() {
      if (!context) return false;
      const duration = 1600;
      const t = (performance.now() % duration) / duration;

      const radius = (size / 2) * 0.24;
      const outerRadius = (size / 2) * 0.42 * t + radius;

      context.clearRect(0, 0, this.width, this.height);

      // Outer pulsing radar ring
      context.beginPath();
      context.arc(
        this.width / 2,
        this.height / 2,
        outerRadius,
        0,
        Math.PI * 2
      );
      context.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.max(0, 0.72 * (1 - t))})`;
      context.fill();

      // Inner solid dot with crisp white border
      context.beginPath();
      context.arc(this.width / 2, this.height / 2, radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(${r}, ${g}, ${b}, 1)`;
      context.strokeStyle = "#FFFFFF";
      context.lineWidth = 3.5;
      context.fill();
      context.stroke();

      this.data = new Uint8Array(
        context.getImageData(0, 0, this.width, this.height).data.buffer
      );

      map.triggerRepaint();
      return true;
    },
  };

  return pulsingDot;
}
