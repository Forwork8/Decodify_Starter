import { registerEntity } from '@/core/Registry';
import { ART } from '@/core/assets';
import { Coin } from '@/entities/Coin';
import { JowarFerry } from '@/entities/JowarFerry';
import { Goal } from '@/entities/Goal';
import { Mishti } from '@/entities/Mishti';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { Walker } from '@/entities/enemies/Walker';

/**
 * ┌──────────────────────────────────────────────────────────────────┐
 * │  YOUR GAME LIVES HERE                                            │
 * └──────────────────────────────────────────────────────────────────┘
 *
 * Every object in a level JSON is created by a factory registered below.
 * `"type": "coin"` in JSON -> the coin factory -> `new Coin(...)`.
 *
 * The factory receives pixel coordinates (the level loader has already
 * converted the tile position for you).
 */

/* ------------------------------------------------------------ built-ins */

registerEntity('ferry.jowar', (scene, spec) => new JowarFerry(scene, spec.x, spec.y, Number(spec.dx ?? 8)));

registerEntity('coin', (scene, spec) => new Coin(scene, spec.x, spec.y));

registerEntity('enemy.walker', (scene, spec) => new Walker(scene, spec.x, spec.y));

registerEntity('goal', (scene, spec) => new Goal(scene, spec.x, spec.y));

registerEntity('platform.moving', (scene, spec) => {
  return new MovingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 80),
  });
});

/** Human faces of the Khulna adventure, matched by NPC name. */
const NPC_TEXTURES: Record<string, string> = {
  'Mishti Didi': ART.npcDidi,
  'Cha Mama': ART.npcCha,
  'Majhi Mama': ART.npcMajhi,
  'Ferry Dada': ART.npcMajhi,
  Ma: ART.npcMa,
};

registerEntity('npc.keeper', (scene, spec) => {
  const name = String(spec.name ?? 'Keeper');
  return new Npc(scene, spec.x, spec.y, {
    name,
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    texture: typeof spec.texture === 'string' ? spec.texture : NPC_TEXTURES[name],
  });
});

/* ------------------------------------------------- PARTICIPANT ZONE ___ */

/**
 * Mishti Journey: an optional box of sweets with a stable souvenir id
 * ("1-1-a", "cha-master"). Already-earned ids never respawn, so retries
 * cannot duplicate rewards, and the campaign never requires them.
 */
registerEntity('mishti', (scene, spec) => {
  const id = typeof spec.souvenirId === 'string' ? spec.souvenirId : 'mishti';
  return new Mishti(scene, spec.x, spec.y, id);
});

/** Decorative warm home near the 1-4 goal: painted, never a collision body. */
registerEntity('deco.home', (scene, spec) => {
  const sprite = scene.add.image(spec.x, spec.y, ART.home).setDepth(-40);
  return sprite;
});

// Nothing else needed: importing this file runs the registrations.
