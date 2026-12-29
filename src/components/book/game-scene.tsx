import sceneSeed from "../../../seed/game-scenes.json";

type Scene = { svg: string; text?: Record<string, string[]> };
const scenes = sceneSeed.scenes as Record<string, Scene>;

/** The clay look of the scenes: one filter that every scene on the page points at. Drawn once on the page. */
export function SceneDefs() {
  return (
    <svg
      width="0"
      height="0"
      className="nb-scene-defs"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: `<defs>${sceneSeed.filter}</defs>` }}
    />
  );
}

export const hasScene = (game: string) => game in scenes;

/**
 * A game's small clay scene (seed/game-scenes.json), which moves while its card is pointed at or focused. A picture
 * only: the card says the game's name. Needs SceneDefs on the page.
 */
export function GameScene({ game, locale }: { game: string; locale: string }) {
  const scene = scenes[game];
  if (!scene) return null;
  const words = scene.text?.[locale] ?? scene.text?.en ?? [];
  return (
    <svg
      viewBox="0 0 220 120"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: scene.svg.replace(/\{(\d)\}/g, (_, n) => words[Number(n)] ?? "") }}
    />
  );
}
