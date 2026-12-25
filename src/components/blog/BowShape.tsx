/**
 * Laço usado em todo o site: a ilustração em aquarela enviada pela autora
 * (public/img/laco.webp), opaca, com contorno e dobras em vermelho. Proporção 471 x 539.
 */
export const BOW_SRC = "/img/laco.webp";
const RATIO = 539 / 471;

/** Laço dentro de um <svg> já existente, centrado em (0,0) e com a largura dada. */
export function BowPaths({ width = 100 }: { width?: number }) {
  const h = width * RATIO;
  return <image href={BOW_SRC} x={-width / 2} y={-h / 2} width={width} height={h} preserveAspectRatio="xMidYMid meet" />;
}

/** Laço como imagem independente (tamanho pela classe). */
export function Bow({ className = "" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={BOW_SRC} alt="" aria-hidden="true" width={471} height={539} className={`object-contain ${className}`} />;
}
