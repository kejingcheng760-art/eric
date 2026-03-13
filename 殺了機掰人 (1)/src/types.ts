/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Point {
  x: number;
  y: number;
}

export interface Entity extends Point {
  id: string;
  radius: number;
  color: string;
  speed: number;
  health: number;
  maxHealth: number;
}

export interface Player extends Entity {
  score: number;
  damage: number;
  fireRate: number; // ms between shots
  bulletCount: number; // 1 = single, 2 = double, 3 = triple
}

export interface Enemy extends Entity {
  type: 'grunt' | 'fast' | 'tank' | 'boss';
  isBoss?: boolean;
  bossType?: 'nova' | 'sniper' | 'summoner';
  bossSkillCooldown?: number;
}

export interface Bullet extends Point {
  id: string;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  damage: number;
  isEnemy?: boolean;
}

export interface Particle extends Point {
  id: string;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface LootBox extends Point {
  id: string;
  radius: number;
  type: 'damage' | 'fireRate' | 'bulletCount' | 'health';
}
