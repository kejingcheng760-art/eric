/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Crosshair, Play, RotateCcw, Skull, Trophy, Sword, Zap, Layers, ShieldAlert, Heart } from 'lucide-react';
import { Player, Enemy, Bullet, Particle, LootBox } from './types';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const ENEMIES_PER_WAVE = 15;

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'gameover' | 'waveClear'>('menu');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [enemiesKilledInWave, setEnemiesKilledInWave] = useState(0);
  const [isBossActive, setIsBossActive] = useState(false);

  // Game refs to avoid re-renders
  const playerRef = useRef<Player>({
    id: 'player',
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT / 2,
    radius: 15,
    color: '#4ade80',
    speed: 4,
    health: 100,
    maxHealth: 100,
    score: 0,
    damage: 10,
    fireRate: 300,
    bulletCount: 1
  });

  const keysRef = useRef<{ [key: string]: boolean }>({});
  const enemiesRef = useRef<Enemy[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const lootBoxesRef = useRef<LootBox[]>([]);
  const frameRef = useRef<number>(0);
  const lastSpawnTime = useRef<number>(0);
  const lastShotTime = useRef<number>(0);
  const enemiesSpawnedInWave = useRef<number>(0);

  const resetGame = () => {
    playerRef.current = {
      id: 'player',
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT / 2,
      radius: 15,
      color: '#4ade80',
      speed: 4,
      health: 100,
      maxHealth: 100,
      score: 0,
      damage: 10,
      fireRate: 300,
      bulletCount: 1
    };
    enemiesRef.current = [];
    bulletsRef.current = [];
    particlesRef.current = [];
    lootBoxesRef.current = [];
    enemiesSpawnedInWave.current = 0;
    setEnemiesKilledInWave(0);
    setWave(1);
    setIsBossActive(false);
    setScore(0);
    setGameState('playing');
  };

  const nextWave = () => {
    setWave(w => w + 1);
    setEnemiesKilledInWave(0);
    enemiesSpawnedInWave.current = 0;
    setIsBossActive(false);
    setGameState('playing');
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { keysRef.current[e.key.toLowerCase()] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keysRef.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const spawnEnemy = (timestamp: number) => {
    if (isBossActive) return;
    if (enemiesSpawnedInWave.current >= ENEMIES_PER_WAVE) return;

    if (timestamp - lastSpawnTime.current > Math.max(400, 1500 - wave * 100)) {
      const side = Math.floor(Math.random() * 4);
      let x, y;
      if (side === 0) { x = Math.random() * CANVAS_WIDTH; y = -50; }
      else if (side === 1) { x = CANVAS_WIDTH + 50; y = Math.random() * CANVAS_HEIGHT; }
      else if (side === 2) { x = Math.random() * CANVAS_WIDTH; y = CANVAS_HEIGHT + 50; }
      else { x = -50; y = Math.random() * CANVAS_HEIGHT; }

      const typeRand = Math.random();
      let type: Enemy['type'] = 'grunt';
      let radius = 15;
      let color = '#f87171';
      let speed = 1.5 + Math.random() + (wave * 0.1);
      let health = 20 + (wave * 5);

      if (typeRand > 0.8) {
        type = 'tank';
        radius = 25;
        color = '#991b1b';
        speed = 0.8 + (wave * 0.05);
        health = 60 + (wave * 10);
      } else if (typeRand > 0.6) {
        type = 'fast';
        radius = 10;
        color = '#fbbf24';
        speed = 3 + (wave * 0.2);
        health = 10 + (wave * 2);
      }

      enemiesRef.current.push({
        id: Math.random().toString(36).substr(2, 9),
        x, y, radius, color, speed, health, maxHealth: health, type
      });
      enemiesSpawnedInWave.current++;
      lastSpawnTime.current = timestamp;
    }
  };

  const spawnBoss = () => {
    setIsBossActive(true);
    const side = Math.floor(Math.random() * 4);
    let x, y;
    if (side === 0) { x = CANVAS_WIDTH / 2; y = -100; }
    else if (side === 1) { x = CANVAS_WIDTH + 100; y = CANVAS_HEIGHT / 2; }
    else if (side === 2) { x = CANVAS_WIDTH / 2; y = CANVAS_HEIGHT + 100; }
    else { x = -100; y = CANVAS_HEIGHT / 2; }

    const bossTypes: Enemy['bossType'][] = ['nova', 'sniper', 'summoner'];
    const bossType = bossTypes[(wave - 1) % bossTypes.length];
    
    let color = '#a855f7'; // Purple
    if (bossType === 'sniper') color = '#3b82f6'; // Blue
    if (bossType === 'summoner') color = '#10b981'; // Green

    enemiesRef.current.push({
      id: 'boss-' + wave,
      x, y,
      radius: 50,
      color,
      speed: 0.8,
      health: 500 + (wave * 250),
      maxHealth: 500 + (wave * 250),
      type: 'boss',
      isBoss: true,
      bossType,
      bossSkillCooldown: 0
    });
  };

  const spawnLootBox = (x: number, y: number, isHealth = false) => {
    const types: LootBox['type'][] = ['damage', 'fireRate', 'bulletCount'];
    const type = isHealth ? 'health' : types[Math.floor(Math.random() * types.length)];
    lootBoxesRef.current.push({
      id: Math.random().toString(36).substr(2, 9),
      x, y,
      radius: isHealth ? 12 : 20,
      type
    });
  };

  const createExplosion = (x: number, y: number, color: string, count = 10) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        id: Math.random().toString(36).substr(2, 9),
        x, y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        life: 1,
        maxLife: 1,
        color,
        size: Math.random() * 4 + 2
      });
    }
  };

  const shoot = (mouseX: number, mouseY: number) => {
    const now = performance.now();
    if (now - lastShotTime.current < playerRef.current.fireRate) return;

    const angle = Math.atan2(mouseY - playerRef.current.y, mouseX - playerRef.current.x);
    const speed = 12;
    const bulletCount = playerRef.current.bulletCount;

    for (let i = 0; i < bulletCount; i++) {
      let spread = 0;
      if (bulletCount === 2) spread = (i === 0 ? -0.1 : 0.1);
      if (bulletCount === 3) spread = (i === 0 ? -0.2 : i === 1 ? 0 : 0.2);
      
      bulletsRef.current.push({
        id: Math.random().toString(36).substr(2, 9),
        x: playerRef.current.x,
        y: playerRef.current.y,
        vx: Math.cos(angle + spread) * speed,
        vy: Math.sin(angle + spread) * speed,
        radius: 5,
        color: '#fbbf24',
        damage: playerRef.current.damage
      });
    }
    lastShotTime.current = now;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameState !== 'playing') return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    shoot(mouseX, mouseY);
  };

  const update = (timestamp: number) => {
    if (gameState !== 'playing') return;

    const player = playerRef.current;
    if (keysRef.current['w'] || keysRef.current['arrowup']) player.y -= player.speed;
    if (keysRef.current['s'] || keysRef.current['arrowdown']) player.y += player.speed;
    if (keysRef.current['a'] || keysRef.current['arrowleft']) player.x -= player.speed;
    if (keysRef.current['d'] || keysRef.current['arrowright']) player.x += player.speed;

    player.x = Math.max(player.radius, Math.min(CANVAS_WIDTH - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(CANVAS_HEIGHT - player.radius, player.y));

    // Update bullets
    bulletsRef.current = bulletsRef.current.filter(b => {
      b.x += b.vx;
      b.y += b.vy;
      return b.x > -50 && b.x < CANVAS_WIDTH + 50 && b.y > -50 && b.y < CANVAS_HEIGHT + 50;
    });

    // Update particles
    particlesRef.current = particlesRef.current.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.02;
      return p.life > 0;
    });

    // Update enemies
    if (!isBossActive && enemiesSpawnedInWave.current >= ENEMIES_PER_WAVE && enemiesRef.current.length === 0) {
      spawnBoss();
    } else {
      spawnEnemy(timestamp);
    }

    enemiesRef.current.forEach(enemy => {
      const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
      
      // Boss AI
      if (enemy.isBoss) {
        // Bosses stay at a distance
        const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
        if (distToPlayer > 200) {
          enemy.x += Math.cos(angle) * enemy.speed;
          enemy.y += Math.sin(angle) * enemy.speed;
        } else if (distToPlayer < 150) {
          enemy.x -= Math.cos(angle) * enemy.speed;
          enemy.y -= Math.sin(angle) * enemy.speed;
        }

        enemy.bossSkillCooldown = (enemy.bossSkillCooldown || 0) + 1;

        // BOSS SKILLS
        if (enemy.bossType === 'nova' && enemy.bossSkillCooldown > 150) {
          enemy.bossSkillCooldown = 0;
          for (let i = 0; i < 16; i++) {
            const bAngle = (i / 16) * Math.PI * 2;
            bulletsRef.current.push({
              id: 'boss-nova-' + Math.random(),
              x: enemy.x, y: enemy.y,
              vx: Math.cos(bAngle) * 4, vy: Math.sin(bAngle) * 4,
              radius: 6, color: enemy.color, damage: 15, isEnemy: true
            });
          }
        } else if (enemy.bossType === 'sniper' && enemy.bossSkillCooldown > 60) {
          enemy.bossSkillCooldown = 0;
          bulletsRef.current.push({
            id: 'boss-sniper-' + Math.random(),
            x: enemy.x, y: enemy.y,
            vx: Math.cos(angle) * 8, vy: Math.sin(angle) * 8,
            radius: 8, color: enemy.color, damage: 20, isEnemy: true
          });
        } else if (enemy.bossType === 'summoner' && enemy.bossSkillCooldown > 200) {
          enemy.bossSkillCooldown = 0;
          for (let i = 0; i < 3; i++) {
            enemiesRef.current.push({
              id: 'minion-' + Math.random(),
              x: enemy.x + (Math.random() - 0.5) * 100,
              y: enemy.y + (Math.random() - 0.5) * 100,
              radius: 10, color: '#4ade80', speed: 2.5,
              health: 15, maxHealth: 15, type: 'fast'
            });
          }
        }
      } else {
        enemy.x += Math.cos(angle) * enemy.speed;
        enemy.y += Math.sin(angle) * enemy.speed;
      }

      // Collision with player
      const dist = Math.hypot(player.x - enemy.x, player.y - enemy.y);
      if (dist < player.radius + enemy.radius) {
        player.health -= enemy.isBoss ? 1 : 0.5;
        if (player.health <= 0) {
          setGameState('gameover');
          if (score > highScore) setHighScore(score);
        }
      }

      // Collision with bullets
      bulletsRef.current.forEach((bullet, bIdx) => {
        if (bullet.isEnemy) {
          const pDist = Math.hypot(bullet.x - player.x, bullet.y - player.y);
          if (pDist < bullet.radius + player.radius) {
            player.health -= bullet.damage;
            bulletsRef.current.splice(bIdx, 1);
            createExplosion(player.x, player.y, '#ef4444');
            if (player.health <= 0) {
              setGameState('gameover');
              if (score > highScore) setHighScore(score);
            }
          }
          return;
        }

        const bDist = Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y);
        if (bDist < bullet.radius + enemy.radius) {
          enemy.health -= bullet.damage;
          bulletsRef.current.splice(bIdx, 1);
          createExplosion(bullet.x, bullet.y, enemy.color);
        }
      });
    });

    // Filter dead enemies
    const deadEnemies = enemiesRef.current.filter(e => e.health <= 0);
    if (deadEnemies.length > 0) {
      setScore(s => s + deadEnemies.length * 10);
      setEnemiesKilledInWave(k => k + deadEnemies.length);
      deadEnemies.forEach(e => {
        createExplosion(e.x, e.y, e.color, e.isBoss ? 50 : 10);
        if (e.isBoss) {
          spawnLootBox(e.x, e.y);
          setGameState('waveClear');
        } else if (Math.random() < 0.15) { // 15% chance to drop health
          spawnLootBox(e.x, e.y, true);
        }
      });
      enemiesRef.current = enemiesRef.current.filter(e => e.health > 0);
    }

    // Update loot boxes
    lootBoxesRef.current.forEach((box, idx) => {
      const dist = Math.hypot(player.x - box.x, player.y - box.y);
      if (dist < player.radius + box.radius) {
        if (box.type === 'damage') player.damage += 5;
        if (box.type === 'fireRate') player.fireRate = Math.max(100, player.fireRate - 30);
        if (box.type === 'bulletCount') player.bulletCount = Math.min(3, player.bulletCount + 1);
        if (box.type === 'health') player.health = Math.min(player.maxHealth, player.health + 20);
        
        lootBoxesRef.current.splice(idx, 1);
        createExplosion(box.x, box.y, box.type === 'health' ? '#10b981' : '#fbbf24', 20);
      }
    });

    draw();
    frameRef.current = requestAnimationFrame(update);
  };

  const draw = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 1;
    for (let i = 0; i < CANVAS_WIDTH; i += 50) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, CANVAS_HEIGHT); ctx.stroke();
    }
    for (let i = 0; i < CANVAS_HEIGHT; i += 50) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(CANVAS_WIDTH, i); ctx.stroke();
    }

    // Draw loot boxes
    lootBoxesRef.current.forEach(box => {
      if (box.type === 'health') {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(box.x, box.y, box.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('+', box.x, box.y + 6);
      } else {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.rect(box.x - box.radius, box.y - box.radius, box.radius * 2, box.radius * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#000';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(box.type === 'damage' ? 'ATK' : box.type === 'fireRate' ? 'SPD' : 'BUL', box.x, box.y + 5);
      }
    });

    particlesRef.current.forEach(p => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    bulletsRef.current.forEach(b => {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 10;
      ctx.shadowColor = b.color;
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    enemiesRef.current.forEach(e => {
      ctx.fillStyle = e.color;
      ctx.beginPath();
      if (e.isBoss) {
        if (e.bossType === 'nova') {
          const spikes = 12;
          for (let i = 0; i < spikes * 2; i++) {
            const r = i % 2 === 0 ? e.radius : e.radius * 0.7;
            const angle = (i / (spikes * 2)) * Math.PI * 2;
            ctx.lineTo(e.x + Math.cos(angle) * r, e.y + Math.sin(angle) * r);
          }
        } else if (e.bossType === 'sniper') {
          // Triangle
          ctx.moveTo(e.x + e.radius, e.y);
          ctx.lineTo(e.x - e.radius, e.y + e.radius);
          ctx.lineTo(e.x - e.radius, e.y - e.radius);
        } else if (e.bossType === 'summoner') {
          // Square
          ctx.rect(e.x - e.radius, e.y - e.radius, e.radius * 2, e.radius * 2);
        }
        ctx.closePath();
      } else {
        ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
      }
      ctx.fill();
      
      const barWidth = e.radius * 2;
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(e.x - e.radius, e.y - e.radius - 15, barWidth, 6);
      ctx.fillStyle = e.isBoss ? e.color : '#ef4444';
      ctx.fillRect(e.x - e.radius, e.y - e.radius - 15, barWidth * (e.health / e.maxHealth), 6);
    });

    const p = playerRef.current;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 15;
    ctx.shadowColor = p.color;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(p.x - 20, p.y + 25, 40, 6);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(p.x - 20, p.y + 25, 40 * (p.health / p.maxHealth), 6);
  };

  useEffect(() => {
    if (gameState === 'playing') {
      frameRef.current = requestAnimationFrame(update);
    } else {
      cancelAnimationFrame(frameRef.current);
    }
    return () => cancelAnimationFrame(frameRef.current);
  }, [gameState]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 font-sans">
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-red-600 to-orange-600 rounded-lg blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
        <div className="relative bg-zinc-900 rounded-lg overflow-hidden border border-zinc-800 shadow-2xl">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onClick={handleCanvasClick}
            className="cursor-crosshair block"
          />

          {/* HUD */}
          {gameState === 'playing' && (
            <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none">
              <div className="flex flex-col gap-2">
                <div className="bg-black/50 backdrop-blur-md border border-white/10 p-3 rounded-xl flex items-center gap-3">
                  <Trophy className="w-5 h-5 text-yellow-500" />
                  <span className="text-2xl font-display tracking-wider">{score}</span>
                </div>
                <div className="bg-black/50 backdrop-blur-md border border-white/10 p-2 rounded-xl flex gap-4 text-xs font-bold uppercase tracking-tighter">
                  <div className="flex items-center gap-1 text-red-400"><Sword className="w-3 h-3" /> {playerRef.current.damage}</div>
                  <div className="flex items-center gap-1 text-blue-400"><Zap className="w-3 h-3" /> {Math.round(1000/playerRef.current.fireRate)}/s</div>
                  <div className="flex items-center gap-1 text-yellow-400"><Layers className="w-3 h-3" /> x{playerRef.current.bulletCount}</div>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2">
                <div className="bg-black/50 backdrop-blur-md border border-white/10 p-3 rounded-xl flex flex-col items-end">
                  <span className="text-xs text-zinc-500 uppercase font-bold">Wave {wave}</span>
                  <div className="flex items-center gap-2">
                    {isBossActive ? (
                      <span className="text-purple-400 font-display animate-pulse flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4" /> BOSS ACTIVE
                      </span>
                    ) : (
                      <span className="text-white font-display">{enemiesKilledInWave} / {ENEMIES_PER_WAVE}</span>
                    )}
                  </div>
                </div>
                <div className="w-48 h-3 bg-zinc-800 rounded-full overflow-hidden border border-white/5">
                  <motion.div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                    animate={{ width: `${playerRef.current.health}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Overlays */}
          <AnimatePresence>
            {gameState === 'menu' && (
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-8"
              >
                <motion.h1 
                  initial={{ y: -20 }} animate={{ y: 0 }}
                  className="text-7xl font-display mb-2 text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-500"
                >
                  殺了機掰人
                </motion.h1>
                <p className="text-zinc-400 mb-12 max-w-md">
                  戰場已經開啟。消滅波次敵人並擊敗 BOSS 以獲得寶箱升級！擊殺小怪有機率掉落回血道具。
                </p>
                <button 
                  onClick={resetGame}
                  className="group relative px-8 py-4 bg-white text-black font-bold rounded-full overflow-hidden transition-all hover:scale-105 active:scale-95"
                >
                  <div className="absolute inset-0 bg-emerald-400 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                  <span className="relative flex items-center gap-2"><Play className="w-5 h-5 fill-current" /> 開始戰鬥</span>
                </button>
              </motion.div>
            )}

            {gameState === 'waveClear' && (
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-emerald-950/80 backdrop-blur-md flex flex-col items-center justify-center text-center p-8"
              >
                <Trophy className="w-20 h-20 text-yellow-400 mb-4" />
                <h2 className="text-5xl font-display mb-2 text-white">波次 {wave} 完成</h2>
                <p className="text-emerald-200 mb-8">BOSS 已被消滅！拾取寶箱後繼續下一波。</p>
                <button 
                  onClick={nextWave}
                  className="px-8 py-4 bg-white text-black font-bold rounded-full transition-all hover:bg-zinc-200 active:scale-95"
                >
                  進入下一波
                </button>
              </motion.div>
            )}

            {gameState === 'gameover' && (
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-red-950/90 backdrop-blur-md flex flex-col items-center justify-center text-center p-8"
              >
                <Skull className="w-24 h-24 text-red-500 mb-6 animate-pulse" />
                <h2 className="text-6xl font-display mb-2 text-white">任務失敗</h2>
                <div className="space-y-1 mb-12">
                  <p className="text-red-200/60 text-lg uppercase tracking-widest">最終得分</p>
                  <p className="text-5xl font-display text-white">{score}</p>
                </div>
                <button 
                  onClick={resetGame}
                  className="flex items-center gap-2 px-8 py-4 bg-white text-black font-bold rounded-full transition-all hover:bg-zinc-200 active:scale-95"
                >
                  <RotateCcw className="w-5 h-5" /> 重新開始
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-8 text-zinc-500 text-sm uppercase tracking-widest">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded border border-zinc-800 flex items-center justify-center text-zinc-400">W</div>
          <div className="w-8 h-8 rounded border border-zinc-800 flex items-center justify-center text-zinc-400">A</div>
          <div className="w-8 h-8 rounded border border-zinc-800 flex items-center justify-center text-zinc-400">S</div>
          <div className="w-8 h-8 rounded border border-zinc-800 flex items-center justify-center text-zinc-400">D</div>
          <span className="ml-2">移動</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-3 h-8 rounded border border-zinc-800 flex items-center justify-center text-zinc-400">CLICK</div>
          <span className="ml-2">射擊</span>
        </div>
        <div className="flex items-center gap-4 border-l border-zinc-800 pl-8">
          <div className="flex items-center gap-1 text-yellow-500"><Sword className="w-4 h-4" /> 攻擊</div>
          <div className="flex items-center gap-1 text-blue-500"><Zap className="w-4 h-4" /> 攻速</div>
          <div className="flex items-center gap-1 text-purple-500"><Layers className="w-4 h-4" /> 子彈</div>
          <div className="flex items-center gap-1 text-emerald-500"><Heart className="w-4 h-4" /> 回血</div>
        </div>
      </div>
    </div>
  );
}

