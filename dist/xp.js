// ─── XP Orbs & Leveling ───────────────────────────────────────
import { circlesCollide, dist, normalize } from './utils.js';
export function updateXpOrbs(g, dt) {
    const { player, xpOrbs } = g;
    for (let i = xpOrbs.length - 1; i >= 0; i--) {
        const orb = xpOrbs[i];
        // Magnetize if within pickup range
        const d = dist(player.pos, orb.pos);
        if (d < player.stats.pickupRange) {
            orb.magnetized = true;
        }
        if (orb.magnetized) {
            const dir = normalize({ x: player.pos.x - orb.pos.x, y: player.pos.y - orb.pos.y });
            const speed = 350;
            orb.pos.x += dir.x * speed * dt;
            orb.pos.y += dir.y * speed * dt;
        }
        // Collect
        if (circlesCollide(player.pos, player.radius, orb.pos, orb.radius)) {
            player.xp += Math.round(orb.value * player.stats.xpMultiplier);
            xpOrbs.splice(i, 1);
            // Level up check
            while (player.xp >= player.xpToNext) {
                player.xp -= player.xpToNext;
                player.level++;
                player.xpToNext = Math.floor(player.xpToNext * 1.4);
                triggerLevelUp(g);
            }
        }
    }
}
function triggerLevelUp(g) {
    g.state = 'levelup';
    g.upgradeChoices = getRandomUpgrades(3);
}
export function applyUpgradeChoice(g, index) {
    const upgrade = g.upgradeChoices[index];
    if (upgrade) {
        upgrade.apply(g.player.stats);
        // Heal on level up
        g.player.hp = Math.min(g.player.hp + 10, g.player.stats.maxHp);
        g.player.maxHp = g.player.stats.maxHp;
    }
    g.upgradeChoices = [];
    g.state = 'playing';
}
// ─── Upgrade Definitions ─────────────────────────────────────
const ALL_UPGRADES = [
    {
        id: 'damage',
        name: 'Damage +',
        description: '+25% damage',
        icon: '⚔️',
        apply: (s) => { s.damage = Math.round(s.damage * 1.25); },
    },
    {
        id: 'fireRate',
        name: 'Fire Rate +',
        description: '+20% fire rate',
        icon: '🔥',
        apply: (s) => { s.fireRate *= 1.2; },
    },
    {
        id: 'speed',
        name: 'Speed +',
        description: '+15% move speed',
        icon: '💨',
        apply: (s) => { s.speed *= 1.15; },
    },
    {
        id: 'maxHp',
        name: 'Max HP +',
        description: '+30 max HP',
        icon: '❤️',
        apply: (s) => { s.maxHp += 30; },
    },
    {
        id: 'armor',
        name: 'Armor +',
        description: '+3 armor',
        icon: '🛡️',
        apply: (s) => { s.armor += 3; },
    },
    {
        id: 'projectileSpeed',
        name: 'Proj. Speed +',
        description: '+20% bullet speed',
        icon: '💫',
        apply: (s) => { s.projectileSpeed *= 1.2; },
    },
    {
        id: 'projectileCount',
        name: 'Multi Shot',
        description: '+1 projectile',
        icon: '🌟',
        apply: (s) => { s.projectileCount += 1; },
    },
    {
        id: 'xpMultiplier',
        name: 'XP Boost',
        description: '+20% XP gain',
        icon: '📚',
        apply: (s) => { s.xpMultiplier *= 1.2; },
    },
    {
        id: 'pickupRange',
        name: 'Magnet',
        description: '+30% pickup range',
        icon: '🧲',
        apply: (s) => { s.pickupRange *= 1.3; },
    },
];
function getRandomUpgrades(count) {
    const shuffled = [...ALL_UPGRADES].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
}
export function drawXpOrbs(ctx, orbs) {
    ctx.save();
    ctx.fillStyle = '#69f0ae';
    ctx.shadowColor = '#69f0ae';
    ctx.shadowBlur = 6;
    for (const orb of orbs) {
        ctx.beginPath();
        ctx.arc(orb.pos.x, orb.pos.y, orb.radius, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}
//# sourceMappingURL=xp.js.map